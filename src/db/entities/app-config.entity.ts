import { Column, Entity } from 'typeorm'
import { BaseModelEntity } from './base-model.entity'

// Singleton row: `singleton` is always true and UNIQUE, so a second row cannot exist.
@Entity({ name: 'app_configs' })
export class AppConfigEntity extends BaseModelEntity {
  @Column({ name: 'singleton', type: 'boolean', default: true, unique: true })
  singleton: boolean

  @Column({ name: 'data', type: 'jsonb', default: () => `'{}'` })
  data: Record<string, unknown>
}
