import { IsNotEmpty, IsString } from 'class-validator'
import { LineIdTokenDto } from './line-id-token.dto'

export class LineLiffLinkDto extends LineIdTokenDto {
  @IsString()
  @IsNotEmpty()
  password: string
}
