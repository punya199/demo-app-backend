import { Body, Controller, Delete, Get, Post, Req, Res, UseGuards } from '@nestjs/common'
import { Request, Response } from 'express'
import { TdRateLimitGuard } from '../../td/td-rate-limit.guard'
import { EnumCookieKeys } from '../../authentication/authentication.constant'
import { AuthenticationService } from '../../authentication/authentication.service'
import { AuthUser, ReqUser } from '../auth.decorator'
import { IAppJwtPayload } from '../auth.interface'
import { GoogleIdTokenDto } from './dto/google-id-token.dto'
import { GoogleLinkDto } from './dto/google-link.dto'
import { GoogleUnlinkDto } from './dto/google-unlink.dto'
import { GoogleAuthService } from './google-auth.service'

// Per user, not per ip: these routes sit behind the JWT guard. 10 requests a minute is plenty.
// Guards run bottom-up, so `@UseGuards(linkRateLimit)` goes ABOVE `@AuthUser()` (JWT first, then
// the limit, which needs request.user).
const linkRateLimit = new TdRateLimitGuard(Date.now, 10)

@Controller('auth/google')
export class GoogleAuthController {
  constructor(
    private readonly googleAuthService: GoogleAuthService,
    private readonly authenticationService: AuthenticationService
  ) {}

  // Same response and cookies as POST /auth/login.
  @Post('login')
  async login(@Body() body: GoogleIdTokenDto, @Req() req: Request, @Res() res: Response) {
    const result = await this.googleAuthService.login(body.idToken, req.ip ?? 'unknown')
    this.authenticationService.setCookie(res, EnumCookieKeys.ACCESS_TOKEN, result.accessToken)
    this.authenticationService.setCookie(res, EnumCookieKeys.REFRESH_TOKEN, result.refreshToken)
    res.send({ user: result.user, refreshToken: result.refreshToken })
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Get('link')
  status(@ReqUser() user: IAppJwtPayload) {
    return this.googleAuthService.status(user['user-id'])
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Post('link')
  link(@ReqUser() user: IAppJwtPayload, @Body() body: GoogleLinkDto) {
    return this.googleAuthService.link(user['user-id'], body)
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Delete('link')
  async unlink(@ReqUser() user: IAppJwtPayload, @Body() body: GoogleUnlinkDto) {
    await this.googleAuthService.unlink(user['user-id'], body.password)
    return { status: 'success' }
  }
}
