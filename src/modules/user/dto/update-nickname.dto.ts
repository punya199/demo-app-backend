import { Transform } from 'class-transformer'
import { IsString, Length, Matches } from 'class-validator'

export class UpdateNicknameDto {
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(1, 255)
  // No control characters (newlines, NUL, ...) in a display name.
  @Matches(/^[^\p{Cc}]+$/u, { message: 'nickname must not contain control characters' })
  nickname: string
}
