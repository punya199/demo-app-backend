import { BadRequestException, ConflictException } from '@nestjs/common'
import { Repository } from 'typeorm'
import { LedgerItemEntity } from '../../db/entities/ledger-item.entity'
import { InMemoryKvStore } from '../kv-store/in-memory-kv-store'
import { getSheetsClient } from './google-sheets-client'
import { Cell, Grid, isoDateToExcelSerial } from './ledger-sheet-parser'
import { PaojiaoLedgerService } from './paojiao-ledger.service'

jest.mock('./google-sheets-client', () => ({
  isGoogleSheetsConfigured: () => true,
  getSheetsClient: jest.fn(),
}))

const columnIndex = (letter: string) => letter.charCodeAt(0) - 65
const pause = () => new Promise(resolve => setTimeout(resolve, 5))

// Just enough of the Sheets API, over an in-memory grid. Every call yields, so overlapping writes
// interleave the way real network calls do.
function fakeSheets(grid: Grid) {
  const write = (range: string, values: Cell[][]) => {
    const match = /!([A-Z])(\d+)/.exec(range)!
    values.forEach((cells, i) => {
      const row = (grid[Number(match[2]) - 1 + i] ??= [])
      cells.forEach((cell, j) => (row[columnIndex(match[1]) + j] = cell))
    })
  }
  return {
    spreadsheets: {
      get: async () => {
        await pause()
        return { data: { sheets: [{ properties: { title: 'main', sheetId: 1 } }] } }
      },
      batchUpdate: pause,
      values: {
        get: async () => {
          await pause()
          return { data: { values: Array.from(grid, row => [...(row ?? [])]) } }
        },
        update: async (p: { range: string; requestBody: { values: Cell[][] } }) => {
          await pause()
          write(p.range, p.requestBody.values)
        },
        batchUpdate: async (p: {
          requestBody: { data: { range: string; values: Cell[][] }[] }
        }) => {
          await pause()
          p.requestBody.data.forEach(d => write(d.range, d.values))
        },
      },
    },
  }
}

const entry = (date: string, item: string, outCash: number) => ({ date, item, outCash })

describe('PaojiaoLedgerService writes', () => {
  let grid: Grid
  let service: PaojiaoLedgerService

  beforeEach(() => {
    grid = [[], [], [], []]
    jest.mocked(getSheetsClient).mockReturnValue(fakeSheets(grid) as never)
    const itemRepo = { find: () => Promise.resolve([]) } as unknown as Repository<LedgerItemEntity>
    service = new PaojiaoLedgerService(itemRepo, new InMemoryKvStore())
    jest.spyOn(service['logger'], 'log').mockImplementation()
    jest.spyOn(service['logger'], 'warn').mockImplementation()
  })

  const items = async () => (await service.getLedger()).entries.map(e => e.item)

  it('keeps every entry when several are saved at the same moment', async () => {
    await Promise.all(['a', 'b', 'c'].map(i => service.addEntry(entry('2026-07-10', i, 1))))
    expect((await items()).sort()).toEqual(['a', 'b', 'c'])
  })

  it('releases the lock after a failed write', async () => {
    await expect(service.deleteEntry(99)).rejects.toThrow()
    await service.addEntry(entry('2026-07-10', 'a', 1))
    expect(await items()).toEqual(['a'])
  })

  it('refuses to edit or delete a row that now holds another entry', async () => {
    await service.addEntry(entry('2026-07-10', 'a', 1))
    await service.addEntry(entry('2026-07-11', 'b', 2))
    const [a, b] = (await service.getLedger()).entries
    await service.deleteEntry(a.row, a.rev) // b moves up into a's row

    await expect(service.deleteEntry(a.row, a.rev)).rejects.toThrow(ConflictException)
    await expect(service.editEntry(a.row, entry('2026-07-10', 'x', 9), a.rev)).rejects.toThrow(
      ConflictException
    )
    await expect(service.editEntry(b.row, entry('2026-07-11', 'x', 9), b.rev)).rejects.toThrow(
      ConflictException
    )
    expect(await items()).toEqual(['b'])
  })

  it('edits a row that has not changed', async () => {
    await service.addEntry(entry('2026-07-10', 'a', 1))
    const [a] = (await service.getLedger()).entries
    await service.editEntry(a.row, entry('2026-07-10', 'a2', 5), a.rev)
    expect((await service.getLedger()).entries).toMatchObject([{ item: 'a2', outCash: 5 }])
  })

  it('does not re-date the rows below that inherit their date', async () => {
    grid[4] = [isoDateToExcelSerial('2026-07-10'), 'a', '', '', 1]
    grid[5] = ['', 'b', '', '', 2]
    await service.editEntry(5, entry('2026-07-05', 'a', 1))
    expect((await service.getLedger()).entries.map(e => [e.item, e.date])).toEqual([
      ['a', '2026-07-05'],
      ['b', '2026-07-10'],
    ])
  })

  it('refuses stale wages and withdrawals', async () => {
    await service.addWage({ date: '2026-07-10', amount: 300 })
    await service.addWithdrawal({ who: 'ปัญญา', date: '2026-07-10', cash: 100 })
    const { wages, withdrawals } = await service.getLedger()
    await service.editWage(wages[0].row, { date: '2026-07-10', amount: 400 }, wages[0].rev)
    await service.editWithdrawal('ปัญญา', 5, { date: '2026-07-10', cash: 50 }, withdrawals[0].rev)

    await expect(service.deleteWage(wages[0].row, wages[0].rev)).rejects.toThrow(ConflictException)
    await expect(service.deleteWithdrawal('ปัญญา', 5, withdrawals[0].rev)).rejects.toThrow(
      ConflictException
    )
  })

  describe('assigning an entry to an earlier round', () => {
    const sale = (date: string, amount: number) => ({ date, item: 'ขาย น้ำมัน', inCash: amount })
    const H = columnIndex('H')

    beforeEach(async () => {
      await service.addEntry(entry('2026-07-01', 'มัน', 100))
      await service.addEntry(sale('2026-07-02', 500)) // round 1 closes at row 6
      await service.addEntry(entry('2026-07-03', 'มัน', 50))
      await service.addEntry(sale('2026-07-04', 300)) // round 2 closes at row 8
    })

    it('moves a later payment into the round it names and rewrites that round in column I', async () => {
      await service.addEntry({ ...entry('2026-07-05', 'มัน ค้างจ่าย', 30), round: '2026-07-02' })
      const { rounds, entries } = await service.getLedger()
      expect(rounds.map(r => r.profit)).toEqual([370, 250]) // 500 - 100 - 30
      expect(entries[4]).toMatchObject({ row: 9, round: '2026-07-02' })
      expect(grid[8][H]).toBe(isoDateToExcelSerial('2026-07-02'))
      expect(grid[5][columnIndex('I')]).toBe(370)
    })

    it('keeps the round with its entry when rows shift on a backdated add or a delete', async () => {
      await service.addEntry({ ...entry('2026-07-06', 'มัน ค้างจ่าย', 30), round: '2026-07-02' })
      await service.addEntry(entry('2026-07-05', 'ค่าไฟ', 10)) // lands above it, pushing it to row 10
      expect(grid[8][H]).toBe('')
      expect(grid[9][H]).toBe(isoDateToExcelSerial('2026-07-02'))

      const { entries } = await service.getLedger()
      await service.deleteEntry(9, entries[4].rev) // it moves back up to row 9
      const after = await service.getLedger()
      expect(after.entries[4]).toMatchObject({ row: 9, item: 'มัน ค้างจ่าย', round: '2026-07-02' })
      expect(grid[9]?.[H] ?? '').toBe('')
      expect(after.rounds[0].profit).toBe(370)
    })

    it('keeps the round when an edit does not send one', async () => {
      await service.addEntry({ ...entry('2026-07-05', 'มัน ค้างจ่าย', 30), round: '2026-07-02' })
      await service.editEntry(9, entry('2026-07-05', 'มัน ค้างจ่าย', 40))
      expect((await service.getLedger()).entries[4]).toMatchObject({
        outCash: 40,
        round: '2026-07-02',
      })
      await service.editEntry(9, { ...entry('2026-07-05', 'มัน ค้างจ่าย', 40), round: '' })
      expect((await service.getLedger()).entries[4].round).toBe('')
    })

    it('refuses a round that is not closed yet, after the entry date, or on an oil sale', async () => {
      const add = (round: string, date = '2026-07-05', item = 'มัน') =>
        service.addEntry({ ...entry(date, item, 1), round })
      await expect(add('2026-07-03')).rejects.toThrow(BadRequestException) // no round closed then
      await expect(add('2026-07-04', '2026-07-03')).rejects.toThrow(BadRequestException)
      await expect(add('2026-07-02', '2026-07-05', 'ขาย น้ำมัน')).rejects.toThrow(
        BadRequestException
      )
      expect(await items()).toHaveLength(4)
    })
  })

  it('remembers the profit ratio, 50 until one is saved', async () => {
    expect((await service.getLedger()).ratio).toBe(50)
    await service.setRatio(60)
    expect((await service.getLedger()).ratio).toBe(60)
  })
})
