import { IsNotEmpty, IsString } from 'class-validator'

export class GoogleUnlinkDto {
  @IsString()
  @IsNotEmpty()
  password: string
}
