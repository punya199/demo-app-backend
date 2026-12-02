import { GUARDS_METADATA } from '@nestjs/common/constants'
import { TdRateLimitGuard } from '../../td/td-rate-limit.guard'
import { JwtAccessTokenAuthGuard } from '../../authentication/guard/jwt-access-token-auth.guard'
import { LineAuthController } from './line-auth.controller'

// The per-user limit reads request.user, so the JWT guard must come first.
const guardsOf = (method: keyof LineAuthController) =>
  Reflect.getMetadata(GUARDS_METADATA, LineAuthController.prototype[method]) as
    | unknown[]
    | undefined

describe('LineAuthController guards', () => {
  it.each(['status', 'startLink', 'link', 'liffLink', 'unlink'] as const)(
    '%s runs the JWT guard before the per-user rate limit',
    method => {
      const guards = guardsOf(method) ?? []
      const jwt = guards.indexOf(JwtAccessTokenAuthGuard)
      const limit = guards.findIndex(guard => guard instanceof TdRateLimitGuard)
      expect(jwt).toBeGreaterThanOrEqual(0)
      expect(limit).toBeGreaterThan(jwt)
    }
  )

  it.each(['login', 'liffLogin'] as const)('%s stays public (no guards)', method => {
    expect(guardsOf(method)).toBeUndefined()
  })
})
