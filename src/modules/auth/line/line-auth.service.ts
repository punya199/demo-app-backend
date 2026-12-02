import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomBytes } from 'crypto'
import { DataSource, Repository } from 'typeorm'
import { EnumIdentityProvider, UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { EnumUserStatus, UserEntity, UserRole } from '../../../db/entities/user.entity'
import { hashPassword } from '../../../utils/password-helper'
import { AppConfigService } from '../../app-config/app-config.service'
import { KvStore } from '../../kv-store/kv-store'
import { AuthService } from '../auth.service'
import { LineCodeDto } from './dto/line-code.dto'
import { LineLinkDto } from './dto/line-link.dto'
import { LineLiffLinkDto } from './dto/line-liff-link.dto'
import { verifyLineCode, verifyLineIdToken } from './line-verifier'

const UNIQUE_VIOLATION = '23505'
const LOGIN_ATTEMPTS_PER_MINUTE = 10
const LINK_STATE_TTL_MS = 5 * 60_000
const CANNOT_SIGN_UP =
  'บัญชีนี้ไม่สามารถสมัครด้วย LINE ได้ หากมีบัญชีอยู่แล้วให้เข้าสู่ระบบแล้วผูกบัญชี LINE'
const linkStateKey = (state: string) => `line_link_state:${state}`

@Injectable()
export class LineAuthService {
  constructor(
    @InjectRepository(UserIdentityEntity)
    private readonly identityRepo: Repository<UserIdentityEntity>,
    private readonly authService: AuthService,
    private readonly kv: KvStore,
    private readonly db: DataSource,
    private readonly appConfigService: AppConfigService
  ) {}

  // Public route, so the throttle is per ip (kv_store keeps it correct across replicas) and runs
  // before any call to LINE.
  login(dto: LineCodeDto, ip: string) {
    return this.loginWith(ip, () => verifyLineCode(dto))
  }

  // LIFF: the page already holds an ID token, so there is no code to exchange.
  loginWithIdToken(idToken: string, ip: string) {
    return this.loginWith(ip, () => verifyLineIdToken(idToken))
  }

  private async loginWith(ip: string, verify: () => Promise<{ subject: string; email: string }>) {
    await this.assertLineEnabled()
    const attempts = await this.kv.incrementWithTtl(`line_login_attempt:${ip}`, 60_000)
    if (attempts > LOGIN_ATTEMPTS_PER_MINUTE) {
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS)
    }
    const { subject, email } = await verify()
    let identity = await this.findBySubject(subject)
    // A soft-deleted user comes back as a null relation.
    if (!identity?.user) {
      if (!(await this.appConfigService.get()).LINE_AUTO_CREATE_USERS) {
        throw new ForbiddenException(
          'ยังไม่ได้ผูกบัญชี LINE กรุณาเข้าสู่ระบบด้วยรหัสผ่านแล้วผูกบัญชี'
        )
      }
      identity = await this.autoCreate(subject, email)
    }
    if (identity.user.status === EnumUserStatus.INACTIVE) {
      throw new BadRequestException('บัญชีนี้ถูกปิดการใช้งาน')
    }
    if (identity.user.status === EnumUserStatus.BLOCKED) {
      throw new BadRequestException('บัญชีนี้ถูกระงับการใช้งาน')
    }
    return this.authService.issueTokens(identity.user)
  }

  // Unlink and status stay available when LINE is off, so users can still manage a link.
  private async assertLineEnabled() {
    if (!(await this.appConfigService.get()).AUTH_LINE_ENABLED) {
      throw new ForbiddenException('ปิดการเข้าสู่ระบบด้วย LINE แล้ว')
    }
  }

  // Creates a USER for a first LINE sign-in. The username is the lowercased LINE email, which LINE
  // does not promise is verified, so any existing row with it (any case; inactive, blocked or
  // soft-deleted too) is a 409: a stranger must not take a privileged username or shake off a
  // block. Accounts are never merged by email.
  private async autoCreate(subject: string, email: string) {
    try {
      return await this.db.transaction(async em => {
        const taken = await em
          .createQueryBuilder(UserEntity, 'u')
          .withDeleted()
          .where('LOWER(u.username) = :email', { email })
          .getOne()
        // A soft-deleted identity means this LINE account was unlinked once (e.g. by a user who
        // was blocked afterwards): signing up again must not shake that off.
        const unlinked = await em.findOne(UserIdentityEntity, {
          where: { provider: EnumIdentityProvider.LINE, subject },
          withDeleted: true,
        })
        if (taken || unlinked) {
          throw new ConflictException(CANNOT_SIGN_UP)
        }
        // Never revealed: the account can only sign in through LINE.
        const password = await hashPassword(randomBytes(32).toString('hex'))
        const user = await em.save(
          UserEntity,
          em.create(UserEntity, {
            username: email,
            password,
            role: UserRole.USER,
            status: EnumUserStatus.ACTIVE,
          })
        )
        const identity = await em.save(
          UserIdentityEntity,
          em.create(UserIdentityEntity, {
            userId: user.id,
            provider: EnumIdentityProvider.LINE,
            subject,
            email,
          })
        )
        return Object.assign(identity, { user })
      })
    } catch (error) {
      const isRace =
        error instanceof ConflictException || (error as { code?: string }).code === UNIQUE_VIOLATION
      if (!isRace) {
        throw error
      }
      // A concurrent first sign-in of the same account may have just won: use its identity.
      const winner = await this.findBySubject(subject)
      if (!winner?.user) {
        throw new ConflictException(CANNOT_SIGN_UP)
      }
      return winner
    }
  }

  private findBySubject(subject: string) {
    return this.identityRepo.findOne({
      where: { provider: EnumIdentityProvider.LINE, subject },
      relations: { user: true },
    })
  }

  // Password first: a stolen access token alone must not be able to attach someone's LINE account.
  // The one-time state ties the redirect round trip to this user.
  async startLink(userId: string, password: string) {
    await this.assertLineEnabled()
    await this.authService.verifyUserPassword(userId, password)
    const state = randomBytes(24).toString('hex')
    await this.kv.set(linkStateKey(state), userId, LINK_STATE_TTL_MS)
    return { state }
  }

  async link(userId: string, dto: LineLinkDto) {
    await this.assertLineEnabled()
    // Burn the state first, so a replay (or a failed attempt) needs a fresh password check.
    const owner = await this.kv.get(linkStateKey(dto.state))
    await this.kv.del(linkStateKey(dto.state))
    if (owner !== userId) {
      throw new BadRequestException('ลิงก์ผูกบัญชี LINE หมดอายุหรือไม่ถูกต้อง กรุณาลองใหม่')
    }
    return this.saveIdentity(userId, await verifyLineCode(dto))
  }

  // LIFF has no redirect to carry a state through, so the password travels with the ID token.
  // Password first, as for the web link: a stolen access token alone must not attach a LINE account.
  async linkWithIdToken(userId: string, dto: LineLiffLinkDto) {
    await this.assertLineEnabled()
    await this.authService.verifyUserPassword(userId, dto.password)
    return this.saveIdentity(userId, await verifyLineIdToken(dto.idToken))
  }

  private async saveIdentity(
    userId: string,
    { subject, email }: { subject: string; email: string }
  ) {
    try {
      await this.identityRepo.save(
        this.identityRepo.create({ userId, provider: EnumIdentityProvider.LINE, subject, email })
      )
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw new ConflictException('บัญชี LINE นี้ถูกผูกแล้ว หรือคุณผูกบัญชี LINE ไว้แล้ว')
      }
      throw error
    }
    return { email }
  }

  async unlink(userId: string, password: string): Promise<void> {
    // Without a password login there is nothing to fall back on after unlinking.
    if (!(await this.appConfigService.get()).AUTH_PASSWORD_ENABLED) {
      throw new ForbiddenException(
        'ปิดการเข้าสู่ระบบด้วยรหัสผ่านแล้ว ไม่สามารถยกเลิกการผูกบัญชีได้'
      )
    }
    await this.authService.verifyUserPassword(userId, password)
    const identity = await this.findLineIdentity(userId)
    if (identity) {
      await this.identityRepo.softRemove(identity)
    }
  }

  async status(userId: string) {
    const identity = await this.findLineIdentity(userId)
    return { linked: !!identity, email: identity?.email ?? null }
  }

  private findLineIdentity(userId: string) {
    return this.identityRepo.findOne({ where: { userId, provider: EnumIdentityProvider.LINE } })
  }
}
