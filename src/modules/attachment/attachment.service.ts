import { GetObjectCommand, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import path from 'path'
import sharp from 'sharp'
import { Readable } from 'stream'
import { Repository } from 'typeorm'
import { appConfig } from '../../config/app-config'
import { AttachmentEntity } from '../../db/entities/attachment.entity'
import { s3Client } from '../../utils/s3-client'
import { GetAttachmentFileParamsDto } from './dto/get-attachment-file.dto'

// One thumbnail key scheme for upload and fetch: `uploads/a.jpg` -> `uploads/a-thumbnail.png`.
export const thumbnailKeyOf = (filePath: string) =>
  filePath.replace(/\.[^./]+$/, '') + '-thumbnail.png'

const isMissingObject = (error: unknown) => {
  const e = error as { name?: string; $metadata?: { httpStatusCode?: number } }
  return e?.name === 'NotFound' || e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404
}

@Injectable()
export class AttachmentService {
  constructor(
    @InjectRepository(AttachmentEntity)
    private readonly attachmentRepository: Repository<AttachmentEntity>
  ) {}

  async uploadFile(file: Express.Multer.File): Promise<AttachmentEntity> {
    if (!file) {
      throw new BadRequestException('No file provided')
    }

    // You can customize the upload path/logic here
    const originalFileName = file.originalname
    const originalFileExtension = originalFileName.split('.').pop() || ''
    const onlyFileName = originalFileName.split('.').slice(0, -1).join('.')
    let fileName = originalFileName

    if (['jpg', 'jpeg', 'png'].includes(originalFileExtension)) {
      fileName = onlyFileName + '.png'
    }

    const mimeType = file.mimetype
    const size = file.size

    let body = file.buffer
    const s3key = path.join('uploads', fileName)
    const isImage = mimeType.includes('image/')

    if (isImage) {
      body = await sharp(file.buffer)
        .resize({
          width: 1200,
          withoutEnlargement: true,
        })
        .png({
          quality: 80,
        })
        .toBuffer()

      const thumbnailKey = thumbnailKeyOf(s3key)
      const thumbnailBody = await sharp(body)
        .resize({
          width: 100,
          height: 100,
        })
        .png()
        .toBuffer()

      await s3Client.send(
        new PutObjectCommand({
          Bucket: appConfig.AWS_BUCKET_NAME,
          Key: thumbnailKey,
          Body: thumbnailBody,
          ContentType: 'image/png',
        })
      )
    }

    await s3Client.send(
      new PutObjectCommand({
        Bucket: appConfig.AWS_BUCKET_NAME,
        Key: s3key,
        Body: body,
        ContentType: isImage ? 'image/png' : mimeType,
      })
    )

    const attachment = this.attachmentRepository.create({
      fileName,
      filePath: s3key,
      mimeType: isImage ? 'image/png' : mimeType,
      size,
    })

    return this.attachmentRepository.save(attachment)
  }

  async getAttachmentsByAttachable(
    attachableId: string,
    attachableType: string
  ): Promise<AttachmentEntity[]> {
    return this.attachmentRepository.find({
      where: {
        attachableId,
        attachableType,
      },
      order: {
        createdAt: 'DESC',
      },
    })
  }

  async getAttachment(id: string): Promise<AttachmentEntity | null> {
    return this.attachmentRepository.findOne({
      where: { id },
    })
  }

  async getAttachmentFile(id: string) {
    const attachment = await this.getAttachment(id)
    if (!attachment) {
      throw new NotFoundException('Attachment not found')
    }

    const s3key = attachment.filePath

    const head = await s3Client.send(
      new HeadObjectCommand({
        Bucket: appConfig.AWS_BUCKET_NAME,
        Key: s3key,
      })
    )

    const getObjectCommand = new GetObjectCommand({
      Bucket: appConfig.AWS_BUCKET_NAME,
      Key: s3key,
    })
    const object = await s3Client.send(getObjectCommand)

    const readableStream = object.Body?.transformToWebStream()

    const readable = Readable.from(readableStream as unknown as ReadableStream)

    return {
      contentType: attachment.mimeType,
      filename: decodeURIComponent(attachment.fileName),
      readable,
      contentLength: head.ContentLength,
    }
  }

  async deleteAttachment(id: string): Promise<void> {
    await this.attachmentRepository.softDelete(id)
  }

  private async objectExists(key: string) {
    try {
      await s3Client.send(new HeadObjectCommand({ Bucket: appConfig.AWS_BUCKET_NAME, Key: key }))
      return true
    } catch (error) {
      if (isMissingObject(error)) return false
      throw error // permission/network errors are real failures, not "missing"
    }
  }

  // Builds the thumbnail from the original the first time it is asked for.
  private async ensureThumbnail(originalKey: string, thumbnailKey: string) {
    if (await this.objectExists(thumbnailKey)) return

    let original: Uint8Array | undefined
    try {
      const object = await s3Client.send(
        new GetObjectCommand({ Bucket: appConfig.AWS_BUCKET_NAME, Key: originalKey })
      )
      original = await object.Body?.transformToByteArray()
    } catch (error) {
      if (isMissingObject(error)) throw new NotFoundException('Attachment file not found')
      throw error
    }

    const thumbnailBody = await sharp(original).resize({ width: 100, height: 100 }).png().toBuffer()
    await s3Client.send(
      new PutObjectCommand({
        Bucket: appConfig.AWS_BUCKET_NAME,
        Key: thumbnailKey,
        Body: thumbnailBody,
        ContentType: 'image/png',
      })
    )
  }

  async getAttachmentFilePresignedUrl(id: string, params: GetAttachmentFileParamsDto) {
    const attachment = await this.getAttachment(id)
    if (!attachment) {
      throw new NotFoundException('Attachment not found')
    }

    // Only images have thumbnails; anything else (PDF) is served as the file itself.
    const wantsThumbnail = !!params.thumbnail && attachment.mimeType.startsWith('image/')
    const s3key = wantsThumbnail ? thumbnailKeyOf(attachment.filePath) : attachment.filePath

    if (wantsThumbnail) {
      await this.ensureThumbnail(attachment.filePath, s3key)
    } else if (!(await this.objectExists(s3key))) {
      throw new NotFoundException('Attachment file not found')
    }

    return getSignedUrl(
      s3Client,
      new GetObjectCommand({
        Bucket: appConfig.AWS_BUCKET_NAME,
        Key: s3key,
        // stored objects have no content type (octet-stream), so the browser would download PDFs
        ResponseContentType: wantsThumbnail ? 'image/png' : attachment.mimeType,
        // same window as the controller's redirect, so the browser reuses the image too
        ResponseCacheControl: 'private, max-age=240',
      }),
      { expiresIn: 5 * 60 }
    )
  }
}
