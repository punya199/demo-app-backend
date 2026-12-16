import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator'

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string

  // Upper bound so nobody can make the server hash megabytes of input.
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword: string
}
