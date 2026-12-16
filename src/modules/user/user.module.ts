import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { PermissionsEntity } from '../../db/entities/permissions'
import { UserEntity } from '../../db/entities/user.entity'
import { UserIdentityEntity } from '../../db/entities/user-identity.entity'
import { PasswordResetService } from './password-reset.service'
import { UserController } from './user.controller'
import { UserService } from './user.service'

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, PermissionsEntity, UserIdentityEntity])],
  providers: [UserService, PasswordResetService],
  controllers: [UserController],
})
export class UserModule {}
