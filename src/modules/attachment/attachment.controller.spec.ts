import { NotFoundException } from '@nestjs/common'
import { AttachmentController } from './attachment.controller'

const fakeRes = () => {
  const headers: Record<string, string> = {}
  return {
    headers,
    setHeader: (k: string, v: string) => (headers[k] = v),
    redirect: jest.fn(),
  }
}

describe('AttachmentController.getAttachmentFile caching', () => {
  it('caches the redirect privately for 4 minutes (under the 5 minute signature)', async () => {
    const res = fakeRes()
    const service = { getAttachmentFilePresignedUrl: jest.fn().mockResolvedValue('https://signed') }
    await new AttachmentController(service as never).getAttachmentFile('1', {}, res as never)
    expect(res.headers['Cache-Control']).toBe('private, max-age=240')
    expect(res.redirect).toHaveBeenCalledWith(307, 'https://signed')
  })

  it('never caches an error, so a re-uploaded file shows up straight away', async () => {
    const res = fakeRes()
    const service = {
      getAttachmentFilePresignedUrl: jest.fn().mockRejectedValue(new NotFoundException()),
    }
    await expect(
      new AttachmentController(service as never).getAttachmentFile('1', {}, res as never)
    ).rejects.toBeInstanceOf(NotFoundException)
    expect(res.headers['Cache-Control']).toBe('no-store')
    expect(res.redirect).not.toHaveBeenCalled()
  })
})
