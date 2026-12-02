import {
  BadRequestException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import appConfig from '../../../config/app-config'
import { verifyLineCode, verifyLineIdToken } from './line-verifier'

jest.mock('../../../config/app-config', () => ({
  __esModule: true,
  default: { LINE_CHANNEL_ID: 'chan-id', LINE_CHANNEL_SECRET: 'chan-secret' },
}))

const cfg = appConfig as unknown as { LINE_CHANNEL_ID: string; LINE_CHANNEL_SECRET: string }
const params = {
  code: 'c',
  codeVerifier: 'v'.repeat(43),
  redirectUri: 'https://app.example/auth/line/callback',
  nonce: 'n-1',
}
const reply = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) } as Response)

describe('verifyLineCode', () => {
  const fetchMock = jest.spyOn(global, 'fetch')

  beforeEach(() => {
    fetchMock.mockReset()
    cfg.LINE_CHANNEL_ID = 'chan-id'
    cfg.LINE_CHANNEL_SECRET = 'chan-secret'
  })

  const happy = (claims: Record<string, unknown> = {}) =>
    fetchMock
      .mockReturnValueOnce(reply({ id_token: 'idt' }))
      .mockReturnValueOnce(reply({ sub: 'U1', nonce: 'n-1', email: 'A@Corp.Example ', ...claims }))

  it('exchanges the code with PKCE, verifies the token, and returns sub + lowercased email', async () => {
    happy()
    await expect(verifyLineCode(params)).resolves.toEqual({
      subject: 'U1',
      email: 'a@corp.example',
    })
    const [tokenUrl, tokenInit] = fetchMock.mock.calls[0]
    expect(tokenUrl).toBe('https://api.line.me/oauth2/v2.1/token')
    const sent = (tokenInit?.body as URLSearchParams).toString()
    expect(sent).toContain('code_verifier=' + 'v'.repeat(43))
    expect(sent).toContain('client_secret=chan-secret')
    const verifyBody = (fetchMock.mock.calls[1][1]?.body as URLSearchParams).toString()
    expect(verifyBody).toContain('client_id=chan-id')
    expect(verifyBody).toContain('nonce=n-1')
  })

  it('answers 503 and calls nothing while the channel is not configured', async () => {
    cfg.LINE_CHANNEL_SECRET = ''
    await expect(verifyLineCode(params)).rejects.toBeInstanceOf(ServiceUnavailableException)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('maps a rejected code to 401', async () => {
    fetchMock.mockReturnValueOnce(reply({ error: 'invalid_grant' }, false))
    await expect(verifyLineCode(params)).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('maps a network failure to 503, never a 500', async () => {
    fetchMock.mockRejectedValueOnce(new Error('ECONNRESET'))
    await expect(verifyLineCode(params)).rejects.toBeInstanceOf(ServiceUnavailableException)
  })

  it('rejects a token whose nonce does not match', async () => {
    happy({ nonce: 'other' })
    await expect(verifyLineCode(params)).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it.each([[undefined], [''], ['not-an-email']])(
    'rejects a missing email (%s) with 400',
    async email => {
      happy({ email })
      await expect(verifyLineCode(params)).rejects.toBeInstanceOf(BadRequestException)
    }
  )
})

describe('verifyLineIdToken (LIFF)', () => {
  const fetchMock = jest.spyOn(global, 'fetch')

  beforeEach(() => {
    fetchMock.mockReset()
    cfg.LINE_CHANNEL_ID = 'chan-id'
    cfg.LINE_CHANNEL_SECRET = ''
  })

  it('verifies the token for our channel with no nonce and no channel secret, and returns sub + email', async () => {
    fetchMock.mockReturnValueOnce(reply({ sub: 'U1', email: 'A@Corp.Example' }))
    await expect(verifyLineIdToken('idt')).resolves.toEqual({
      subject: 'U1',
      email: 'a@corp.example',
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://api.line.me/oauth2/v2.1/verify')
    const body = (init?.body as URLSearchParams).toString()
    expect(body).toContain('id_token=idt')
    expect(body).toContain('client_id=chan-id')
    expect(body).not.toContain('nonce')
  })

  it('answers 503 and calls nothing while the channel id is not configured', async () => {
    cfg.LINE_CHANNEL_ID = ''
    await expect(verifyLineIdToken('idt')).rejects.toBeInstanceOf(ServiceUnavailableException)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('maps a token LINE rejects (wrong channel or expired) to 401', async () => {
    fetchMock.mockReturnValueOnce(reply({ error: 'invalid_request' }, false))
    await expect(verifyLineIdToken('idt')).rejects.toBeInstanceOf(UnauthorizedException)
  })

  it('rejects a token without an email with 400', async () => {
    fetchMock.mockReturnValueOnce(reply({ sub: 'U1' }))
    await expect(verifyLineIdToken('idt')).rejects.toBeInstanceOf(BadRequestException)
  })

  it('rejects a response without a sub with 401', async () => {
    fetchMock.mockReturnValueOnce(reply({ email: 'a@corp.example' }))
    await expect(verifyLineIdToken('idt')).rejects.toBeInstanceOf(UnauthorizedException)
  })
})
