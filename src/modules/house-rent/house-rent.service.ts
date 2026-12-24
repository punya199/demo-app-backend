import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { chain, groupBy, keyBy, round } from 'lodash'
import { EntityManager, In, Not, Repository } from 'typeorm'
import { AttachmentEntity } from '../../db/entities/attachment.entity'
import { HouseRentEntity } from '../../db/entities/house-rent'
import { HouseRentDetailEntity } from '../../db/entities/house-rent-detail.entity'
import { HouseRentMemberEntity } from '../../db/entities/house-rent-member.entity'
import { UserEntity, UserRole } from '../../db/entities/user.entity'
import { IAppJwtPayload } from '../auth/auth.interface'
import { CreateHouseRentBodyDto } from './dto/create-house-rent.dto'
import { EditHouseRentBodyDto } from './dto/edit-house-rent.dto'

const PREV_RENT_OPTIONS_LIMIT = 10

@Injectable()
export class HouseRentService {
  constructor(
    @InjectRepository(HouseRentEntity)
    private readonly houseRentRepository: Repository<HouseRentEntity>,
    @InjectRepository(AttachmentEntity)
    private readonly attachmentRepository: Repository<AttachmentEntity>,
    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,
    @InjectRepository(HouseRentMemberEntity)
    private readonly houseRentMemberRepository: Repository<HouseRentMemberEntity>
  ) {}

  async createHouseRent(params: CreateHouseRentBodyDto, etm: EntityManager) {
    const existingHouseRent = await etm.findOne(HouseRentEntity, {
      where: {
        name: params.name,
      },
    })

    if (existingHouseRent) {
      throw new BadRequestException('House rent same name already exists')
    }

    const houseRent = await etm.save(HouseRentEntity, {
      name: params.name,
      baseHouseRent: params.baseHouseRent,
      paymentFee: params.paymentFee,
      internet: params.internet,
      airCondition: params.airCondition,
    })

    if (params.rents?.length) {
      const details = await etm.save(
        HouseRentDetailEntity,
        params.rents.map(rent => ({
          month: rent.month,
          houseRentPrice: rent.houseRentPrice,
          waterPrice: rent.waterPrice,
          electricity: rent.electricity,
          houseRentId: houseRent.id,
        }))
      )
      await this.updateDetailAttachments(params.rents, details, etm)
    } else {
      await etm.softDelete(HouseRentDetailEntity, { houseRentId: houseRent.id })
    }

    if (params.members?.length) {
      await etm.save(
        HouseRentMemberEntity,
        params.members.map(member => ({
          userId: member.userId,
          houseRentId: houseRent.id,
          airConditionUnit: member.airConditionUnit,
          electricityUnit: member.electricityUnit,
          payInternetMonthIds: member.payInternetMonthIds,
          payElectricityMonthIds: member.payElectricityMonthIds,
        }))
      )
    } else {
      await etm.softDelete(HouseRentMemberEntity, { houseRentId: houseRent.id })
    }

    await this.updateAttachments(params, etm, houseRent.id)

    return { houseRent }
  }

  async updateHouseRent(houseRentId: string, params: EditHouseRentBodyDto, etm: EntityManager) {
    const houseRent = await etm.update(HouseRentEntity, houseRentId, {
      name: params.name,
      prevRentDetailId: params.prevRentDetailId ?? null,
    })
    if (params.rents?.length) {
      await this.softDeleteDetailAttachments(etm, houseRentId, params.rents)
      await this.softDeleteMissing(etm, HouseRentDetailEntity, houseRentId, params.rents)
      await this.assertPrevRentDetail(etm, houseRentId, params.prevRentDetailId)
      const details = await etm.save(
        HouseRentDetailEntity,
        params.rents.map(rent => ({
          id: rent.id,
          month: rent.month,
          houseRentPrice: rent.houseRentPrice,
          waterPrice: rent.waterPrice,
          electricity: rent.electricity,
          houseRentId: houseRentId,
        }))
      )
      await this.updateDetailAttachments(params.rents, details, etm)
    } else {
      await this.softDeleteDetailAttachments(etm, houseRentId, [])
      await etm.softDelete(HouseRentDetailEntity, { houseRentId })
    }

    if (params.members?.length) {
      await this.softDeleteMissing(etm, HouseRentMemberEntity, houseRentId, params.members)
      await etm.save(
        HouseRentMemberEntity,
        params.members.map(member => ({
          id: member.id,
          userId: member.userId,
          houseRentId: houseRentId,
          airConditionUnit: member.airConditionUnit,
          electricityUnit: member.electricityUnit,
          payInternetMonthIds: member.payInternetMonthIds,
          payElectricityMonthIds: member.payElectricityMonthIds,
        }))
      )
    } else {
      await etm.softDelete(HouseRentMemberEntity, { houseRentId })
    }

    await this.updateAttachments(params, etm, houseRentId)

    return { houseRent }
  }

  // Super admins see every house rent (undefined = no restriction); everyone else only the ones
  // they are a member of.
  private async getAccessibleHouseRentIds(user: IAppJwtPayload) {
    if (user.role === UserRole.SUPER_ADMIN) return undefined
    const members = await this.houseRentMemberRepository.find({
      select: { houseRentId: true },
      where: { userId: user.sub },
    })
    return members.map(member => member.houseRentId)
  }

  async getHouseRent(houseRentId: string, user: IAppJwtPayload) {
    const accessibleIds = await this.getAccessibleHouseRentIds(user)
    if (accessibleIds && !accessibleIds.includes(houseRentId)) {
      throw new NotFoundException('House rent not found')
    }
    const houseRent = await this.houseRentRepository.findOne({
      where: { id: houseRentId },
      relations: ['rents', 'members'],
    })
    const detailIds = houseRent?.rents?.map(rent => rent.id) ?? []
    const attachments = await this.attachmentRepository.find({
      where: [
        { attachableId: houseRentId, attachableType: 'house_rent' },
        ...(detailIds.length
          ? [{ attachableId: In(detailIds), attachableType: 'house_rent_detail' }]
          : []),
      ],
      order: {
        createdAt: 'ASC',
      },
    })
    const detailAttachments = groupBy(
      attachments.filter(a => a.attachableType === 'house_rent_detail'),
      'attachableId'
    )
    return {
      houseRent: {
        ...houseRent,
        rents: houseRent?.rents?.map(rent => ({
          ...rent,
          attachments: detailAttachments[rent.id] ?? [],
        })),
        attachments: attachments.filter(a => a.attachableType === 'house_rent'),
      },
    }
  }

  // The latest PREV_RENT_OPTIONS_LIMIT months of the OTHER house rents that prevRentDetailId may
  // point at, newest first, with their files. The inner join skips soft-deleted house rents.
  async getPrevRentOptions(houseRentId: string) {
    const details = await this.houseRentRepository.manager
      .createQueryBuilder(HouseRentDetailEntity, 'detail')
      .innerJoin('detail.houseRent', 'house')
      .select(['detail.id', 'detail.month', 'house.id', 'house.name'])
      .where('detail.houseRentId != :houseRentId', { houseRentId })
      .orderBy('detail.month', 'DESC')
      .take(PREV_RENT_OPTIONS_LIMIT)
      .getMany()
    const attachments = details.length
      ? await this.attachmentRepository.find({
          where: { attachableType: 'house_rent_detail', attachableId: In(details.map(d => d.id)) },
          order: { createdAt: 'ASC' },
        })
      : []
    const byDetail = groupBy(attachments, 'attachableId')
    return {
      options: details.map(({ id, month, houseRent }) => {
        const [year, mm] = String(month).split('-') // 'date' column comes back as YYYY-MM-DD
        return {
          value: id,
          label: `${houseRent.name} ${mm}/${year}`,
          attachments: byDetail[id] ?? [],
        }
      }),
    }
  }

  async getHouseRents(
    user: IAppJwtPayload,
    { page = 1, limit }: { page?: number; limit?: number } = {}
  ) {
    const accessibleIds = await this.getAccessibleHouseRentIds(user)
    const houseRents = await this.houseRentRepository.find({
      ...(accessibleIds ? { where: { id: In(accessibleIds) } } : {}),
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        members: {
          id: true,
          userId: true,
        },
        rents: {
          id: true,
          month: true,
          houseRentPrice: true,
          waterPrice: true,
          electricity: true,
        },
        airCondition: true,
        internet: true,
        paymentFee: true,
      },
      relations: {
        rents: true,
        members: true,
      },
      // `id` tiebreak keeps page boundaries stable when createdAt collides.
      order: {
        createdAt: 'DESC',
        id: 'DESC',
      },
      // Fetch one extra row to learn whether another page exists.
      ...(limit ? { skip: (page - 1) * limit, take: limit + 1 } : {}),
    })

    if (!limit) return { houseRents }
    return { houseRents: houseRents.slice(0, limit), hasMore: houseRents.length > limit }
  }

  async getHouseRentUsers() {
    const users = await this.userRepository
      .createQueryBuilder('user')
      .select('user.id')
      .addSelect('user.username')
      .addSelect('user.nickname')
      .innerJoin('user.houseRentMembers', 'houseRentMembers')
      .getMany()

    return { users }
  }

  async getHouseRentUser(userId: string) {
    const user = await this.userRepository
      .createQueryBuilder('user')
      .select('user.id')
      .addSelect('user.username')
      .addSelect('user.nickname')
      .innerJoin('user.houseRentMembers', 'houseRentMembers')
      .where('user.id = :userId', { userId })
      .getOne()
    const houseRentMembers = await this.houseRentMemberRepository
      .createQueryBuilder('houseRentMember')
      .innerJoin('houseRentMember.houseRent', 'houseRent')
      .where('houseRentMember.userId = :userId', { userId })
      .getMany()

    const houseRents = await this.houseRentRepository
      .createQueryBuilder('houseRent')
      .innerJoinAndSelect('houseRent.rents', 'rents')
      .innerJoinAndSelect('houseRent.members', 'members')
      .where('houseRent.id IN (:...houseRentIds)', {
        houseRentIds: houseRentMembers.map(houseRentMember => houseRentMember.houseRentId),
      })
      .getMany()

    const houseRentsMap = keyBy(houseRents, 'id')

    const data = houseRentMembers.reduce((acc: unknown[], houseRentMember) => {
      const houseRent = houseRentsMap[houseRentMember.houseRentId]
      const totalMembers = houseRent?.members?.length ?? 0
      houseRent?.rents?.forEach(rent => {
        const electricityRate = round(rent.electricity.totalPrice / rent.electricity.unit, 2)
        // const isPayNet = houseRentMember.payInternetMonthIds?.includes(rent.id ?? '')
        // const isPayElectricity = houseRentMember.payElectricityMonthIds?.includes(rent.id ?? '')
        acc.push({
          group: houseRent.name,
          title: rent.month,
          airConditionPrice: round(
            houseRentMember.airConditionUnit * houseRent.airCondition.pricePerUnit,
            2
          ),
          // internetPrice: isPayNet ? houseRent.internet.pricePerMonth : 0,
          waterPrice: round(rent.waterPrice / totalMembers, 2),
          // electricityPrice: isPayElectricity ? rent.electricity.totalPrice : 0,
          electricityRate,
          individualElectricityPrice: round(
            (houseRentMember.electricityUnit.diff * electricityRate) / houseRent?.rents?.length,
            2
          ),
          electricityUnit: {
            diff: round(houseRentMember.electricityUnit.diff / houseRent?.rents?.length, 0),
            prev: houseRentMember.electricityUnit.prev,
            current: houseRentMember.electricityUnit.current,
          },
        })
      })
      return acc
    }, [])
    return { data, user }
  }

  async getHouseRentOverview() {
    const houseRents = await this.houseRentRepository
      .createQueryBuilder('houseRent')
      .innerJoinAndSelect('houseRent.rents', 'rents')
      .innerJoinAndSelect('houseRent.members', 'members')
      .innerJoinAndSelect('members.user', 'user')
      .getMany()

    const data = houseRents.reduce((acc: unknown[], houseRent) => {
      const totalMembers = houseRent?.members?.length ?? 0
      const totalRents = houseRent?.rents?.length ?? 0
      houseRent?.rents?.forEach(rent => {
        const electricityRate = round(rent.electricity.totalPrice / rent.electricity.unit, 2)
        // const isPayNet = houseRentMember.payInternetMonthIds?.includes(rent.id ?? '')
        // const isPayElectricity = houseRentMember.payElectricityMonthIds?.includes(rent.id ?? '')
        let shareElectricityUnit = chain(houseRent?.members ?? [])
          .map(member => member.electricityUnit.diff)
          .sum()
          .divide(totalRents)
          .subtract(rent.electricity.unit)
          .round(2)
          .value()
        shareElectricityUnit = Math.abs(shareElectricityUnit)

        let shareElectricityPrice = chain(shareElectricityUnit)
          .multiply(electricityRate)
          .round(2)
          .value()
        shareElectricityPrice = Math.abs(shareElectricityPrice)

        const members = houseRent?.members?.reduce((acc: Record<string, any>, member) => {
          const waterPrice = round(rent.waterPrice / totalMembers, 2)
          const individualElectricityPrice = round(
            (member.electricityUnit.diff * electricityRate) / houseRent?.rents?.length,
            2
          )
          const airConditionPrice = round(
            member.airConditionUnit * houseRent.airCondition.pricePerUnit,
            2
          )
          const baseHouseRent = round(houseRent.baseHouseRent / totalMembers, 2)
          const internetPrice = round(houseRent.internet.pricePerMonth / totalMembers, 2)
          const individualShareElectricityPrice = round(shareElectricityPrice / totalMembers, 2)
          const totalPrice = chain([
            waterPrice,
            individualElectricityPrice,
            airConditionPrice,
            baseHouseRent,
            internetPrice,
            individualShareElectricityPrice,
            houseRent.paymentFee / totalMembers,
          ])
            .sum()
            .round(2)
            .value()

          acc[member.user.username] = {
            username: member.user.username,
            nickname: member.user.nickname?.trim() || member.user.username,
            airConditionPrice,
            waterPrice,
            electricityRate,
            individualElectricityPrice,
            electricityUnit: {
              diff: round(member.electricityUnit.diff / houseRent?.rents?.length, 0),
              prev: member.electricityUnit.prev,
              current: member.electricityUnit.current,
            },

            totalPrice,
            baseHouseRent,
          }
          return acc
        }, {})
        acc.push({
          group: houseRent.name,
          title: rent.month,
          electricity: {
            totalPrice: rent.electricity.totalPrice,
            unit: rent.electricity.unit,
            pricePerUnit: electricityRate,
            shareUnit: shareElectricityUnit,
            sharePrice: shareElectricityPrice,
          },
          members,
        })
      })
      return acc
    }, [])
    return { data }
  }

  // The referenced month must be a live month of another house rent.
  private async assertPrevRentDetail(
    etm: EntityManager,
    houseRentId: string,
    prevRentDetailId?: string | null
  ) {
    if (!prevRentDetailId) return
    const found = await etm.findOne(HouseRentDetailEntity, {
      select: { id: true, houseRent: { id: true } },
      relations: { houseRent: true },
      where: { id: prevRentDetailId, houseRentId: Not(houseRentId) },
    })
    if (!found?.houseRent) throw new BadRequestException('Invalid previous rent month')
  }

  // Soft-delete existing rows of this house rent whose id isn't in the submitted list.
  private async softDeleteMissing(
    etm: EntityManager,
    entity: typeof HouseRentDetailEntity | typeof HouseRentMemberEntity,
    houseRentId: string,
    rows: { id?: string }[]
  ) {
    const keepIds = rows.map(row => row.id).filter((id): id is string => !!id)
    await etm.softDelete(
      entity,
      keepIds.length ? { houseRentId, id: Not(In(keepIds)) } : { houseRentId }
    )
  }

  private async updateAttachments(
    params: CreateHouseRentBodyDto,
    etm: EntityManager,
    houseRentId: string
  ) {
    await this.linkAttachments(etm, 'house_rent', houseRentId, params.attachmentIds)
  }

  // Saved details keep the order of the submitted rents, so index i matches rents[i].
  private async updateDetailAttachments(
    rents: { attachmentIds?: string[] }[],
    details: { id: string }[],
    etm: EntityManager
  ) {
    for (const [i, detail] of details.entries()) {
      await this.linkAttachments(etm, 'house_rent_detail', detail.id, rents[i].attachmentIds)
    }
  }

  // Soft-delete attachments of this house rent's details that are about to be removed.
  private async softDeleteDetailAttachments(
    etm: EntityManager,
    houseRentId: string,
    rows: { id?: string }[]
  ) {
    const keepIds = rows.map(row => row.id).filter((id): id is string => !!id)
    const removed = await etm.find(HouseRentDetailEntity, {
      select: { id: true },
      where: keepIds.length ? { houseRentId, id: Not(In(keepIds)) } : { houseRentId },
    })
    if (removed.length) {
      await etm.softDelete(AttachmentEntity, {
        attachableType: 'house_rent_detail',
        attachableId: In(removed.map(row => row.id)),
      })
    }
  }

  private async linkAttachments(
    etm: EntityManager,
    attachableType: string,
    attachableId: string,
    attachmentIds: string[] = []
  ) {
    if (attachmentIds.length) {
      const taken = await etm.find(AttachmentEntity, { where: { id: In(attachmentIds) } })
      if (
        taken.some(
          a =>
            a.attachableId &&
            (a.attachableId !== attachableId || a.attachableType !== attachableType)
        )
      ) {
        throw new BadRequestException('Attachment already belongs to another record')
      }
      await etm.update(
        AttachmentEntity,
        { id: In(attachmentIds) },
        { attachableId, attachableType }
      )
    }
    await etm.softDelete(AttachmentEntity, {
      attachableId,
      attachableType,
      ...(attachmentIds.length ? { id: Not(In(attachmentIds)) } : {}),
    })
  }

  async deleteHouseRent(houseRentId: string) {
    await this.houseRentRepository.softDelete(houseRentId)
  }
}
