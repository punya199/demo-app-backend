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
import { GoogleLinkDto } from './dto/google-link.dto'
import { verifyGoogleIdToken } from './google-verifier'

const UNIQUE_VIOLATION = '23505'
const LOGIN_ATTEMPTS_PER_MINUTE = 10
const CANNOT_SIGN_UP = 'บัญชีนี้ไม่สามารถสมัครด้วย Google ได้ กรุณาติดต่อผู้ดูแลระบบ'

@Injectable()
export class GoogleAuthService {
  constructor(
    @InjectRepository(UserIdentityEntity)
    private readonly identityRepo: Repository<UserIdentityEntity>,
    private readonly authService: AuthService,
    private readonly kv: KvStore,
    private readonly db: DataSource,
    private readonly appConfigService: AppConfigService
  ) {}

  // Public route, so the throttle is per ip (kv_store keeps it correct across replicas) and runs
  // before any call to Google.
  async login(idToken: string, ip: string) {
    await this.assertGoogleEnabled()
    const attempts = await this.kv.incrementWithTtl(`google_login_attempt:${ip}`, 60_000)
    if (attempts > LOGIN_ATTEMPTS_PER_MINUTE) {
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS)
    }
    const { subject, email } = await verifyGoogleIdToken(idToken)
    let identity = await this.findBySubject(subject)
    // A soft-deleted user comes back as a null relation.
    if (!identity?.user) {
      if (!(await this.appConfigService.get()).GOOGLE_AUTO_CREATE_USERS) {
        throw new ForbiddenException(
          'ยังไม่ได้ผูกบัญชี Google กรุณาเข้าสู่ระบบด้วยรหัสผ่านแล้วผูกบัญชี'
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

  // Unlink and status stay available when Google is off, so users can still manage a link.
  private async assertGoogleEnabled() {
    if (!(await this.appConfigService.get()).AUTH_GOOGLE_ENABLED) {
      throw new ForbiddenException('ปิดการเข้าสู่ระบบด้วย Google แล้ว')
    }
  }

  // Creates a USER for a first Google sign-in. The username is the Google email, so any existing
  // row with it (inactive, blocked, soft-deleted too) is a 409: otherwise a stranger could take a
  // privileged username or shake off a block by signing up again.
  private async autoCreate(subject: string, email: string) {
    try {
      return await this.db.transaction(async em => {
        const taken = await em.findOne(UserEntity, {
          where: { username: email },
          withDeleted: true,
        })
        // A soft-deleted identity means this Google account was unlinked once (e.g. by a user who
        // was blocked afterwards): signing up again must not shake that off.
        const unlinked = await em.findOne(UserIdentityEntity, {
          where: { provider: EnumIdentityProvider.GOOGLE, subject },
          withDeleted: true,
        })
        if (taken || unlinked) {
          throw new ConflictException(CANNOT_SIGN_UP)
        }
        // Never revealed: the account can only sign in through Google.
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
            provider: EnumIdentityProvider.GOOGLE,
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
      where: { provider: EnumIdentityProvider.GOOGLE, subject },
      relations: { user: true },
    })
  }

  // Password first: a stolen access token alone must not be able to attach someone's Google account.
  async link(userId: string, dto: GoogleLinkDto) {
    await this.assertGoogleEnabled()
    await this.authService.verifyUserPassword(userId, dto.password)
    const { subject, email } = await verifyGoogleIdToken(dto.idToken)
    try {
      await this.identityRepo.save(
        this.identityRepo.create({ userId, provider: EnumIdentityProvider.GOOGLE, subject, email })
      )
    } catch (error) {
      if ((error as { code?: string }).code === UNIQUE_VIOLATION) {
        throw new ConflictException('บัญชี Google นี้ถูกผูกแล้ว หรือคุณผูกบัญชี Google ไว้แล้ว')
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
    const identity = await this.findGoogleIdentity(userId)
    if (identity) {
      await this.identityRepo.softRemove(identity)
    }
  }

  async status(userId: string) {
    const identity = await this.findGoogleIdentity(userId)
    return { linked: !!identity, email: identity?.email ?? null }
  }

  private findGoogleIdentity(userId: string) {
    return this.identityRepo.findOne({ where: { userId, provider: EnumIdentityProvider.GOOGLE } })
  }
}
