// src/app.module.ts
import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { ServeStaticModule } from '@nestjs/serve-static'
import { TypeOrmModule } from '@nestjs/typeorm'
import { ClsModule } from 'nestjs-cls'
import { LoggerModule } from 'nestjs-pino'
import { join } from 'path'
import appConfig, { validationSchema } from './config/app-config'
import { clsServiceConfig } from './config/cls-service-config'
import { entities, subscribers } from './config/database.config'
import { pinoConfig } from './config/pino-config'
import { AppConfigModule } from './modules/app-config/app-config.module'
import { AttachmentModule } from './modules/attachment/attachment.module'
import { AuthModule } from './modules/auth/auth.module'
import { BillModule } from './modules/bill/bill.module'
import { HouseRentModule } from './modules/house-rent/house-rent.module'
import { KvStoreModule } from './modules/kv-store/kv-store.module'
import { PaojiaoLedgerModule } from './modules/paojiao-ledger/paojiao-ledger.module'
import { PermissionModule } from './modules/permission/permission.module'
import { UserModule } from './modules/user/user.module'
import { HealthModule } from './modules/health/health.module'
import { VotingModule } from './modules/voting/voting.module'
import { MonsterModule } from './modules/monster/monster.module'
import { TdModule } from './modules/td/td.module'
import { WalletModule } from './modules/wallet/wallet.module'

@Module({
  imports: [
    ClsModule.forRootAsync(clsServiceConfig),
    LoggerModule.forRoot(pinoConfig),
    ConfigModule.forRoot({
      isGlobal: true, // ทำให้ config ใช้ได้ทั่วทั้งแอป
      validationSchema: validationSchema, // ใช้ schema สำหรับ validate config
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: appConfig.DATABASE_HOST, // หรือชื่อ container docker ก็ได้
      port: appConfig.DATABASE_PORT,
      username: appConfig.DATABASE_USER,
      password: appConfig.DATABASE_PASSWORD,
      database: appConfig.DATABASE_NAME,
      ssl: appConfig.DATABASE_SSL ? { rejectUnauthorized: false } : false,
      entities: entities,
      subscribers: subscribers,
      migrations: ['dist/db/migrations/*.js'], // Use compiled JS files in production
      migrationsTableName: 'migrations',
      synchronize: false, // Disabled for production - use migrations instead
      migrationsRun: false, // Don't auto-run migrations
      logging: ['error'],
      uuidExtension: 'pgcrypto',
    }),
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'), // โฟลเดอร์ public
      serveRoot: '/', // เสิร์ฟจาก root path เช่น /images/xxx.png
    }),

    KvStoreModule,
    AppConfigModule,
    AuthModule,
    UserModule,
    BillModule,
    HouseRentModule,
    AttachmentModule,
    PermissionModule,
    PaojiaoLedgerModule,
    VotingModule,
    MonsterModule,
    WalletModule,
    TdModule,
    HealthModule,
  ],
})
export class AppModule {}
