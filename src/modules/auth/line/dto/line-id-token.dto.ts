import { IsNotEmpty, IsString, MaxLength } from 'class-validator'

// LIFF hands the page an ID token directly (`liff.getIDToken()`), so there is no code exchange.
export class LineIdTokenDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(4096)
  idToken: string
}
