import { IsNotEmpty, IsString, IsUrl, MaxLength, MinLength } from 'class-validator'

// What the browser got back from LINE plus the PKCE/nonce secrets it generated for this attempt.
export class LineCodeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  code: string

  @IsString()
  @MinLength(43)
  @MaxLength(128)
  codeVerifier: string

  // LINE checks it against the authorize request and the registered callback URLs.
  @IsUrl({ require_tld: false, protocols: ['http', 'https'] })
  @MaxLength(2048)
  redirectUri: string

  @IsString()
  @IsNotEmpty()
  @MaxLength(128)
  nonce: string
}
