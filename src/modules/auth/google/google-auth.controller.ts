import { Body, Controller, Delete, Get, Post, UseGuards } from '@nestjs/common'
import { TdRateLimitGuard } from '../../td/td-rate-limit.guard'
import { AuthUser, ReqUser } from '../auth.decorator'
import { IAppJwtPayload } from '../auth.interface'
import { GoogleLinkDto } from './dto/google-link.dto'
import { GoogleUnlinkDto } from './dto/google-unlink.dto'
import { GoogleAuthService } from './google-auth.service'

// Per user, not per ip: these routes sit behind the JWT guard. 10 requests a minute is plenty.
const linkRateLimit = new TdRateLimitGuard(Date.now, 10)

@Controller('auth/google')
export class GoogleAuthController {
  constructor(private readonly googleAuthService: GoogleAuthService) {}

  @AuthUser()
  @UseGuards(linkRateLimit)
  @Get('link')
  status(@ReqUser() user: IAppJwtPayload) {
    return this.googleAuthService.status(user['user-id'])
  }

  @AuthUser()
  @UseGuards(linkRateLimit)
  @Post('link')
  link(@ReqUser() user: IAppJwtPayload, @Body() body: GoogleLinkDto) {
    return this.googleAuthService.link(user['user-id'], body)
  }

  @AuthUser()
  @UseGuards(linkRateLimit)
  @Delete('link')
  async unlink(@ReqUser() user: IAppJwtPayload, @Body() body: GoogleUnlinkDto) {
    await this.googleAuthService.unlink(user['user-id'], body.password)
    return { status: 'success' }
  }
}
