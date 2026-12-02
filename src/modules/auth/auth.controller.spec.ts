import { DataSource } from 'typeorm'
import appConfig from '../../config/app-config'
import { AuthenticationService } from '../authentication/authentication.service'
import { AuthController } from './auth.controller'
import { AuthService } from './auth.service'

describe('AuthController config', () => {
  const controller = new AuthController(
    {} as AuthService,
    {} as DataSource,
    {} as AuthenticationService
  )
  const original = appConfig.AUTH_PASSWORD_ENABLED

  afterEach(() => {
    appConfig.AUTH_PASSWORD_ENABLED = original
  })

  it('config reports passwordLoginEnabled from env', () => {
    appConfig.AUTH_PASSWORD_ENABLED = true
    expect(controller.config()).toEqual({ passwordLoginEnabled: true })
    appConfig.AUTH_PASSWORD_ENABLED = false
    expect(controller.config()).toEqual({ passwordLoginEnabled: false })
  })
})
