import { ConflictException } from '@nestjs/common'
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

  it('remembers the profit ratio, 50 until one is saved', async () => {
    expect((await service.getLedger()).ratio).toBe(50)
    await service.setRatio(60)
    expect((await service.getLedger()).ratio).toBe(60)
  })
})
