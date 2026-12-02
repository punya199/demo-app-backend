import { BadRequestException, ConflictException } from '@nestjs/common'
import appConfig from '../../config/app-config'
import { AppConfigEntity } from '../../db/entities/app-config.entity'
import { appConfigDefaults } from './app-config.schema'
import { APP_CONFIG_CACHE_TTL_MS, AppConfigService } from './app-config.service'

jest.mock('../../config/app-config', () => ({
  __esModule: true,
  default: { GOOGLE_CLIENT_ID: 'client-id' },
}))

describe('AppConfigService', () => {
  let row: Partial<AppConfigEntity> | null
  let repo: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock }
  let service: AppConfigService

  beforeEach(() => {
    ;(appConfig as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = 'client-id'
    row = null
    repo = {
      findOne: jest.fn().mockImplementation(() => Promise.resolve(row)),
      create: jest.fn().mockImplementation((v: Partial<AppConfigEntity>) => v),
      save: jest.fn().mockImplementation((v: Partial<AppConfigEntity>) => {
        row = v
        return Promise.resolve(v)
      }),
    }
    service = new AppConfigService(repo as never)
  })

  it('returns the defaults when the row is missing or empty', async () => {
    await expect(service.get()).resolves.toEqual(appConfigDefaults)
    row = { data: {} }
    service = new AppConfigService(repo as never)
    await expect(service.get()).resolves.toEqual(appConfigDefaults)
  })

  it('merges a partial patch and keeps the other keys', async () => {
    row = { data: { AUTH_PASSWORD_ENABLED: false } }
    const result = await service.update({ GOOGLE_AUTO_CREATE_USERS: true }, 'user-1')
    expect(result).toEqual({
      AUTH_PASSWORD_ENABLED: false,
      AUTH_GOOGLE_ENABLED: true,
      AUTH_LINE_ENABLED: false,
      LINE_AUTO_CREATE_USERS: false,
      GOOGLE_AUTO_CREATE_USERS: true,
    })
    expect(repo.save).toHaveBeenCalledWith(
      expect.objectContaining({ updaterId: 'user-1', data: result })
    )
  })

  it('an empty patch changes nothing', async () => {
    row = { data: { AUTH_PASSWORD_ENABLED: false } }
    await expect(service.update({}, 'user-1')).resolves.toEqual({
      AUTH_PASSWORD_ENABLED: false,
      AUTH_GOOGLE_ENABLED: true,
      AUTH_LINE_ENABLED: false,
      LINE_AUTO_CREATE_USERS: false,
      GOOGLE_AUTO_CREATE_USERS: false,
    })
  })

  it.each([[{ NOPE: true }], [{ AUTH_PASSWORD_ENABLED: 'yes' }]])(
    'rejects an invalid patch %j with 400 and writes nothing',
    async patch => {
      await expect(service.update(patch, 'user-1')).rejects.toBeInstanceOf(BadRequestException)
      expect(repo.save).not.toHaveBeenCalled()
    }
  )

  it('409 when turning password login off without GOOGLE_CLIENT_ID', async () => {
    ;(appConfig as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = ''
    await expect(service.update({ AUTH_PASSWORD_ENABLED: false }, 'user-1')).rejects.toBeInstanceOf(
      ConflictException
    )
    expect(repo.save).not.toHaveBeenCalled()
  })

  it('409 when turning Google off while password login is off', async () => {
    row = { data: { AUTH_PASSWORD_ENABLED: false } }
    await expect(service.update({ AUTH_GOOGLE_ENABLED: false }, 'user-1')).rejects.toBeInstanceOf(
      ConflictException
    )
    expect(repo.save).not.toHaveBeenCalled()
  })

  it('409 when turning both methods off in one patch', async () => {
    await expect(
      service.update({ AUTH_PASSWORD_ENABLED: false, AUTH_GOOGLE_ENABLED: false }, 'user-1')
    ).rejects.toBeInstanceOf(ConflictException)
  })

  it('turning Google off is fine while password login is on', async () => {
    await expect(service.update({ AUTH_GOOGLE_ENABLED: false }, 'user-1')).resolves.toMatchObject({
      AUTH_GOOGLE_ENABLED: false,
    })
  })

  it('a patch refreshes the cache at once; otherwise the cache expires after the TTL', async () => {
    jest.useFakeTimers()
    try {
      await service.get()
      await service.update({ GOOGLE_AUTO_CREATE_USERS: true }, 'user-1')
      repo.findOne.mockClear()
      await expect(service.get()).resolves.toMatchObject({ GOOGLE_AUTO_CREATE_USERS: true })
      expect(repo.findOne).not.toHaveBeenCalled()

      jest.advanceTimersByTime(APP_CONFIG_CACHE_TTL_MS + 1)
      await service.get()
      expect(repo.findOne).toHaveBeenCalledTimes(1)
    } finally {
      jest.useRealTimers()
    }
  })

  it('json schema carries title, type and default for the UI', () => {
    const schema = service.getJsonSchema() as {
      properties: Record<string, { type: string; title: string; default: unknown }>
    }
    expect(schema.properties.AUTH_PASSWORD_ENABLED).toMatchObject({
      type: 'boolean',
      title: 'Password login',
      default: true,
    })
    expect(schema.properties.GOOGLE_AUTO_CREATE_USERS.default).toBe(false)
  })
})
