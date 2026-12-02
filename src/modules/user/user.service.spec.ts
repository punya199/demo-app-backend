import { HttpException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { EnumUserStatus, UserEntity, UserRole } from '../../db/entities/user.entity'
import { PermissionsEntity } from '../../db/entities/permissions'
import { EnumIdentityProvider, UserIdentityEntity } from '../../db/entities/user-identity.entity'
import * as passwordHelper from '../../utils/password-helper'
import { UserController } from './user.controller'
import { UserService } from './user.service'

describe('UserService', () => {
  let service: UserService
  let userRepo: {
    findOne: jest.Mock
    create: jest.Mock
    save: jest.Mock
    update: jest.Mock
    softDelete: jest.Mock
    createQueryBuilder: jest.Mock
    find: jest.Mock
  }
  let identityRepo: { find: jest.Mock }
  let permissionsRepo: { createQueryBuilder: jest.Mock }

  beforeEach(async () => {
    userRepo = {
      findOne: jest.fn(),
      create: jest.fn((entity: object) => entity),
      save: jest.fn((entity: object) => entity),
      update: jest.fn(),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(),
      find: jest.fn(),
    }
    identityRepo = { find: jest.fn() }
    permissionsRepo = { createQueryBuilder: jest.fn() }

    const module = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: getRepositoryToken(UserEntity), useValue: userRepo },
        { provide: getRepositoryToken(PermissionsEntity), useValue: permissionsRepo },
        { provide: getRepositoryToken(UserIdentityEntity), useValue: identityRepo },
      ],
    }).compile()

    service = module.get(UserService)
  })

  afterEach(() => {
    jest.restoreAllMocks()
  })

  describe('registerUser', () => {
    it('rejects a username that already exists', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'existing' })

      await expect(
        service.registerUser({ username: 'taken', password: 'password123' })
      ).rejects.toThrow(HttpException)
      expect(userRepo.save).not.toHaveBeenCalled()
    })

    it('hashes the password before saving a new user', async () => {
      userRepo.findOne.mockResolvedValue(null)
      jest.spyOn(passwordHelper, 'hashPassword').mockResolvedValue('hashed-value')

      await service.registerUser({ username: 'newbie', password: 'plain-text' })

      expect(userRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ password: 'hashed-value', role: UserRole.USER })
      )
    })
  })

  describe('changePassword', () => {
    it('throws when the user does not exist', async () => {
      userRepo.findOne.mockResolvedValue(null)

      await expect(
        service.changePassword('missing-user', {
          currentPassword: 'old',
          newPassword: 'new',
        })
      ).rejects.toThrow(HttpException)
    })

    it('rejects when the current password does not match', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'u1', password: 'stored-hash' })
      jest.spyOn(passwordHelper, 'comparePassword').mockResolvedValue(false)

      await expect(
        service.changePassword('u1', { currentPassword: 'wrong', newPassword: 'new' })
      ).rejects.toThrow(HttpException)
      expect(userRepo.update).not.toHaveBeenCalled()
    })

    it('hashes and saves the new password when the current one matches', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'u1', password: 'stored-hash' })
      jest.spyOn(passwordHelper, 'comparePassword').mockResolvedValue(true)
      jest.spyOn(passwordHelper, 'hashPassword').mockResolvedValue('new-hashed-value')

      const result = await service.changePassword('u1', {
        currentPassword: 'correct',
        newPassword: 'brand-new',
      })

      expect(userRepo.update).toHaveBeenCalledWith({ id: 'u1' }, { password: 'new-hashed-value' })
      expect(result).toEqual({ success: true })
    })
  })

  describe('deleteUser', () => {
    it('blocks deleting your own account', async () => {
      await expect(service.deleteUser('u1', 'u1')).rejects.toThrow(HttpException)
      expect(userRepo.softDelete).not.toHaveBeenCalled()
    })

    it('throws when the target user does not exist', async () => {
      userRepo.findOne.mockResolvedValue(null)

      await expect(service.deleteUser('admin', 'missing-user')).rejects.toThrow(HttpException)
    })

    it('soft-deletes another user', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'target' })

      const result = await service.deleteUser('admin', 'target')

      expect(userRepo.softDelete).toHaveBeenCalledWith('target')
      expect(result).toEqual({ success: true })
    })
  })

  describe('editRoleUser', () => {
    it('updates the role and status when the user exists', async () => {
      userRepo.findOne.mockResolvedValue({ id: 'u1', username: 'tester', role: UserRole.USER })

      const result = await service.editRoleUser('u1', {
        role: UserRole.ADMIN,
        status: EnumUserStatus.ACTIVE,
      })

      expect(userRepo.update).toHaveBeenCalledWith(
        { id: 'u1' },
        { role: UserRole.ADMIN, status: EnumUserStatus.ACTIVE }
      )
      expect(result.user).toBeDefined()
    })
  })

  describe('nickname', () => {
    it('updateNickname saves the nickname for that user and returns it', async () => {
      userRepo.update.mockResolvedValue({ affected: 1 })
      await expect(service.updateNickname('u-1', 'Mint')).resolves.toEqual({ nickname: 'Mint' })
      expect(userRepo.update).toHaveBeenCalledWith({ id: 'u-1' }, { nickname: 'Mint' })
    })

    it('registerUser starts the nickname as the username', async () => {
      userRepo.findOne.mockResolvedValue(null)
      jest.spyOn(passwordHelper, 'hashPassword').mockResolvedValue('hashed-value')
      await service.registerUser({ username: 'newbie', password: 'plain-text' })
      expect(userRepo.save).toHaveBeenCalledWith(expect.objectContaining({ nickname: 'newbie' }))
    })

    it('getUserOptions labels each option with the nickname, falling back to the username', async () => {
      userRepo.find.mockResolvedValue([
        { id: 'u-1', username: 'alice', nickname: 'Al' },
        { id: 'u-2', username: 'bob', nickname: null },
      ])
      const { options } = await service.getUserOptions({})
      expect(options).toEqual([
        { label: 'Al', value: 'u-1' },
        { label: 'bob', value: 'u-2' },
      ])
    })

    it('getMe returns the nickname next to the username', async () => {
      const qb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest
          .fn()
          .mockResolvedValue({ id: 'u-1', username: 'alice', nickname: 'Al', role: UserRole.USER }),
        getMany: jest.fn().mockResolvedValue([]),
      }
      userRepo.createQueryBuilder.mockReturnValue(qb)
      permissionsRepo.createQueryBuilder.mockReturnValue(qb)

      const { user } = await service.getMe('u-1')

      expect(qb.addSelect).toHaveBeenCalledWith('u.nickname')
      expect(user).toMatchObject({ username: 'alice', nickname: 'Al' })
    })
  })

  describe('getUsers', () => {
    it('marks each user with the linked Google email, or unlinked', async () => {
      userRepo.find.mockResolvedValue([
        { id: 'u-1', username: 'linked' },
        { id: 'u-2', username: 'plain' },
      ])
      identityRepo.find.mockResolvedValue([{ userId: 'u-1', email: 'a@corp.example' }])

      const { users } = await service.getUsers()

      expect(identityRepo.find).toHaveBeenCalledWith({
        where: { provider: EnumIdentityProvider.GOOGLE },
        select: { userId: true, email: true },
      })
      expect(users).toEqual([
        { id: 'u-1', username: 'linked', googleLinked: true, googleEmail: 'a@corp.example' },
        { id: 'u-2', username: 'plain', googleLinked: false, googleEmail: null },
      ])
    })

    it('keeps the entity instances so @Exclude fields stay hidden', async () => {
      class Fake {
        id = 'u-1'
      }
      userRepo.find.mockResolvedValue([new Fake()])
      identityRepo.find.mockResolvedValue([])

      const { users } = await service.getUsers()

      expect(users[0]).toBeInstanceOf(Fake)
    })
  })

  describe('countUnlinked', () => {
    it('counts active users, and those without a live google identity', async () => {
      const qb = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        clone: jest.fn().mockReturnThis(),
        getCount: jest.fn().mockResolvedValueOnce(12).mockResolvedValueOnce(3),
      }
      userRepo.createQueryBuilder.mockReturnValue(qb)

      await expect(service.countUnlinked()).resolves.toEqual({ unlinked: 3, total: 12 })
      expect(qb.where).toHaveBeenCalledWith('u.status = :status', {
        status: EnumUserStatus.ACTIVE,
      })
      expect(qb.andWhere).toHaveBeenCalledWith(
        expect.stringMatching(/NOT EXISTS[\s\S]*user_identities[\s\S]*deleted_at IS NULL/)
      )
    })
  })
})

describe('UserController access', () => {
  const roleOf = (method: keyof UserController) =>
    Reflect.getMetadata('role', UserController.prototype[method]) as UserRole | undefined

  it('register requires a super admin (public API closed)', () => {
    expect(roleOf('registerUser')).toBe(UserRole.SUPER_ADMIN)
  })

  it('unlinked-count requires an admin', () => {
    expect(roleOf('getUnlinkedCount')).toBe(UserRole.ADMIN)
  })
})
