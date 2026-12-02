import { ExecutionContext } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { UserRole } from '../../db/entities/user.entity'
import { RolesGuard } from '../auth/role.guard'
import { AppConfigController } from './app-config.controller'

describe('AppConfigController access', () => {
  const guard = new RolesGuard(new Reflector())
  const context = (role: UserRole) =>
    ({
      getHandler: () => () => undefined,
      getClass: () => AppConfigController,
      switchToHttp: () => ({ getRequest: () => ({ user: { role } }) }),
    }) as unknown as ExecutionContext

  // The role is set once on the class, so every route (get, schema, update) is covered.
  it('is super-admin only', () => {
    expect(guard.canActivate(context(UserRole.USER))).toBe(false)
    expect(guard.canActivate(context(UserRole.ADMIN))).toBe(false)
    expect(guard.canActivate(context(UserRole.SUPER_ADMIN))).toBe(true)
  })
})
