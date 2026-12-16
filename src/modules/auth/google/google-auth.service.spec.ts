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
import { InMemoryKvStore } from '../../kv-store/in-memory-kv-store'
import { KvStore } from '../../kv-store/kv-store'
import { AuthService } from '../auth.service'
import * as passwordHelper from '../../../utils/password-helper'
import { AppConfigService } from '../../app-config/app-config.service'
import { GoogleAuthService } from './google-auth.service'
import { verifyGoogleIdToken } from './google-verifier'

jest.mock('./google-verifier')
const appCfg = {
  AUTH_PASSWORD_ENABLED: true,
  AUTH_GOOGLE_ENABLED: true,
  GOOGLE_AUTO_CREATE_USERS: false,
}

const verify = verifyGoogleIdToken as jest.MockedFunction<typeof verifyGoogleIdToken>

describe('GoogleAuthService link / unlink / status', () => {
  let service: GoogleAuthService
  let identityRepo: {
    findOne: jest.Mock
    save: jest.Mock
    create: jest.Mock
    softRemove: jest.Mock
  }
  let em: { findOne: jest.Mock; create: jest.Mock; save: jest.Mock }
  let authService: { verifyUserPassword: jest.Mock; issueTokens: jest.Mock }

  beforeEach(async () => {
    identityRepo = {
      findOne: jest.fn(),
      save: jest.fn().mockImplementation((v: unknown) => Promise.resolve(v)),
      create: jest.fn().mockImplementation((v: unknown) => v),
      softRemove: jest.fn().mockResolvedValue(undefined),
    }
    authService = {
      verifyUserPassword: jest.fn().mockResolvedValue(undefined),
      issueTokens: jest.fn().mockResolvedValue({ accessToken: 'a', refreshToken: 'r' }),
    }
    em = {
      findOne: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockImplementation((_entity: unknown, v: unknown) => v),
      save: jest
        .fn()
        .mockImplementation((_entity: unknown, v: Record<string, unknown>) =>
          Promise.resolve({ id: 'new-id', ...v })
        ),
    }
    verify.mockReset().mockResolvedValue({ subject: 'sub-1', email: 'a@corp.example' })

    const module = await Test.createTestingModule({
      providers: [
        GoogleAuthService,
        { provide: getRepositoryToken(UserIdentityEntity), useValue: identityRepo },
        { provide: AuthService, useValue: authService },
        { provide: KvStore, useValue: new InMemoryKvStore() },
        { provide: AppConfigService, useValue: { get: () => Promise.resolve(appCfg) } },
        {
          provide: DataSource,
          useValue: { transaction: (cb: (m: typeof em) => unknown) => cb(em) },
        },
      ],
    }).compile()
    service = module.get(GoogleAuthService)
  })

  const dto = { idToken: 'tok', password: 'pw' }

  it('link stores subject and email after the password check', async () => {
    await expect(service.link('user-1', dto)).resolves.toEqual({ email: 'a@corp.example' })
    expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
    expect(identityRepo.save).toHaveBeenCalledWith({
      userId: 'user-1',
      provider: EnumIdentityProvider.GOOGLE,
      subject: 'sub-1',
      email: 'a@corp.example',
    })
  })

  it('link with a wrong password is 400 and never verifies the Google token', async () => {
    authService.verifyUserPassword.mockRejectedValue(new BadRequestException())
    await expect(service.link('user-1', dto)).rejects.toBeInstanceOf(BadRequestException)
    expect(verify).not.toHaveBeenCalled()
    expect(identityRepo.save).not.toHaveBeenCalled()
  })

  it('link maps a unique violation (account taken, or user already linked) to 409', async () => {
    identityRepo.save.mockRejectedValue({ code: '23505' })
    await expect(service.link('user-1', dto)).rejects.toBeInstanceOf(ConflictException)
  })

  it('link lets other database errors through', async () => {
    identityRepo.save.mockRejectedValue(new Error('connection lost'))
    await expect(service.link('user-1', dto)).rejects.toThrow('connection lost')
  })

  describe('when Google sign-in is switched off', () => {
    beforeEach(() => {
      appCfg.AUTH_GOOGLE_ENABLED = false
    })
    afterEach(() => {
      appCfg.AUTH_GOOGLE_ENABLED = true
    })

    it('login answers 403 before throttling or verifying the token', async () => {
      await expect(service.login('tok', '1.1.1.1')).rejects.toBeInstanceOf(ForbiddenException)
      expect(verify).not.toHaveBeenCalled()
    })

    it('link answers 403 before any password check', async () => {
      await expect(service.link('user-1', dto)).rejects.toBeInstanceOf(ForbiddenException)
      expect(authService.verifyUserPassword).not.toHaveBeenCalled()
      expect(identityRepo.save).not.toHaveBeenCalled()
    })

    it('unlink and status still work', async () => {
      identityRepo.findOne.mockResolvedValue({ id: 'i-1', email: 'a@corp.example' })
      await expect(service.status('user-1')).resolves.toMatchObject({ linked: true })
      await expect(service.unlink('user-1', 'pw')).resolves.toBeUndefined()
      expect(identityRepo.softRemove).toHaveBeenCalled()
    })
  })

  it('unlink soft-removes the identity after the password check', async () => {
    const identity = { id: 'i-1' }
    identityRepo.findOne.mockResolvedValue(identity)
    await service.unlink('user-1', 'pw')
    expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
    expect(identityRepo.softRemove).toHaveBeenCalledWith(identity)
  })

  it('unlink refused when disabled', async () => {
    appCfg.AUTH_PASSWORD_ENABLED = false
    try {
      await expect(service.unlink('user-1', 'pw')).rejects.toBeInstanceOf(ForbiddenException)
      expect(identityRepo.softRemove).not.toHaveBeenCalled()
    } finally {
      appCfg.AUTH_PASSWORD_ENABLED = true
    }
  })

  it('unlink with a wrong password is 400 and removes nothing', async () => {
    authService.verifyUserPassword.mockRejectedValue(new BadRequestException())
    await expect(service.unlink('user-1', 'bad')).rejects.toBeInstanceOf(BadRequestException)
    expect(identityRepo.softRemove).not.toHaveBeenCalled()
  })

  it('status reports linked with the email, or unlinked', async () => {
    identityRepo.findOne.mockResolvedValueOnce({ email: 'a@corp.example' })
    await expect(service.status('user-1')).resolves.toEqual({
      linked: true,
      email: 'a@corp.example',
    })
    identityRepo.findOne.mockResolvedValueOnce(null)
    await expect(service.status('user-1')).resolves.toEqual({ linked: false, email: null })
  })

  describe('login', () => {
    const activeUser = {
      id: 'u-1',
      username: 'tester',
      role: UserRole.USER,
      status: EnumUserStatus.ACTIVE,
    }
    const identityOf = (user: unknown) => ({ subject: 'sub-1', user })

    it('issues tokens for a linked active user', async () => {
      identityRepo.findOne.mockResolvedValue(identityOf(activeUser))
      await expect(service.login('tok', '1.1.1.1')).resolves.toEqual({
        accessToken: 'a',
        refreshToken: 'r',
      })
      expect(authService.issueTokens).toHaveBeenCalledWith(activeUser)
    })

    it('answers 403 for an unknown Google account', async () => {
      identityRepo.findOne.mockResolvedValue(null)
      await expect(service.login('tok', '1.1.1.1')).rejects.toBeInstanceOf(ForbiddenException)
      expect(authService.issueTokens).not.toHaveBeenCalled()
    })

    it.each([EnumUserStatus.INACTIVE, EnumUserStatus.BLOCKED])(
      'refuses a %s user',
      async status => {
        identityRepo.findOne.mockResolvedValue(identityOf({ ...activeUser, status }))
        await expect(service.login('tok', '1.1.1.1')).rejects.toBeInstanceOf(BadRequestException)
        expect(authService.issueTokens).not.toHaveBeenCalled()
      }
    )

    it('answers 403 when the linked user was soft-deleted', async () => {
      identityRepo.findOne.mockResolvedValue(identityOf(null))
      await expect(service.login('tok', '1.1.1.1')).rejects.toBeInstanceOf(ForbiddenException)
    })

    describe('auto-create', () => {
      beforeEach(() => {
        appCfg.GOOGLE_AUTO_CREATE_USERS = true
        identityRepo.findOne.mockResolvedValue(null)
      })
      afterEach(() => {
        appCfg.GOOGLE_AUTO_CREATE_USERS = false
      })

      it('creates user + identity and issues tokens for an unknown subject when enabled', async () => {
        await expect(service.login('tok', '5.5.5.5')).resolves.toEqual({
          accessToken: 'a',
          refreshToken: 'r',
        })
        expect(em.save).toHaveBeenCalledWith(UserEntity, expect.anything())
        expect(em.save).toHaveBeenCalledWith(
          UserIdentityEntity,
          expect.objectContaining({
            provider: EnumIdentityProvider.GOOGLE,
            subject: 'sub-1',
            email: 'a@corp.example',
            userId: 'new-id',
          })
        )
        expect(authService.issueTokens).toHaveBeenCalledWith(
          expect.objectContaining({ id: 'new-id' })
        )
      })

      it('created user has role USER, status ACTIVE, username = email, unguessable password', async () => {
        await service.login('tok', '5.5.5.5')
        const call = (em.create.mock.calls as [unknown, Record<string, unknown>][]).find(
          c => c[0] === UserEntity
        )
        const created = call?.[1] ?? {}
        expect(created).toMatchObject({
          username: 'a@corp.example',
          role: UserRole.USER,
          status: EnumUserStatus.ACTIVE,
        })
        expect(created.password).toMatch(/^\$argon2id\$/)
      })

      it.each([EnumUserStatus.ACTIVE, EnumUserStatus.INACTIVE, EnumUserStatus.BLOCKED])(
        'email matches an existing (%s or soft-deleted) username → 409, nothing saved',
        async status => {
          em.findOne.mockResolvedValue({ id: 'old', status })
          await expect(service.login('tok', '5.5.5.5')).rejects.toBeInstanceOf(ConflictException)
          expect(em.findOne).toHaveBeenCalledWith(
            UserEntity,
            expect.objectContaining({ withDeleted: true, where: { username: 'a@corp.example' } })
          )
          expect(em.save).not.toHaveBeenCalled()
          expect(authService.issueTokens).not.toHaveBeenCalled()
        }
      )

      it('a soft-deleted identity for this Google account → 409 (block evasion), nothing saved', async () => {
        em.findOne.mockImplementation((entity: unknown) =>
          Promise.resolve(entity === UserIdentityEntity ? { id: 'old-identity' } : null)
        )
        await expect(service.login('tok', '5.5.5.5')).rejects.toBeInstanceOf(ConflictException)
        expect(em.findOne).toHaveBeenCalledWith(
          UserIdentityEntity,
          expect.objectContaining({ withDeleted: true })
        )
        expect(em.save).not.toHaveBeenCalled()
      })

      it('a 409 from a just-committed twin request falls back to its identity', async () => {
        em.findOne.mockResolvedValue({ id: 'twin-user' })
        identityRepo.findOne
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(identityOf(activeUser))
        await expect(service.login('tok', '5.5.5.5')).resolves.toEqual({
          accessToken: 'a',
          refreshToken: 'r',
        })
      })

      it('does not hash a password when the email is already taken', async () => {
        em.findOne.mockResolvedValue({ id: 'old' })
        const hash = jest.spyOn(passwordHelper, 'hashPassword')
        await expect(service.login('tok', '5.5.5.5')).rejects.toBeInstanceOf(ConflictException)
        expect(hash).not.toHaveBeenCalled()
      })

      it('23505 race falls back to the winner identity and issues tokens', async () => {
        em.save.mockRejectedValueOnce({ code: '23505' })
        identityRepo.findOne
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(identityOf(activeUser))
        await expect(service.login('tok', '5.5.5.5')).resolves.toEqual({
          accessToken: 'a',
          refreshToken: 'r',
        })
        expect(authService.issueTokens).toHaveBeenCalledWith(activeUser)
      })

      it('23505 with no winner identity → 409', async () => {
        em.save.mockRejectedValueOnce({ code: '23505' })
        await expect(service.login('tok', '5.5.5.5')).rejects.toBeInstanceOf(ConflictException)
      })

      it('other database errors are not swallowed', async () => {
        em.save.mockRejectedValueOnce(new Error('connection lost'))
        await expect(service.login('tok', '5.5.5.5')).rejects.toThrow('connection lost')
      })

      it('unknown subject → 403 when disabled, nothing created', async () => {
        appCfg.GOOGLE_AUTO_CREATE_USERS = false
        await expect(service.login('tok', '5.5.5.5')).rejects.toBeInstanceOf(ForbiddenException)
        expect(em.save).not.toHaveBeenCalled()
      })
    })

    it('throttles the 11th attempt from one ip within a minute, before verifying the token', async () => {
      identityRepo.findOne.mockResolvedValue(null)
      for (let i = 0; i < 10; i++) {
        await expect(service.login('tok', '2.2.2.2')).rejects.toBeInstanceOf(ForbiddenException)
      }
      verify.mockClear()
      const error = await service.login('tok', '2.2.2.2').catch((e: HttpException) => e)
      expect((error as HttpException).getStatus()).toBe(429)
      expect(verify).not.toHaveBeenCalled()
      await expect(service.login('tok', '3.3.3.3')).rejects.toBeInstanceOf(ForbiddenException)
    })
  })
})
