import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import appConfig from '../../config/app-config'
import { PermissionsEntity } from '../../db/entities/permissions'
import { UserEntity } from '../../db/entities/user.entity'
import { UserIdentityEntity } from '../../db/entities/user-identity.entity'
import { AuthenticationModule } from '../authentication/authentication.module'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'
import { GoogleAuthController } from './google/google-auth.controller'
import { GoogleAuthService } from './google/google-auth.service'
import { LineAuthController } from './line/line-auth.controller'
import { LineAuthService } from './line/line-auth.service'
import { TwoFactorPendingGuard } from './two-factor-pending.guard'

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, PermissionsEntity, UserIdentityEntity]),
    AuthenticationModule.register({
      jwt: {
        secret: appConfig.JWT_SECRET,
        expiresIn: appConfig.JWT_EXPIRES_IN,
        refreshExpiresIn: appConfig.JWT_REFRESH_EXPIRES_IN,
        renewRefreshToken: appConfig.JWT_RENEW_REFRESH_TOKEN,
      },
      cookies: {
        httpOnly: appConfig.COOKIE_HTTP_ONLY,
        secure: appConfig.COOKIE_SECURE,
        sameSite: appConfig.COOKIE_SAME_SITE,
      },
    }),
  ],

  controllers: [AuthController, GoogleAuthController, LineAuthController],
  providers: [AuthService, GoogleAuthService, LineAuthService, TwoFactorPendingGuard],
})
export class AuthModule {}
