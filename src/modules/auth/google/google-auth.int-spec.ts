// Runs against a real throwaway Postgres via `yarn test:integration`.
import { randomUUID } from 'crypto'
import { AppConfigService } from '../../app-config/app-config.service'
import dataSource from '../../../config/database.config'
import { UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { InMemoryKvStore } from '../../kv-store/in-memory-kv-store'
import { sql, startTestDatabase, stopTestDatabase } from '../../monster/int-test-helpers'
import { AuthService } from '../auth.service'
import { GoogleAuthService } from './google-auth.service'
import { verifyGoogleIdToken } from './google-verifier'

jest.mock('./google-verifier')

describe('GoogleAuthService auto-create (real database)', () => {
  const subject = `it-${randomUUID()}`
  const email = `${subject}@it.example`
  const issueTokens = jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' })
  let service: GoogleAuthService

  beforeAll(async () => {
    await startTestDatabase()
    ;(verifyGoogleIdToken as jest.Mock).mockResolvedValue({ subject, email })
    service = new GoogleAuthService(
      dataSource.getRepository(UserIdentityEntity),
      { issueTokens } as unknown as AuthService,
      new InMemoryKvStore(),
      dataSource,
      {
        get: () => Promise.resolve({ AUTH_PASSWORD_ENABLED: true, GOOGLE_AUTO_CREATE_USERS: true }),
      } as unknown as AppConfigService
    )
  })

  afterAll(async () => {
    await sql(`DELETE FROM user_identities WHERE subject = $1`, [subject])
    await sql(`DELETE FROM users WHERE username = $1`, [email])
    await stopTestDatabase()
  })

  it('two simultaneous first sign-ins leave exactly one user and one identity, never a 500', async () => {
    const results = await Promise.allSettled([
      service.login('tok', '9.9.9.9'),
      service.login('tok', '9.9.9.9'),
    ])
    for (const result of results) {
      if (result.status === 'rejected') {
        expect((result.reason as { getStatus?: () => number }).getStatus?.()).toBe(409)
      }
    }
    expect(results.some(r => r.status === 'fulfilled')).toBe(true)
    const users = await sql(`SELECT id FROM users WHERE username = $1`, [email])
    const identities = await sql(`SELECT id FROM user_identities WHERE subject = $1`, [subject])
    expect(users).toHaveLength(1)
    expect(identities).toHaveLength(1)
  })
})
