// user.controller.ts
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common'
import { DataSource } from 'typeorm'
import { EnumPermissionFeatureName } from '../../db/entities/permissions'
import { UserRole } from '../../db/entities/user.entity'
import { AuthUser, AuthUserPermission, ReqUser } from '../auth/auth.decorator'
import { IAppJwtPayload } from '../auth/auth.interface'
import { ChangePasswordDto } from './dto/change-password.dto'
import { EditRoleUserDto } from './dto/edit-role-user'
import { EditUserPermissionsDto } from './dto/edit-user-permissions.dto'
import { GetUserOptionsParamsDto } from './dto/get-user-options.dto'
import { ResetPasswordDto } from './dto/reset-password.dto'
import { UpdateNicknameDto } from './dto/update-nickname.dto'
import { PasswordResetService } from './password-reset.service'
import { UserService } from './user.service'

@Controller('users')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly passwordResetService: PasswordResetService,
    private readonly dataSource: DataSource
  ) {}

  @AuthUser()
  @Get('me')
  getMe(@ReqUser() user: IAppJwtPayload) {
    return this.userService.getMe(user['user-id'])
  }

  // Usernames are emails for Google-created users, so this is not public.
  @AuthUser()
  @Get('options')
  getUserOptions(@Query() params: GetUserOptionsParamsDto) {
    return this.userService.getUserOptions(params)
  }

  @AuthUser(UserRole.ADMIN)
  @Get()
  getUsers() {
    return this.userService.getUsers()
  }

  // Declared before the ':userId' routes. The go/no-go number for turning password login off.
  @AuthUser(UserRole.ADMIN)
  @Get('unlinked-count')
  getUnlinkedCount() {
    return this.userService.countUnlinked()
  }

  @AuthUser()
  @Put('me/nickname')
  updateNickname(@ReqUser() user: IAppJwtPayload, @Body() dto: UpdateNicknameDto) {
    return this.userService.updateNickname(user['user-id'], dto.nickname)
  }

  @AuthUser()
  @Put('me/password')
  changePassword(@ReqUser() user: IAppJwtPayload, @Body() dto: ChangePasswordDto) {
    return this.userService.changePassword(user['user-id'], dto)
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.USER_PERMISSIONS,
    action: { canUpdate: true },
  })
  @Put(':userId/permissions')
  editUserPermissions(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: EditUserPermissionsDto
  ) {
    return this.dataSource.transaction(async etm => {
      return this.userService.editUserPermissions(userId, dto, etm)
    })
  }

  @AuthUser(UserRole.SUPER_ADMIN)
  @Put(':userId')
  editUser(@Param('userId', ParseUUIDPipe) userId: string, @Body() dto: EditRoleUserDto) {
    return this.userService.editRoleUser(userId, dto)
  }

  @AuthUser(UserRole.SUPER_ADMIN)
  @Post(':userId/password-reset-link')
  createPasswordResetLink(
    @ReqUser() user: IAppJwtPayload,
    @Param('userId', ParseUUIDPipe) userId: string
  ) {
    return this.passwordResetService.createLink(user['user-id'], userId)
  }

  // Public on purpose: the single-use token in the body is the only credential.
  @Post('reset-password')
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.passwordResetService.resetPassword(dto.token, dto.newPassword)
  }

  @AuthUser(UserRole.ADMIN)
  @Get(':userId/permissions')
  getUserPermissions(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.userService.getUserPermissions(userId)
  }

  @AuthUser(UserRole.ADMIN)
  @Get(':userId')
  getUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.userService.getUser(userId)
  }

  @AuthUser(UserRole.SUPER_ADMIN)
  @Delete(':userId')
  deleteUser(@ReqUser() user: IAppJwtPayload, @Param('userId', ParseUUIDPipe) userId: string) {
    return this.userService.deleteUser(user['user-id'], userId)
  }
}
