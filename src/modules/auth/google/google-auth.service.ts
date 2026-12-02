import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import appConfig from '../../../config/app-config'
import { EnumIdentityProvider, UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { EnumUserStatus } from '../../../db/entities/user.entity'
import { KvStore } from '../../kv-store/kv-store'
import { AuthService } from '../auth.service'
import { GoogleLinkDto } from './dto/google-link.dto'
import { verifyGoogleIdToken } from './google-verifier'

const UNIQUE_VIOLATION = '23505'
const LOGIN_ATTEMPTS_PER_MINUTE = 10

@Injectable()
export class GoogleAuthService {
  constructor(
    @InjectRepository(UserIdentityEntity)
    private readonly identityRepo: Repository<UserIdentityEntity>,
    private readonly authService: AuthService,
    private readonly kv: KvStore
  ) {}

  // Public route, so the throttle is per ip (kv_store keeps it correct across replicas) and runs
  // before any call to Google.
  async login(idToken: string, ip: string) {
    const attempts = await this.kv.incrementWithTtl(`google_login_attempt:${ip}`, 60_000)
    if (attempts > LOGIN_ATTEMPTS_PER_MINUTE) {
      throw new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS)
    }
    const { subject } = await verifyGoogleIdToken(idToken)
    const identity = await this.identityRepo.findOne({
      where: { provider: EnumIdentityProvider.GOOGLE, subject },
      relations: { user: true },
    })
    // A soft-deleted user comes back as a null relation.
    if (!identity?.user) {
      throw new ForbiddenException(
        'ยังไม่ได้ผูกบัญชี Google กรุณาเข้าสู่ระบบด้วยรหัสผ่านแล้วผูกบัญชี'
      )
    }
    if (identity.user.status === EnumUserStatus.INACTIVE) {
      throw new BadRequestException('บัญชีนี้ถูกปิดการใช้งาน')
    }
    if (identity.user.status === EnumUserStatus.BLOCKED) {
      throw new BadRequestException('บัญชีนี้ถูกระงับการใช้งาน')
    }
    return this.authService.issueTokens(identity.user)
  }

  // Password first: a stolen access token alone must not be able to attach someone's Google account.
  async link(userId: string, dto: GoogleLinkDto) {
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
    if (!appConfig.AUTH_PASSWORD_ENABLED) {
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
