import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm'
import { BaseModelEntity } from './base-model.entity'
import { UserEntity } from './user.entity'

export enum EnumIdentityProvider {
  GOOGLE = 'google',
  // LINE `sub`; also the id the Messaging API pushes to when both channels share one provider.
  LINE = 'line',
}

@Entity({ name: 'user_identities' })
// One external account belongs to one user.
@Index(['provider', 'subject'], { where: 'deleted_at IS NULL', unique: true })
// One account per provider per user.
@Index(['userId', 'provider'], { where: 'deleted_at IS NULL', unique: true })
export class UserIdentityEntity extends BaseModelEntity {
  @Column({ name: 'user_id', type: 'uuid', nullable: false })
  userId: string

  @Column({ name: 'provider', type: 'enum', enum: EnumIdentityProvider, nullable: false })
  provider: EnumIdentityProvider

  // The provider's immutable subject id (Google `sub`). Never an email.
  @Column({ name: 'subject', type: 'varchar', nullable: false })
  subject: string

  // Display only, may go stale. Null for providers that have none.
  @Column({ name: 'email', type: 'varchar', nullable: true })
  email: string | null

  @ManyToOne(() => UserEntity, { nullable: false })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity
}
