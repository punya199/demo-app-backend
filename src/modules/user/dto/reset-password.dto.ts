import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator'

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string

  // bcrypt silently ignores bytes past 72, so cap it instead of accepting a longer password it won't honour.
  @IsString()
  @MinLength(6)
  @MaxLength(72)
  newPassword: string
}
