import { plainToInstance } from 'class-transformer'
import { validate } from 'class-validator'
import { UpdateNicknameDto } from './update-nickname.dto'

const check = (nickname: unknown) =>
  validate(plainToInstance(UpdateNicknameDto, { nickname }) as object)

describe('UpdateNicknameDto', () => {
  it('accepts a normal nickname and trims surrounding spaces', async () => {
    const dto = plainToInstance(UpdateNicknameDto, { nickname: '  Mint  ' })
    expect(await validate(dto)).toHaveLength(0)
    expect(dto.nickname).toBe('Mint')
  })

  it('accepts Thai text and 255 characters', async () => {
    expect(await check('มินต์')).toHaveLength(0)
    expect(await check('a'.repeat(255))).toHaveLength(0)
  })

  it.each([
    ['empty', ''],
    ['only spaces', '   '],
    ['256 chars', 'a'.repeat(256)],
    ['a number', 5],
    ['missing', undefined],
    ['a control character', 'a\u0000b'],
    ['a newline', 'a\nb'],
  ])('rejects %s', async (_label, value) => {
    expect((await check(value)).length).toBeGreaterThan(0)
  })
})
