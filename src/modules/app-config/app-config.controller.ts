import { Body, Controller, Get, Patch } from '@nestjs/common'
import { UserRole } from '../../db/entities/user.entity'
import { AuthUser, ReqUser } from '../auth/auth.decorator'
import { IAppJwtPayload } from '../auth/auth.interface'
import { AppConfigService } from './app-config.service'

@Controller('app-configs')
@AuthUser(UserRole.SUPER_ADMIN)
export class AppConfigController {
  constructor(private readonly service: AppConfigService) {}

  @Get()
  get() {
    return this.service.get()
  }

  // JSON Schema of the config object, so the UI can render the form dynamically.
  @Get('schema')
  schema() {
    return this.service.getJsonSchema()
  }

  @Patch()
  update(@ReqUser() user: IAppJwtPayload, @Body() body: unknown) {
    return this.service.update(body, user['user-id'])
  }
}
