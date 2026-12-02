import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { OAuth2Client, TokenPayload } from 'google-auth-library'
import appConfig from '../../../config/app-config'

// Lazy singleton: keeps Google's cached signing certs between calls.
let client: OAuth2Client | undefined

// Verifies a Google ID token and returns the only two facts we keep: the immutable `sub` and the
// email (display only). Every failure is a 401 so a bad token never surfaces as a 500.
export const verifyGoogleIdToken = async (
  idToken: string
): Promise<{ subject: string; email: string }> => {
  if (!appConfig.GOOGLE_CLIENT_ID) {
    throw new ServiceUnavailableException('Google sign-in is not configured')
  }
  let payload: TokenPayload | undefined
  try {
    client ??= new OAuth2Client()
    const ticket = await client.verifyIdToken({ idToken, audience: appConfig.GOOGLE_CLIENT_ID })
    payload = ticket.getPayload()
  } catch {
    throw new UnauthorizedException('Google token is invalid or expired')
  }
  if (
    !payload?.sub ||
    !payload.email ||
    payload.email_verified !== true ||
    payload.hd !== appConfig.GOOGLE_ALLOWED_DOMAIN
  ) {
    throw new UnauthorizedException('Google account is not allowed')
  }
  return { subject: payload.sub, email: payload.email }
}
