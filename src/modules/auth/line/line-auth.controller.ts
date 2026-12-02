import { Body, Controller, Delete, Get, Post, Req, Res, UseGuards } from '@nestjs/common'
import { Request, Response } from 'express'
import { TdRateLimitGuard } from '../../td/td-rate-limit.guard'
import { EnumCookieKeys } from '../../authentication/authentication.constant'
import { AuthenticationService } from '../../authentication/authentication.service'
import { AuthUser, ReqUser } from '../auth.decorator'
import { IAppJwtPayload } from '../auth.interface'
import { LineCodeDto } from './dto/line-code.dto'
import { LineIdTokenDto } from './dto/line-id-token.dto'
import { LineLiffLinkDto } from './dto/line-liff-link.dto'
import { LineLinkDto } from './dto/line-link.dto'
import { LinePasswordDto } from './dto/line-password.dto'
import { LineAuthService } from './line-auth.service'

// Per user, not per ip: these routes sit behind the JWT guard. Guards run bottom-up, so
// `@UseGuards(linkRateLimit)` goes ABOVE `@AuthUser()` (JWT first, then the limit).
const linkRateLimit = new TdRateLimitGuard(Date.now, 10)

@Controller('auth/line')
export class LineAuthController {
  constructor(
    private readonly lineAuthService: LineAuthService,
    private readonly authenticationService: AuthenticationService
  ) {}

  // Same response and cookies as POST /auth/login.
  @Post('login')
  async login(@Body() body: LineCodeDto, @Req() req: Request, @Res() res: Response) {
    const result = await this.lineAuthService.login(body, req.ip ?? 'unknown')
    this.authenticationService.setCookie(res, EnumCookieKeys.ACCESS_TOKEN, result.accessToken)
    this.authenticationService.setCookie(res, EnumCookieKeys.REFRESH_TOKEN, result.refreshToken)
    res.send({ user: result.user, refreshToken: result.refreshToken })
  }

  // LIFF: same response and cookies, but the body is an ID token from `liff.getIDToken()`.
  @Post('liff/login')
  async liffLogin(@Body() body: LineIdTokenDto, @Req() req: Request, @Res() res: Response) {
    const result = await this.lineAuthService.loginWithIdToken(body.idToken, req.ip ?? 'unknown')
    this.authenticationService.setCookie(res, EnumCookieKeys.ACCESS_TOKEN, result.accessToken)
    this.authenticationService.setCookie(res, EnumCookieKeys.REFRESH_TOKEN, result.refreshToken)
    res.send({ user: result.user, refreshToken: result.refreshToken })
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Post('liff/link')
  liffLink(@ReqUser() user: IAppJwtPayload, @Body() body: LineLiffLinkDto) {
    return this.lineAuthService.linkWithIdToken(user['user-id'], body)
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Get('link')
  status(@ReqUser() user: IAppJwtPayload) {
    return this.lineAuthService.status(user['user-id'])
  }

  // The password cannot travel through LINE's redirect, so it is checked here and swapped for a
  // short-lived one-time state that the callback must present.
  @UseGuards(linkRateLimit)
  @AuthUser()
  @Post('link/start')
  startLink(@ReqUser() user: IAppJwtPayload, @Body() body: LinePasswordDto) {
    return this.lineAuthService.startLink(user['user-id'], body.password)
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Post('link')
  link(@ReqUser() user: IAppJwtPayload, @Body() body: LineLinkDto) {
    return this.lineAuthService.link(user['user-id'], body)
  }

  @UseGuards(linkRateLimit)
  @AuthUser()
  @Delete('link')
  async unlink(@ReqUser() user: IAppJwtPayload, @Body() body: LinePasswordDto) {
    await this.lineAuthService.unlink(user['user-id'], body.password)
    return { status: 'success' }
  }
}
