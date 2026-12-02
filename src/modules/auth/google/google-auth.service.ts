import { ConflictException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import { EnumIdentityProvider, UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { AuthService } from '../auth.service'
import { GoogleLinkDto } from './dto/google-link.dto'
import { verifyGoogleIdToken } from './google-verifier'

const UNIQUE_VIOLATION = '23505'

@Injectable()
export class GoogleAuthService {
  constructor(
    @InjectRepository(UserIdentityEntity)
    private readonly identityRepo: Repository<UserIdentityEntity>,
    private readonly authService: AuthService
  ) {}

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
