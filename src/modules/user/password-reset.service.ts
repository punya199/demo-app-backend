import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { createHash, randomBytes } from 'crypto'
import { Repository } from 'typeorm'
import { UserEntity } from '../../db/entities/user.entity'
import { hashPassword } from '../../utils/password-helper'
import { AuthenticationService } from '../authentication/authentication.service'
import { KvStore } from '../kv-store/kv-store'

export const PASSWORD_RESET_TTL_MS = 24 * 60 * 60 * 1000

// Only the SHA-256 of a token is stored, so a leaked store can't be turned into reset links.
const tokenKey = (hash: string) => `pwd_reset:${hash}` // -> userId
const userKey = (userId: string) => `pwd_reset_user:${userId}` // -> hash of the user's one active token
const claimKey = (hash: string) => `pwd_reset_claim:${hash}`
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex')

const invalidLink = () =>
  new HttpException({ message: 'ลิงก์ไม่ถูกต้องหรือหมดอายุแล้ว' }, HttpStatus.BAD_REQUEST)

@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name)

  constructor(
    @InjectRepository(UserEntity)
    private readonly userRepo: Repository<UserEntity>,
    private readonly kv: KvStore,
    private readonly authenticationService: AuthenticationService
  ) {}

  /** Issues a single-use link token for `targetUserId`, replacing any earlier unused one. */
  async createLink(actorId: string, targetUserId: string) {
    if (actorId === targetUserId) {
      throw new HttpException(
        { message: 'ใช้เมนูเปลี่ยนรหัสผ่านสำหรับบัญชีของตัวเอง' },
        HttpStatus.BAD_REQUEST
      )
    }
    const target = await this.userRepo.findOne({
      select: { id: true },
      where: { id: targetUserId },
    })
    if (!target) {
      throw new HttpException({ message: 'ไม่พบผู้ใช้งาน' }, HttpStatus.NOT_FOUND)
    }

    const token = randomBytes(32).toString('base64url')
    const hash = hashToken(token)

    // ponytail: get-then-set isn't atomic; two simultaneous clicks can leave one extra live token.
    const previous = await this.kv.get(userKey(targetUserId))
    if (previous) await this.kv.del(tokenKey(previous))
    await this.kv.set(tokenKey(hash), targetUserId, PASSWORD_RESET_TTL_MS)
    await this.kv.set(userKey(targetUserId), hash, PASSWORD_RESET_TTL_MS)

    // ids only: never log the token, the link or any password
    this.logger.log(`password reset link issued actor=${actorId} target=${targetUserId}`)
    return { token, expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString() }
  }

  async resetPassword(token: string, newPassword: string) {
    const hash = hashToken(token)
    const userId = await this.kv.get(tokenKey(hash))
    if (!userId) throw invalidLink()

    // single use: only one concurrent request can claim the token
    if (!(await this.kv.setIfAbsent(claimKey(hash), '1', PASSWORD_RESET_TTL_MS))) {
      throw invalidLink()
    }
    try {
      const { affected } = await this.userRepo.update(
        { id: userId },
        { password: await hashPassword(newPassword) }
      )
      if (!affected) throw invalidLink()
      await this.kv.del(tokenKey(hash), userKey(userId))
      await this.authenticationService.revokeAllTokens(userId)
      this.logger.log(`password reset completed target=${userId}`)
      return { success: true }
    } finally {
      await this.kv.del(claimKey(hash))
    }
  }
}
