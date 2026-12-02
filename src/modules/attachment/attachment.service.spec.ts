import { NotFoundException } from '@nestjs/common'
import { AttachmentService, thumbnailKeyOf } from './attachment.service'

type SentCommand = { constructor: { name: string }; input: { Key: string } }
const send = jest.fn()
jest.mock('../../utils/s3-client', () => ({
  s3Client: { send: (...args: unknown[]): unknown => send(...args) },
}))
const mockSigned: { Key: string; ResponseContentType?: string; ResponseCacheControl?: string }[] =
  []
jest.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: (
    _c: unknown,
    cmd: { input: { Key: string; ResponseContentType?: string; ResponseCacheControl?: string } }
  ) => {
    mockSigned.push(cmd.input)
    return Promise.resolve(`signed:${cmd.input.Key}`)
  },
}))
jest.mock('sharp', () =>
  jest.fn(() => ({
    resize: () => ({ png: () => ({ toBuffer: () => Promise.resolve(Buffer.from('t')) }) }),
  }))
)

const missing = Object.assign(new Error('missing'), { name: 'NoSuchKey' })

// `objects` = keys that exist in the bucket; records the commands sent.
const bucket = (objects: string[]) => {
  send.mockImplementation((cmd: SentCommand) => {
    const exists = objects.includes(cmd.input.Key)
    if (cmd.constructor.name === 'PutObjectCommand') return Promise.resolve({})
    if (!exists) return Promise.reject(missing)
    return Promise.resolve({
      Body: { transformToByteArray: () => Promise.resolve(new Uint8Array([1])) },
    })
  })
}
const sent = (name: string) =>
  (send.mock.calls as [SentCommand][]).filter(([c]) => c.constructor.name === name)

describe('thumbnailKeyOf', () => {
  it.each([
    ['uploads/a.png', 'uploads/a-thumbnail.png'],
    ['uploads/a.jpg', 'uploads/a-thumbnail.png'],
    ['uploads/my.photo.webp', 'uploads/my.photo-thumbnail.png'],
    ['uploads/noext', 'uploads/noext-thumbnail.png'],
  ])('%s -> %s', (input, expected) => expect(thumbnailKeyOf(input)).toBe(expected))
})

describe('AttachmentService.getAttachmentFilePresignedUrl', () => {
  const make = (attachment: object | null) =>
    new AttachmentService({ findOne: () => Promise.resolve(attachment) } as never)
  const image = { filePath: 'uploads/a.png', mimeType: 'image/png' }
  const pdf = { filePath: 'uploads/a.pdf', mimeType: 'application/pdf' }

  beforeEach(() => {
    send.mockReset()
    mockSigned.length = 0
  })

  it('serves a PDF itself, never a thumbnail', async () => {
    bucket(['uploads/a.pdf'])
    await expect(make(pdf).getAttachmentFilePresignedUrl('1', { thumbnail: true })).resolves.toBe(
      'signed:uploads/a.pdf'
    )
    expect(sent('PutObjectCommand')).toHaveLength(0)
  })

  it('uses an existing thumbnail without touching the original', async () => {
    bucket(['uploads/a.png', 'uploads/a-thumbnail.png'])
    await expect(make(image).getAttachmentFilePresignedUrl('1', { thumbnail: true })).resolves.toBe(
      'signed:uploads/a-thumbnail.png'
    )
    expect(sent('GetObjectCommand')).toHaveLength(0)
    expect(sent('PutObjectCommand')).toHaveLength(0)
  })

  it('builds the missing thumbnail from the original', async () => {
    bucket(['uploads/a.png'])
    await make(image).getAttachmentFilePresignedUrl('1', { thumbnail: true })
    expect(sent('PutObjectCommand').map(([c]) => c.input.Key)).toEqual(['uploads/a-thumbnail.png'])
  })

  it('is a 404, not a 500, when the original file is missing', async () => {
    bucket([])
    await expect(
      make(image).getAttachmentFilePresignedUrl('1', { thumbnail: true })
    ).rejects.toBeInstanceOf(NotFoundException)
    await expect(make(image).getAttachmentFilePresignedUrl('1', {})).rejects.toBeInstanceOf(
      NotFoundException
    )
  })

  it('never overwrites the original when a plain file request finds nothing', async () => {
    bucket([])
    await make(image)
      .getAttachmentFilePresignedUrl('1', {})
      .catch(() => undefined)
    expect(sent('PutObjectCommand')).toHaveLength(0)
  })

  it('does not treat a permission error as a missing thumbnail', async () => {
    send.mockRejectedValue(
      Object.assign(new Error('denied'), {
        name: 'AccessDenied',
        $metadata: { httpStatusCode: 403 },
      })
    )
    await expect(
      make(image).getAttachmentFilePresignedUrl('1', { thumbnail: true })
    ).rejects.toThrow('denied')
    expect(sent('PutObjectCommand')).toHaveLength(0)
  })

  it('tells the browser the real content type so a PDF displays instead of downloading', async () => {
    bucket(['uploads/a.pdf', 'uploads/a.png', 'uploads/a-thumbnail.png'])
    await make(pdf).getAttachmentFilePresignedUrl('1', {})
    await make(pdf).getAttachmentFilePresignedUrl('1', { thumbnail: true }) // PDF: still the file
    await make(image).getAttachmentFilePresignedUrl('1', {})
    await make(image).getAttachmentFilePresignedUrl('1', { thumbnail: true })
    expect(mockSigned.map(s => s.ResponseContentType)).toEqual([
      'application/pdf',
      'application/pdf',
      'image/png',
      'image/png',
    ])
  })

  it('lets the browser reuse the image for less than the signature lifetime', async () => {
    bucket(['uploads/a.png'])
    await make(image).getAttachmentFilePresignedUrl('1', {})
    expect(mockSigned[0].ResponseCacheControl).toBe('private, max-age=240')
  })
})
