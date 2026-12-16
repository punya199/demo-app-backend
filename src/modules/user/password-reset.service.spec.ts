import { HttpException } from '@nestjs/common'
import { Repository } from 'typeorm'
import { UserEntity } from '../../db/entities/user.entity'
import { AuthenticationService } from '../authentication/authentication.service'
import { InMemoryKvStore } from '../kv-store/in-memory-kv-store'
import { PASSWORD_RESET_TTL_MS, PasswordResetService } from './password-reset.service'

describe('PasswordResetService', () => {
  let kv: InMemoryKvStore
  let update: jest.Mock
  let findOne: jest.Mock
  let revokeAllTokens: jest.Mock
  let service: PasswordResetService

  beforeEach(() => {
    jest.useFakeTimers()
    kv = new InMemoryKvStore()
    update = jest.fn().mockResolvedValue({ affected: 1 })
    findOne = jest.fn().mockResolvedValue({ id: 'target' })
    revokeAllTokens = jest.fn().mockResolvedValue(undefined)
    service = new PasswordResetService(
      { update, findOne } as unknown as Repository<UserEntity>,
      kv,
      { revokeAllTokens } as unknown as AuthenticationService
    )
  })
  afterEach(() => jest.useRealTimers())

  it('rejects a link for your own account and for unknown users', async () => {
    await expect(service.createLink('me', 'me')).rejects.toBeInstanceOf(HttpException)
    findOne.mockResolvedValue(null)
    await expect(service.createLink('me', 'target')).rejects.toMatchObject({ status: 404 })
  })

  it('stores only a hash of the token, never the token itself', async () => {
    const { token } = await service.createLink('me', 'target')
    expect(await kv.get(`pwd_reset:${token}`)).toBeNull()
  })

  it('resets the password once, revokes sessions, and burns the token', async () => {
    const { token } = await service.createLink('me', 'target')
    await expect(service.resetPassword(token, 'newpass1')).resolves.toEqual({ success: true })
    expect(update).toHaveBeenCalledWith({ id: 'target' }, { password: expect.any(String) })
    expect(revokeAllTokens).toHaveBeenCalledWith('target')
    await expect(service.resetPassword(token, 'newpass2')).rejects.toBeInstanceOf(HttpException)
    expect(update).toHaveBeenCalledTimes(1)
  })

  it('replaces the previous link on every new click', async () => {
    const first = await service.createLink('me', 'target')
    const second = await service.createLink('me', 'target')
    await expect(service.resetPassword(first.token, 'newpass1')).rejects.toBeInstanceOf(
      HttpException
    )
    await expect(service.resetPassword(second.token, 'newpass1')).resolves.toEqual({
      success: true,
    })
  })

  it('rejects an expired or made-up token with the same generic error', async () => {
    const { token } = await service.createLink('me', 'target')
    jest.advanceTimersByTime(PASSWORD_RESET_TTL_MS + 1)
    const expired = await service.resetPassword(token, 'newpass1').catch((e: HttpException) => e)
    const bogus = await service.resetPassword('nope', 'newpass1').catch((e: HttpException) => e)
    expect(expired).toBeInstanceOf(HttpException)
    expect((expired as HttpException).getResponse()).toEqual((bogus as HttpException).getResponse())
    expect(update).not.toHaveBeenCalled()
  })

  it('lets only one of two concurrent uses win and frees the claim on failure', async () => {
    const { token } = await service.createLink('me', 'target')
    const results = await Promise.allSettled([
      service.resetPassword(token, 'newpass1'),
      service.resetPassword(token, 'newpass1'),
    ])
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1)

    const retry = await service.createLink('me', 'target')
    update.mockRejectedValueOnce(new Error('db down'))
    await expect(service.resetPassword(retry.token, 'newpass1')).rejects.toThrow('db down')
    await expect(service.resetPassword(retry.token, 'newpass1')).resolves.toEqual({ success: true })
  })
})
