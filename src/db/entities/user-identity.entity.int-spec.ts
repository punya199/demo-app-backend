// Runs against a real throwaway Postgres via `yarn test:integration`.
import { randomUUID } from 'crypto'
import dataSource from '../../config/database.config'
import {
  createUser,
  sql,
  startTestDatabase,
  stopTestDatabase,
} from '../../modules/monster/int-test-helpers'
import { EnumIdentityProvider, UserIdentityEntity } from './user-identity.entity'

describe('UserIdentityEntity (unique indexes)', () => {
  const repo = () => dataSource.getRepository(UserIdentityEntity)
  const subjects: string[] = []
  const newSubject = () => {
    const subject = `it-${randomUUID()}`
    subjects.push(subject)
    return subject
  }

  beforeAll(async () => {
    await startTestDatabase()
  })

  afterAll(async () => {
    await sql(`DELETE FROM user_identities WHERE subject = ANY($1)`, [subjects])
    await stopTestDatabase()
  })

  const link = (userId: string, subject: string) =>
    repo().save(
      repo().create({ userId, provider: EnumIdentityProvider.GOOGLE, subject, email: 'a@b.c' })
    )

  it('rejects a second live identity with the same (provider, subject)', async () => {
    const subject = newSubject()
    await link(await createUser(), subject)
    await expect(link(await createUser(), subject)).rejects.toMatchObject({ code: '23505' })
  })

  it('rejects a second live google identity for the same user', async () => {
    const userId = await createUser()
    await link(userId, newSubject())
    await expect(link(userId, newSubject())).rejects.toMatchObject({ code: '23505' })
  })

  it('allows relinking after soft-delete', async () => {
    const userId = await createUser()
    const subject = newSubject()
    const first = await link(userId, subject)
    await repo().softRemove(first)
    await expect(link(userId, subject)).resolves.toMatchObject({ subject })
  })

  it('migration down() drops user_identities and up() recreates it', async () => {
    const runner = dataSource.createQueryRunner()
    await runner.startTransaction()
    try {
      const migration = dataSource.migrations.find(m => m.name?.startsWith('CreateUserIdentities'))
      await migration!.down(runner)
      expect(await runner.hasTable('user_identities')).toBe(false)
      await migration!.up(runner)
      expect(await runner.hasTable('user_identities')).toBe(true)
    } finally {
      await runner.rollbackTransaction()
      await runner.release()
    }
  })
})
