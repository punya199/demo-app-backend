// Runs against a real throwaway Postgres via `yarn test:integration`.
import appConfig from '../../config/app-config'
import dataSource from '../../config/database.config'
import { AppConfigEntity } from '../../db/entities/app-config.entity'
import { sql, startTestDatabase, stopTestDatabase } from '../monster/int-test-helpers'
import { appConfigDefaults } from './app-config.schema'
import { AppConfigService } from './app-config.service'

describe('AppConfigService (real database)', () => {
  let service: AppConfigService

  beforeAll(async () => {
    await startTestDatabase()
    appConfig.GOOGLE_CLIENT_ID = 'client-id'
    await sql(`DELETE FROM app_configs`)
    service = new AppConfigService(dataSource.getRepository(AppConfigEntity))
  })

  afterAll(async () => {
    await sql(`DELETE FROM app_configs`)
    await stopTestDatabase()
  })

  it('init creates the singleton row once, even when replicas boot together', async () => {
    await Promise.all([service.onModuleInit(), service.onModuleInit()])
    const rows = await sql<{ data: unknown }[]>(`SELECT data FROM app_configs`)
    expect(rows).toHaveLength(1)
    expect(rows[0].data).toEqual(appConfigDefaults)
  })

  it('a second init does not overwrite edited values', async () => {
    await service.update({ GOOGLE_AUTO_CREATE_USERS: true }, '00000000-0000-0000-0000-000000000001')
    await service.onModuleInit()
    const [row] = await sql<{ data: Record<string, unknown> }[]>(`SELECT data FROM app_configs`)
    expect(row.data.GOOGLE_AUTO_CREATE_USERS).toBe(true)
  })

  it('PATCH round-trips through the database', async () => {
    await service.update({ AUTH_PASSWORD_ENABLED: false }, '00000000-0000-0000-0000-000000000001')
    const fresh = new AppConfigService(dataSource.getRepository(AppConfigEntity))
    await expect(fresh.get()).resolves.toEqual({
      AUTH_PASSWORD_ENABLED: false,
      AUTH_GOOGLE_ENABLED: true,
      AUTH_LINE_ENABLED: false,
      LINE_AUTO_CREATE_USERS: false,
      GOOGLE_AUTO_CREATE_USERS: true,
    })
  })

  it('the table refuses a second row', async () => {
    await expect(sql(`INSERT INTO app_configs (data) VALUES ('{}')`)).rejects.toThrow()
  })
})
