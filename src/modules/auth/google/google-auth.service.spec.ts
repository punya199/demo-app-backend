import { BadRequestException, ConflictException } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { getRepositoryToken } from '@nestjs/typeorm'
import { EnumIdentityProvider, UserIdentityEntity } from '../../../db/entities/user-identity.entity'
import { AuthService } from '../auth.service'
import { GoogleAuthService } from './google-auth.service'
import { verifyGoogleIdToken } from './google-verifier'

jest.mock('./google-verifier')
jest.mock('../../../config/app-config', () => ({ __esModule: true, default: {} }))

const verify = verifyGoogleIdToken as jest.MockedFunction<typeof verifyGoogleIdToken>

describe('GoogleAuthService link / unlink / status', () => {
  let service: GoogleAuthService
  let identityRepo: {
    findOne: jest.Mock
    save: jest.Mock
    create: jest.Mock
    softRemove: jest.Mock
  }
  let authService: { verifyUserPassword: jest.Mock }

  beforeEach(async () => {
    identityRepo = {
      findOne: jest.fn(),
      save: jest.fn().mockImplementation((v: unknown) => Promise.resolve(v)),
      create: jest.fn().mockImplementation((v: unknown) => v),
      softRemove: jest.fn().mockResolvedValue(undefined),
    }
    authService = { verifyUserPassword: jest.fn().mockResolvedValue(undefined) }
    verify.mockReset().mockResolvedValue({ subject: 'sub-1', email: 'a@corp.example' })

    const module = await Test.createTestingModule({
      providers: [
        GoogleAuthService,
        { provide: getRepositoryToken(UserIdentityEntity), useValue: identityRepo },
        { provide: AuthService, useValue: authService },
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

  it('unlink soft-removes the identity after the password check', async () => {
    const identity = { id: 'i-1' }
    identityRepo.findOne.mockResolvedValue(identity)
    await service.unlink('user-1', 'pw')
    expect(authService.verifyUserPassword).toHaveBeenCalledWith('user-1', 'pw')
    expect(identityRepo.softRemove).toHaveBeenCalledWith(identity)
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
})
