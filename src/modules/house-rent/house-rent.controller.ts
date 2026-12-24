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
import { AuthUserPermission, ReqUser } from '../auth/auth.decorator'
import { IAppJwtPayload } from '../auth/auth.interface'
import { CreateHouseRentBodyDto } from './dto/create-house-rent.dto'
import { EditHouseRentBodyDto } from './dto/edit-house-rent.dto'
import { GetHouseRentsQueryDto } from './dto/get-house-rents-query.dto'
import { HouseRentService } from './house-rent.service'

@Controller('house-rents')
export class HouseRentController {
  constructor(
    private readonly houseRentService: HouseRentService,
    private readonly dataSource: DataSource
  ) {}

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canCreate: true },
  })
  @Post()
  async createHouseRent(@Body() body: CreateHouseRentBodyDto) {
    return this.dataSource.transaction(async etm => {
      return this.houseRentService.createHouseRent(body, etm)
    })
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canUpdate: true },
  })
  @Put(':houseRentId')
  async updateHouseRent(
    @Param('houseRentId', ParseUUIDPipe) houseRentId: string,
    @Body() body: EditHouseRentBodyDto
  ) {
    return this.dataSource.transaction(async etm => {
      return this.houseRentService.updateHouseRent(houseRentId, body, etm)
    })
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get('overview')
  async getHouseRentOverview() {
    return this.houseRentService.getHouseRentOverview()
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get('users/:userId')
  async getHouseRentUser(@Param('userId', ParseUUIDPipe) userId: string) {
    return this.houseRentService.getHouseRentUser(userId)
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get('users')
  async getHouseRentUsers() {
    return this.houseRentService.getHouseRentUsers()
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get(':houseRentId/prev-rent-options')
  async getPrevRentOptions(@Param('houseRentId', ParseUUIDPipe) houseRentId: string) {
    return this.houseRentService.getPrevRentOptions(houseRentId)
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get(':houseRentId')
  async getHouseRent(
    @Param('houseRentId', ParseUUIDPipe) houseRentId: string,
    @ReqUser() user: IAppJwtPayload
  ) {
    return this.houseRentService.getHouseRent(houseRentId, user)
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canRead: true },
  })
  @Get()
  async getHouseRents(@Query() query: GetHouseRentsQueryDto, @ReqUser() user: IAppJwtPayload) {
    return this.houseRentService.getHouseRents(user, query)
  }

  @AuthUserPermission({
    featureName: EnumPermissionFeatureName.HOUSE_RENT,
    action: { canDelete: true },
  })
  @Delete(':houseRentId')
  async deleteHouseRent(@Param('houseRentId', ParseUUIDPipe) houseRentId: string) {
    return this.houseRentService.deleteHouseRent(houseRentId)
  }
}
