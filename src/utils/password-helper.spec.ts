import { comparePassword, hashPassword, isLegacyBcryptHash } from './password-helper'

const BCRYPT_HASH = '$2b$10$abcdefghijklmnopqrstuuABCDEFGHIJKLMNOPQRSTUVWXYZ0123'

describe('password-helper', () => {
  it('hashes a password into an argon2id hash with the OWASP-minimum parameters', async () => {
    const hash = await hashPassword('my-secret-password')

    expect(hash).not.toBe('my-secret-password')
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/)
  })

  it('matches the original password against its hash', async () => {
    const hash = await hashPassword('my-secret-password')

    await expect(comparePassword('my-secret-password', hash)).resolves.toBe(true)
  })

  it('rejects an incorrect password against a hash', async () => {
    const hash = await hashPassword('my-secret-password')

    await expect(comparePassword('wrong-password', hash)).resolves.toBe(false)
  })

  it('salts every hash differently', async () => {
    expect(await hashPassword('same')).not.toBe(await hashPassword('same'))
  })

  it('returns false instead of throwing for a legacy bcrypt or malformed hash', async () => {
    await expect(comparePassword('anything', BCRYPT_HASH)).resolves.toBe(false)
    await expect(comparePassword('anything', 'not-a-hash')).resolves.toBe(false)
    await expect(comparePassword('anything', '')).resolves.toBe(false)
  })

  it('recognises legacy bcrypt hashes by prefix only', async () => {
    expect(isLegacyBcryptHash(BCRYPT_HASH)).toBe(true)
    expect(isLegacyBcryptHash('$2a$12$xyz')).toBe(true)
    expect(isLegacyBcryptHash(await hashPassword('x'))).toBe(false)
  })
})
