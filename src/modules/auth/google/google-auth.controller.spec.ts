import { GUARDS_METADATA } from '@nestjs/common/constants'
import { TdRateLimitGuard } from '../../td/td-rate-limit.guard'
import { JwtAccessTokenAuthGuard } from '../../authentication/guard/jwt-access-token-auth.guard'
import { GoogleAuthController } from './google-auth.controller'

// Guards run in array order. The per-user limit reads request.user, so the JWT guard must come
// first; otherwise it sees no user and answers 403 to everybody, logged in or not.
const guardsOf = (method: keyof GoogleAuthController) =>
  Reflect.getMetadata(GUARDS_METADATA, GoogleAuthController.prototype[method]) as
    | unknown[]
    | undefined

describe('GoogleAuthController guards', () => {
  it.each(['status', 'link', 'unlink'] as const)(
    '%s runs the JWT guard before the per-user rate limit',
    method => {
      const guards = guardsOf(method) ?? []
      const jwt = guards.indexOf(JwtAccessTokenAuthGuard)
      const limit = guards.findIndex(guard => guard instanceof TdRateLimitGuard)
      expect(jwt).toBeGreaterThanOrEqual(0)
      expect(limit).toBeGreaterThan(jwt)
    }
  )

  it('login stays public (no guards)', () => {
    expect(guardsOf('login')).toBeUndefined()
  })
})
