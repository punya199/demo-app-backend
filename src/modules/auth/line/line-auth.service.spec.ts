import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
} from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { DataSource } from 'typeorm'
import { EnumIdentityProvider, UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { EnumUserStatus, UserEntity, UserRole } from '../../../db/entities/user.entity'
import { AppConfigService } from '../../app-config/app-config.service'
import { InMemoryKvStore } from '../../kv-store/in-memory-kv-store'
import { KvStore } from '../../kv-store/kv-store'
import { AuthService } from '../auth.service'
import { LineAuthService } from './line-auth.service'
import { verifyLineCode, verifyLineIdToken } from './line-verifier'

jest.mock('./line-verifier')
const verify = verifyLineCode as jest.MockedFunction<typeof verifyLineCode>
const verifyToken = verifyLineIdToken as jest.MockedFunction<typeof verifyLineIdToken>
const appCfg = {
  AUTH_PASSWORD_ENABLED: true,
  AUTH_LINE_ENABLED: true,
  LINE_AUTO_CREATE_USERS: false,
}
const code = {
  code: 'c',
  codeVerifier: 'v'.repeat(43),
  redirectUri: 'https://app.example/auth/line/callback',
  nonce: 'n',
}

describe('LineAuthService', () => {
  let service: LineAuthService
  let kv: InMemoryKvStore
  let identityRepo: {
    findOne: jest.Mock
    save: jest.Mock
    create: jest.Mock
    softRemove: jest.Mock
  }
  let em: { createQueryBuilder: jest.Mock; findOne: jest.Mock; create: jest.Mock; save: jest.Mock }
  let takenUser: unknown
  let authService: { verifyUserPassword: jest.Mock; issueTokens: jest.Mock }

  beforeEach(async () => {
    Object.assign(appCfg, {
      AUTH_PASSWORD_ENABLED: true,
      AUTH_LINE_ENABLED: true,
      LINE_AUTO_CREATE_USERS: false,
    })
    kv = new InMemoryKvStore()
    identityRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation((v: unknown) => Promise.resolve(v)),
      create: jest.fn().mockImplementation((v: unknown) => v),
      softRemove: jest.fn().mockResolvedValue(undefined),
    }
    authService = {
      verifyUserPassword: jest.fn().mockResolvedValue(undefined),
      issueTokens: jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' }),
    }
    takenUser = null
    const qb = {
      withDeleted: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockImplementation(() => Promise.resolve(takenUser)),
    }
    em = {
      createQueryBuilder: jest.fn().mockReturnValue(qb),
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((_e: unknown, v: unknown) => v),
      save: jest
        .fn()
        .mockImplementation((_e: unknown, v: Record<string, unknown>) =>
          Promise.resolve({ id: 'new-id', ...v })
        ),
    }
    verify.mockReset().mockResolvedValue({ subject: 'U1', email: 'a@corp.example' })
    verifyToken.mockReset().mockResolvedValue({ subject: 'U1', email: 'a@corp.example' })
    const module = await Test.createTestingModule({
      providers: [
        LineAuthService,
        { provide: getRepositoryToken(UserIdentityEntity), useValue: identityRepo },
        { provide: AuthService, useValue: authService },
        { provide: KvStore, useValue: kv },
        { provide: AppConfigService, useValue: { get: () => Promise.resolve(appCfg) } },
        {
          provide: DataSource,
          useValue: { transaction: (cb: (m: typeof em) => unknown) => cb(em) },
        },
      ],
    }).compile()
    service = module.get(LineAuthService)
  })

  describe('link', () => {
    const start = async () => (await service.startLink('user-1', 'pw')).state

    it('startLink checks the password and issues an unguessable state', async () => {
      const state = await start()
      expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
      expect(state).toMatch(/^[0-9a-f]{48}$/)
    })

    it('startLink with a wrong password issues no state', async () => {
      authService.verifyUserPassword.mockRejectedValue(new BadRequestException())
      await expect(service.startLink('user-1', 'bad')).rejects.toBeInstanceOf(BadRequestException)
    })

    it('stores sub and email, and the state works only once', async () => {
      const state = await start()
      await expect(service.link('user-1', { ...code, state })).resolves.toEqual({
        email: 'a@corp.example',
      })
      expect(identityRepo.save).toHaveBeenCalledWith({
        userId: 'user-1',
        provider: EnumIdentityProvider.LINE,
        subject: 'U1',
        email: 'a@corp.example',
      })
      await expect(service.link('user-1', { ...code, state })).rejects.toBeInstanceOf(
        BadRequestException
      )
    })

    it('refuses a state issued to another user, and burns it', async () => {
      const state = await start()
      await expect(service.link('user-2', { ...code, state })).rejects.toBeInstanceOf(
        BadRequestException
      )
      await expect(service.link('user-1', { ...code, state })).rejects.toBeInstanceOf(
        BadRequestException
      )
      expect(verify).not.toHaveBeenCalled()
    })

    it('refuses an unknown state before calling LINE', async () => {
      await expect(service.link('user-1', { ...code, state: 'nope' })).rejects.toBeInstanceOf(
        BadRequestException
      )
      expect(verify).not.toHaveBeenCalled()
    })

    it('maps a unique violation (account taken, or user already linked) to 409', async () => {
      identityRepo.save.mockRejectedValue({ code: '23505' })
      const state = await start()
      await expect(service.link('user-1', { ...code, state })).rejects.toBeInstanceOf(
        ConflictException
      )
    })

    it('is 403 when LINE is switched off, before any password check', async () => {
      appCfg.AUTH_LINE_ENABLED = false
      await expect(service.startLink('user-1', 'pw')).rejects.toBeInstanceOf(ForbiddenException)
      expect(authService.verifyUserPassword).not.toHaveBeenCalled()
    })
  })

  describe('unlink and status', () => {
    it('unlink soft-removes after the password check, even while LINE is off', async () => {
      appCfg.AUTH_LINE_ENABLED = false
      const identity = { id: 'i-1' }
      identityRepo.findOne.mockResolvedValue(identity)
      await service.unlink('user-1', 'pw')
      expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
      expect(identityRepo.softRemove).toHaveBeenCalledWith(identity)
    })

    it('unlink is refused when password login is off', async () => {
      appCfg.AUTH_PASSWORD_ENABLED = false
      await expect(service.unlink('user-1', 'pw')).rejects.toBeInstanceOf(ForbiddenException)
      expect(identityRepo.softRemove).not.toHaveBeenCalled()
    })

    it('status reports linked with the email, or unlinked', async () => {
      identityRepo.findOne.mockResolvedValueOnce({ email: 'a@corp.example' })
      await expect(service.status('user-1')).resolves.toEqual({
        linked: true,
        email: 'a@corp.example',
      })
      await expect(service.status('user-1')).resolves.toEqual({ linked: false, email: null })
    })
  })

  describe('login', () => {
    const activeUser = {
      id: 'u-1',
      username: 'tester',
      role: UserRole.USER,
      status: EnumUserStatus.ACTIVE,
    }

    it('issues tokens for a linked active user', async () => {
      identityRepo.findOne.mockResolvedValue({ subject: 'U1', user: activeUser })
      await expect(service.login(code, '1.1.1.1')).resolves.toEqual({
        accessToken: 'a',
        refreshToken: 'r',
      })
      expect(authService.issueTokens).toHaveBeenCalledWith(activeUser)
    })

    it.each([EnumUserStatus.INACTIVE, EnumUserStatus.BLOCKED])(
      'refuses a %s user',
      async status => {
        identityRepo.findOne.mockResolvedValue({ user: { ...activeUser, status } })
        await expect(service.login(code, '1.1.1.1')).rejects.toBeInstanceOf(BadRequestException)
        expect(authService.issueTokens).not.toHaveBeenCalled()
      }
    )

    it('is 403 before throttling or calling LINE when switched off', async () => {
      appCfg.AUTH_LINE_ENABLED = false
      await expect(service.login(code, '1.1.1.1')).rejects.toBeInstanceOf(ForbiddenException)
      expect(verify).not.toHaveBeenCalled()
    })

    it('throttles per ip before calling LINE', async () => {
      identityRepo.findOne.mockResolvedValue({ user: activeUser })
      for (let i = 0; i < 10; i++) await service.login(code, '2.2.2.2')
      verify.mockClear()
      await expect(service.login(code, '2.2.2.2')).rejects.toBeInstanceOf(HttpException)
      expect(verify).not.toHaveBeenCalled()
    })

    it('an unknown account is 403 when auto-create is off, and nothing is created', async () => {
      await expect(service.login(code, '1.1.1.1')).rejects.toBeInstanceOf(ForbiddenException)
      expect(em.save).not.toHaveBeenCalled()
    })

    describe('auto-create on', () => {
      beforeEach(() => {
        appCfg.LINE_AUTO_CREATE_USERS = true
      })

      it('creates a USER named after the lowercased email, plus its LINE identity', async () => {
        await service.login(code, '1.1.1.1')
        expect(em.save).toHaveBeenCalledWith(
          UserEntity,
          expect.objectContaining({
            username: 'a@corp.example',
            role: UserRole.USER,
            status: EnumUserStatus.ACTIVE,
          })
        )
        expect(em.save).toHaveBeenCalledWith(
          UserIdentityEntity,
          expect.objectContaining({
            userId: 'new-id',
            provider: EnumIdentityProvider.LINE,
            subject: 'U1',
          })
        )
        expect(authService.issueTokens).toHaveBeenCalled()
      })

      it('a duplicate username (any status, any case) is 409 and creates nothing', async () => {
        takenUser = { id: 'other' }
        await expect(service.login(code, '1.1.1.1')).rejects.toBeInstanceOf(ConflictException)
        expect(em.save).not.toHaveBeenCalled()
      })

      it('a previously unlinked LINE account cannot sign up again', async () => {
        em.findOne.mockResolvedValue({ id: 'old-identity' })
        await expect(service.login(code, '1.1.1.1')).rejects.toBeInstanceOf(ConflictException)
        expect(em.save).not.toHaveBeenCalled()
      })
    })
  })

  describe('LIFF (ID token, no code exchange)', () => {
    const activeUser = {
      id: 'u-1',
      username: 'tester',
      role: UserRole.USER,
      status: EnumUserStatus.ACTIVE,
    }

    it('login verifies the ID token (never the code) and issues tokens for a linked user', async () => {
      identityRepo.findOne.mockResolvedValue({ subject: 'U1', user: activeUser })
      await expect(service.loginWithIdToken('idt', '1.1.1.1')).resolves.toEqual({
        accessToken: 'a',
        refreshToken: 'r',
      })
      expect(verifyToken).toHaveBeenCalledWith('idt')
      expect(verify).not.toHaveBeenCalled()
      expect(authService.issueTokens).toHaveBeenCalledWith(activeUser)
    })

    it('login keeps the same rules: 403 when switched off (before LINE), 403 for an unknown account', async () => {
      await expect(service.loginWithIdToken('idt', '1.1.1.1')).rejects.toBeInstanceOf(
        ForbiddenException
      )
      expect(em.save).not.toHaveBeenCalled()
      appCfg.AUTH_LINE_ENABLED = false
      await expect(service.loginWithIdToken('idt', '1.1.1.1')).rejects.toBeInstanceOf(
        ForbiddenException
      )
      expect(verifyToken).toHaveBeenCalledTimes(1)
    })

    it('login auto-creates like the web flow when switched on and the username is free', async () => {
      appCfg.LINE_AUTO_CREATE_USERS = true
      await service.loginWithIdToken('idt', '1.1.1.1')
      expect(em.save).toHaveBeenCalledWith(
        UserEntity,
        expect.objectContaining({ username: 'a@corp.example' })
      )
      takenUser = { id: 'other' }
      await expect(service.loginWithIdToken('idt', '1.1.1.1')).rejects.toBeInstanceOf(
        ConflictException
      )
    })

    it('login shares the per-ip throttle and stops before calling LINE', async () => {
      identityRepo.findOne.mockResolvedValue({ user: activeUser })
      for (let i = 0; i < 10; i++) await service.loginWithIdToken('idt', '3.3.3.3')
      verifyToken.mockClear()
      await expect(service.loginWithIdToken('idt', '3.3.3.3')).rejects.toBeInstanceOf(HttpException)
      expect(verifyToken).not.toHaveBeenCalled()
    })

    it('link checks the password first, then stores sub and email', async () => {
      await expect(
        service.linkWithIdToken('user-1', { idToken: 'idt', password: 'pw' })
      ).resolves.toEqual({ email: 'a@corp.example' })
      expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
      expect(identityRepo.save).toHaveBeenCalledWith({
        userId: 'user-1',
        provider: EnumIdentityProvider.LINE,
        subject: 'U1',
        email: 'a@corp.example',
      })
    })

    it('link with a wrong password never verifies the token and saves nothing', async () => {
      authService.verifyUserPassword.mockRejectedValue(new BadRequestException())
      await expect(
        service.linkWithIdToken('user-1', { idToken: 'idt', password: 'bad' })
      ).rejects.toBeInstanceOf(BadRequestException)
      expect(verifyToken).not.toHaveBeenCalled()
      expect(identityRepo.save).not.toHaveBeenCalled()
    })

    it('link maps a unique violation to 409, and is 403 when LINE is off before any password check', async () => {
      identityRepo.save.mockRejectedValue({ code: '23505' })
      await expect(
        service.linkWithIdToken('user-1', { idToken: 'idt', password: 'pw' })
      ).rejects.toBeInstanceOf(ConflictException)
      appCfg.AUTH_LINE_ENABLED = false
      authService.verifyUserPassword.mockClear()
      await expect(
        service.linkWithIdToken('user-1', { idToken: 'idt', password: 'pw' })
      ).rejects.toBeInstanceOf(ForbiddenException)
      expect(authService.verifyUserPassword).not.toHaveBeenCalled()
    })
  })
})
