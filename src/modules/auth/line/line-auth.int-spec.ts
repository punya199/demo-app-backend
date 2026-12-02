// Runs against a real throwaway Postgres via `yarn test:integration`.
import { randomUUID } from 'crypto'
import { AppConfigService } from '../../app-config/app-config.service'
import dataSource from '../../../config/database.config'
import { UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { InMemoryKvStore } from '../../kv-store/in-memory-kv-store'
import { sql, startTestDatabase, stopTestDatabase } from '../../monster/int-test-helpers'
import { AuthService } from '../auth.service'
import { LineAuthService } from './line-auth.service'
import { verifyLineCode } from './line-verifier'

jest.mock('./line-verifier')

const code = {
  code: 'c',
  codeVerifier: 'v'.repeat(43),
  redirectUri: 'https://app.example/auth/line/callback',
  nonce: 'n',
}

describe('LineAuthService auto-create (real database)', () => {
  const id = randomUUID()
  const subject = `it-${id}`
  const email = `it-${id}@it.example`
  const issueTokens = jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' })
  let service: LineAuthService

  beforeAll(async () => {
    await startTestDatabase()
    service = new LineAuthService(
      dataSource.getRepository(UserIdentityEntity),
      { issueTokens } as unknown as AuthService,
      new InMemoryKvStore(),
      dataSource,
      {
        get: () =>
          Promise.resolve({
            AUTH_PASSWORD_ENABLED: true,
            AUTH_LINE_ENABLED: true,
            LINE_AUTO_CREATE_USERS: true,
          }),
      } as unknown as AppConfigService
    )
  })

  afterAll(async () => {
    await sql(`DELETE FROM user_identities WHERE subject LIKE $1`, [`it-${id}%`])
    await sql(`DELETE FROM users WHERE lower(username) LIKE $1`, [`%${id}%`])
    await stopTestDatabase()
  })

  it('two simultaneous first sign-ins leave exactly one user and one identity, never a 500', async () => {
    ;(verifyLineCode as jest.Mock).mockResolvedValue({ subject, email })
    const results = await Promise.allSettled([
      service.login(code, '9.9.9.9'),
      service.login(code, '9.9.9.9'),
    ])
    for (const result of results) {
      if (result.status === 'rejected') {
        expect((result.reason as { getStatus?: () => number }).getStatus?.()).toBe(409)
      }
    }
    expect(results.some(r => r.status === 'fulfilled')).toBe(true)
    expect(await sql(`SELECT id FROM users WHERE username = $1`, [email])).toHaveLength(1)
    expect(await sql(`SELECT id FROM user_identities WHERE subject = $1`, [subject])).toHaveLength(
      1
    )
  })

  it('a username that exists in another case blocks sign-up with 409', async () => {
    const other = `it-${id}-case`
    await sql(`INSERT INTO users (username, password) VALUES ($1, 'x')`, [
      `${other.toUpperCase()}@it.example`,
    ])
    ;(verifyLineCode as jest.Mock).mockResolvedValue({
      subject: `${subject}-case`,
      email: `${other}@it.example`,
    })
    await expect(service.login(code, '8.8.8.8')).rejects.toMatchObject({ status: 409 })
    expect(
      await sql(`SELECT id FROM user_identities WHERE subject = $1`, [`${subject}-case`])
    ).toHaveLength(0)
  })
})
