import { Global, Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AppConfigEntity } from '../../db/entities/app-config.entity'
import { AppConfigController } from './app-config.controller'
import { AppConfigService } from './app-config.service'

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AppConfigEntity])],
  controllers: [AppConfigController],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppConfigModule {}
