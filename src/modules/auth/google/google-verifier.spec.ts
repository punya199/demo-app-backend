import { ServiceUnavailableException, UnauthorizedException } from '@nestjs/common'
import { OAuth2Client } from 'google-auth-library'
import appConfig from '../../../config/app-config'
import { verifyGoogleIdToken } from './google-verifier'

jest.mock('../../../config/app-config', () => ({
  __esModule: true,
  default: { GOOGLE_CLIENT_ID: 'client-id' },
}))
jest.mock('google-auth-library')

const verifyIdToken = jest.fn()
;(OAuth2Client as unknown as jest.Mock).mockImplementation(() => ({ verifyIdToken }))

const payload = (extra: Record<string, unknown> = {}) => ({
  getPayload: () => ({
    sub: 'sub-1',
    email: 'a@corp.example',
    email_verified: true,
    ...extra,
  }),
})

describe('verifyGoogleIdToken', () => {
  beforeEach(() => {
    verifyIdToken.mockReset()
    ;(appConfig as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = 'client-id'
  })

  it('returns subject and email for a valid token', async () => {
    verifyIdToken.mockResolvedValue(payload())
    await expect(verifyGoogleIdToken('tok')).resolves.toEqual({
      subject: 'sub-1',
      email: 'a@corp.example',
    })
    expect(verifyIdToken).toHaveBeenCalledWith({ idToken: 'tok', audience: 'client-id' })
  })

  it('rejects email_verified false', async () => {
    verifyIdToken.mockResolvedValue(payload({ email_verified: false }))
    await expect(verifyGoogleIdToken('tok')).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('accepts a personal Gmail token (no domain restriction)', async () => {
    verifyIdToken.mockResolvedValue(payload({ email: 'a@gmail.com' }))
    await expect(verifyGoogleIdToken('tok')).resolves.toEqual({
      subject: 'sub-1',
      email: 'a@gmail.com',
    })
  })

  it('maps a library throw (expired or wrong audience) to UnauthorizedException', async () => {
    verifyIdToken.mockRejectedValue(new Error('Token used too late'))
    await expect(verifyGoogleIdToken('tok')).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('answers 503 when GOOGLE_CLIENT_ID is empty', async () => {
    ;(appConfig as { GOOGLE_CLIENT_ID: string }).GOOGLE_CLIENT_ID = ''
    await expect(verifyGoogleIdToken('tok')).rejects.toBeInstanceOf(ServiceUnavailableException)
    expect(verifyIdToken).not.toHaveBeenCalled()
  })
})
