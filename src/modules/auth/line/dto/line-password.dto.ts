import { IsNotEmpty, IsString } from 'class-validator'

export class LinePasswordDto {
  @IsString()
  @IsNotEmpty()
  password: string
}
