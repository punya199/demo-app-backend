import { BadRequestException, ConflictException, Injectable, OnModuleInit } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { Repository } from 'typeorm'
import appConfig from '../../config/app-config'
import { AppConfigEntity } from '../../db/entities/app-config.entity'
import {
  AppConfig,
  appConfigDefaults,
  appConfigJsonSchema,
  appConfigPatchSchema,
  appConfigSchema,
} from './app-config.schema'

// Other replicas pick up a change within this window (this replica refreshes at once).
export const APP_CONFIG_CACHE_TTL_MS = 30_000

@Injectable()
export class AppConfigService implements OnModuleInit {
  private cache?: { value: AppConfig; loadedAt: number }

  constructor(
    @InjectRepository(AppConfigEntity)
    private readonly repo: Repository<AppConfigEntity>
  ) {}

  // Create the singleton row if missing. DO NOTHING keeps it safe when replicas boot together.
  async onModuleInit() {
    await this.repo
      .createQueryBuilder()
      .insert()
      .values({ data: appConfigDefaults })
      .orIgnore()
      .execute()
    await this.load()
  }

  async get(): Promise<AppConfig> {
    const cache = this.cache
    if (cache && Date.now() - cache.loadedAt < APP_CONFIG_CACHE_TTL_MS) return cache.value
    return this.load()
  }

  getJsonSchema() {
    return appConfigJsonSchema()
  }

  async update(patch: unknown, userId: string): Promise<AppConfig> {
    const parsed = appConfigPatchSchema.safeParse(patch)
    if (!parsed.success) {
      throw new BadRequestException(
        parsed.error.issues.map(i => `${i.path.join('.')}: ${i.message}`)
      )
    }
    const row = (await this.repo.findOne({ where: {} })) ?? this.repo.create({ data: {} })
    const next = appConfigSchema.parse({ ...row.data, ...parsed.data })

    // At least one sign-in method must work, or only the super-admin break-glass login is left.
    const googleUsable = next.AUTH_GOOGLE_ENABLED && !!appConfig.GOOGLE_CLIENT_ID
    const lineUsable =
      next.AUTH_LINE_ENABLED && !!appConfig.LINE_CHANNEL_ID && !!appConfig.LINE_CHANNEL_SECRET
    if (!next.AUTH_PASSWORD_ENABLED && !googleUsable && !lineUsable) {
      throw new ConflictException(
        'Password login can only be off while Google or LINE sign-in is enabled and configured'
      )
    }

    row.data = next
    row.updaterId = userId
    await this.repo.save(row)
    this.cache = { value: next, loadedAt: Date.now() }
    return next
  }

  private async load(): Promise<AppConfig> {
    const row = await this.repo.findOne({ where: {} })
    const value = appConfigSchema.parse(row?.data ?? {})
    this.cache = { value, loadedAt: Date.now() }
    return value
  }
}
