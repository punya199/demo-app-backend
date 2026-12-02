import { IsNotEmpty, IsString, MaxLength } from 'class-validator'
import { LineCodeDto } from './line-code.dto'

export class LineLinkDto extends LineCodeDto {
  // The one-time value issued by POST /auth/line/link/start after the password check.
  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  state: string
}
