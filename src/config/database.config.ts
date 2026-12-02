import { DataSource } from 'typeorm'

import { AppConfigEntity } from '../db/entities/app-config.entity'
import { AttachmentEntity } from '../db/entities/attachment.entity'
import { BillEntity } from '../db/entities/bill.entity'
import { HouseRentEntity } from '../db/entities/house-rent'
import { HouseRentDetailEntity } from '../db/entities/house-rent-detail.entity'
import { HouseRentMemberEntity } from '../db/entities/house-rent-member.entity'
import { AdventureProgressEntity } from '../db/entities/adventure-progress.entity'
import { FriendInteractionEntity } from '../db/entities/friend-interaction.entity'
import { FriendshipEntity } from '../db/entities/friendship.entity'
import { PlayerCostumeEntity } from '../db/entities/player-costume.entity'
import { PlayerProfileEntity } from '../db/entities/player-profile.entity'
import { PassiveAllocationEntity } from '../db/entities/passive-allocation.entity'
import { RentalEntity } from '../db/entities/rental.entity'
import { SupportUnitEntity } from '../db/entities/support-unit.entity'
import { WorldBossDamageEntity } from '../db/entities/world-boss-damage.entity'
import { WorldBossEntity } from '../db/entities/world-boss.entity'
import { RaidProgressEntity } from '../db/entities/raid-progress.entity'
import { PvpBattleEntity } from '../db/entities/pvp-battle.entity'
import { PvpDefenseEntity } from '../db/entities/pvp-defense.entity'
import { PvpRatingEntity } from '../db/entities/pvp-rating.entity'
import { EnhanceLogEntity } from '../db/entities/enhance-log.entity'
import { EquipmentItemEntity } from '../db/entities/equipment-item.entity'
import { EquipmentLogEntity } from '../db/entities/equipment-log.entity'
import { CraftJobEntity } from '../db/entities/craft-job.entity'
import { CraftPityEntity } from '../db/entities/craft-pity.entity'
import { PetListingEntity } from '../db/entities/pet-listing.entity'
import { PlayerFurnitureEntity } from '../db/entities/player-furniture.entity'
import { DailyQuestProgressEntity } from '../db/entities/daily-quest-progress.entity'
import { InventoryItemEntity } from '../db/entities/inventory-item.entity'
import { LedgerItemEntity } from '../db/entities/ledger-item.entity'
import { MonsterDexEntity } from '../db/entities/monster-dex.entity'
import { MonsterLogEntity } from '../db/entities/monster-log.entity'
import { MonsterEntity } from '../db/entities/monster.entity'
import { PermissionsEntity } from '../db/entities/permissions'
import { PollOptionEntity } from '../db/entities/poll-option.entity'
import { PollVoteEntity } from '../db/entities/poll-vote.entity'
import { PollEntity } from '../db/entities/poll.entity'
import { UserEntity } from '../db/entities/user.entity'
import { UserIdentityEntity } from '../db/entities/user-identity.entity'
import { WalletTransactionEntity } from '../db/entities/wallet-transaction.entity'
import { WalletEntity } from '../db/entities/wallet.entity'
import { TdBattleSessionEntity } from '../db/entities/td/td-battle-session.entity'
import { TdCoreEntity } from '../db/entities/td/td-core.entity'
import { TdRelicEntity } from '../db/entities/td/td-relic.entity'
import { TdGachaPityEntity } from '../db/entities/td/td-gacha-pity.entity'
import { TdGachaPullEntity } from '../db/entities/td/td-gacha-pull.entity'
import { TdGearModEntity } from '../db/entities/td/td-gear-mod.entity'
import { TdHeroOwnedEntity } from '../db/entities/td/td-hero-owned.entity'
import { TdCurrencyLedgerEntity } from '../db/entities/td/td-currency-ledger.entity'
import { TdGoalClaimEntity } from '../db/entities/td/td-goal-claim.entity'
import { TdStageProgressEntity } from '../db/entities/td/td-stage-progress.entity'
import { TdPlayerProfileEntity } from '../db/entities/td/td-player-profile.entity'
import { AuditSubscriber } from '../db/subscribers/audit.subscriber'
import appConfig from './app-config'

// Determine if we're running in production (compiled JS) or development (TS)
const isProduction = process.env.NODE_ENV === 'production' || __filename.endsWith('.js')

export const entities = [
  UserEntity,
  UserIdentityEntity,
  AppConfigEntity,
  BillEntity,
  HouseRentEntity,
  HouseRentMemberEntity,
  HouseRentDetailEntity,
  AttachmentEntity,
  PermissionsEntity,
  LedgerItemEntity,
  PollEntity,
  PollOptionEntity,
  PollVoteEntity,
  MonsterEntity,
  MonsterLogEntity,
  MonsterDexEntity,
  AdventureProgressEntity,
  WalletEntity,
  WalletTransactionEntity,
  InventoryItemEntity,
  DailyQuestProgressEntity,
  EquipmentItemEntity,
  EquipmentLogEntity,
  EnhanceLogEntity,
  PvpDefenseEntity,
  PvpRatingEntity,
  PvpBattleEntity,
  RaidProgressEntity,
  WorldBossEntity,
  WorldBossDamageEntity,
  PlayerProfileEntity,
  PlayerCostumeEntity,
  FriendshipEntity,
  FriendInteractionEntity,
  SupportUnitEntity,
  RentalEntity,
  PassiveAllocationEntity,
  CraftJobEntity,
  CraftPityEntity,
  PlayerFurnitureEntity,
  PetListingEntity,
  TdPlayerProfileEntity,
  TdCurrencyLedgerEntity,
  TdGearModEntity,
  TdHeroOwnedEntity,
  TdGachaPityEntity,
  TdGachaPullEntity,
  TdBattleSessionEntity,
  TdStageProgressEntity,
  TdGoalClaimEntity,
  TdCoreEntity,
  TdRelicEntity,
]

export const subscribers = [AuditSubscriber]
export default new DataSource({
  type: 'postgres',
  host: appConfig.DATABASE_HOST,
  port: appConfig.DATABASE_PORT,
  username: appConfig.DATABASE_USER,
  password: appConfig.DATABASE_PASSWORD,
  database: appConfig.DATABASE_NAME,
  ssl: appConfig.DATABASE_SSL ? { rejectUnauthorized: false } : false,
  entities,
  subscribers: isProduction ? ['dist/**/*.subscriber.js'] : subscribers,
  migrations: isProduction ? ['dist/db/migrations/*.js'] : ['src/db/migrations/*.ts'],
  migrationsTableName: 'migrations',
  synchronize: false, // Important: disable for production
  logging: ['query', 'error'],
})
