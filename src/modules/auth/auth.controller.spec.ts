import { DataSource } from 'typeorm'
import { AppConfigService } from '../app-config/app-config.service'
import { AuthenticationService } from '../authentication/authentication.service'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'

describe('AuthController config', () => {
  const appCfg = {
    AUTH_PASSWORD_ENABLED: true,
    AUTH_GOOGLE_ENABLED: true,
    AUTH_LINE_ENABLED: false,
  }
  const controller = new AuthController(
    {} as AuthService,
    {} as DataSource,
    {} as AuthenticationService,
    { get: () => Promise.resolve(appCfg) } as unknown as AppConfigService
  )

  it('config reports both login switches from app config', async () => {
    appCfg.AUTH_PASSWORD_ENABLED = true
    appCfg.AUTH_GOOGLE_ENABLED = true
    await expect(controller.config()).resolves.toEqual({
      passwordLoginEnabled: true,
      googleLoginEnabled: true,
      lineLoginEnabled: false,
    })
    appCfg.AUTH_PASSWORD_ENABLED = false
    appCfg.AUTH_GOOGLE_ENABLED = false
    await expect(controller.config()).resolves.toEqual({
      passwordLoginEnabled: false,
      googleLoginEnabled: false,
      lineLoginEnabled: false,
    })
  })
})
