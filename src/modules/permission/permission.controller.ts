import { Controller, Get } from '@nestjs/common'
import { AuthUser } from '../auth/auth.decorator'
import { PermissionService } from './permission.service'

@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @AuthUser()
  @Get('options')
  getPermissionOptions() {
    return this.permissionService.getPermissionOptions()
  }
}
