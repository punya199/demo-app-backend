import { IsNotEmpty, IsString } from 'class-validator'

export class GoogleLinkDto {
  @IsString()
  @IsNotEmpty()
  idToken: string

  @IsString()
  @IsNotEmpty()
  password: string
}
