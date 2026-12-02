import {
  BadRequestException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import appConfig from '../../../config/app-config'
import { LineCodeDto } from './dto/line-code.dto'

const TOKEN_URL = 'https://api.line.me/oauth2/v2.1/token'
const VERIFY_URL = 'https://api.line.me/oauth2/v2.1/verify'
const TIMEOUT_MS = 10_000

export const LINE_NO_EMAIL =
  'บัญชี LINE นี้ไม่มีอีเมล กรุณาเพิ่มอีเมลใน LINE และอนุญาตให้แชร์อีเมล แล้วลองใหม่'

const postForm = async (url: string, body: Record<string, string>) => {
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    throw new ServiceUnavailableException('LINE is unreachable')
  }
  if (!res.ok) {
    throw new UnauthorizedException('LINE code is invalid or expired')
  }
  return (await res.json()) as Record<string, unknown>
}

// Has LINE verify an ID token for our channel (signature, expiry, audience; the nonce too when one
// was sent). We keep two facts: the immutable `sub` (the LINE user id) and the email, which LINE
// does not promise is verified, so it is display-only and never a match key. Used by the web flow
// (after its code exchange) and by LIFF, which hands the page an ID token directly. A LIFF token
// carries no nonce, so it is only as strong as its ~1 hour lifetime.
export const verifyLineIdToken = async (
  idToken: string,
  nonce?: string
): Promise<{ subject: string; email: string }> => {
  const clientId = appConfig.LINE_CHANNEL_ID
  if (!clientId) {
    throw new ServiceUnavailableException('LINE sign-in is not configured')
  }
  const claims = await postForm(VERIFY_URL, {
    id_token: idToken,
    client_id: clientId,
    ...(nonce ? { nonce } : {}),
  })
  if (typeof claims.sub !== 'string' || !claims.sub || (nonce && claims.nonce !== nonce)) {
    throw new UnauthorizedException('LINE account is not allowed')
  }
  const email = typeof claims.email === 'string' ? claims.email.trim().toLowerCase() : ''
  if (!email.includes('@')) {
    throw new BadRequestException(LINE_NO_EMAIL)
  }
  return { subject: claims.sub, email }
}

// Swaps the authorization code (with the PKCE verifier) for an ID token, then verifies it.
export const verifyLineCode = async (
  params: LineCodeDto
): Promise<{ subject: string; email: string }> => {
  const { LINE_CHANNEL_ID: clientId, LINE_CHANNEL_SECRET: clientSecret } = appConfig
  if (!clientId || !clientSecret) {
    throw new ServiceUnavailableException('LINE sign-in is not configured')
  }
  const token = await postForm(TOKEN_URL, {
    grant_type: 'authorization_code',
    code: params.code,
    redirect_uri: params.redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
    code_verifier: params.codeVerifier,
  })
  if (typeof token.id_token !== 'string') {
    throw new UnauthorizedException('LINE did not return an ID token')
  }
  return verifyLineIdToken(token.id_token, params.nonce)
}
