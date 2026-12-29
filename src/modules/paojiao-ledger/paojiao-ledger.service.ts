import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { randomUUID } from 'crypto'
import { Repository } from 'typeorm'
import appConfig from '../../config/app-config'
import { LedgerItemEntity } from '../../db/entities/ledger-item.entity'
import { KvStore } from '../kv-store/kv-store'
import { AddLedgerEntryDto } from './dto/add-ledger-entry.dto'
import { AddLedgerItemDto } from './dto/add-ledger-item.dto'
import { AddLedgerWageDto } from './dto/add-ledger-wage.dto'
import { AddLedgerWithdrawalDto } from './dto/add-ledger-withdrawal.dto'
import { EditLedgerEntryDto } from './dto/edit-ledger-entry.dto'
import { EditLedgerItemDto } from './dto/edit-ledger-item.dto'
import { EditLedgerWageDto } from './dto/edit-ledger-wage.dto'
import { EditLedgerWithdrawalDto } from './dto/edit-ledger-withdrawal.dto'
import { getSheetsClient, isGoogleSheetsConfigured } from './google-sheets-client'
import { ledgerRowRev } from './ledger-row-rev'
import {
  computeDateReorder,
  deriveRounds,
  Grid,
  isoDateToExcelSerial,
  parseArchiveOpeningStats,
  parseEntries,
  parseLiveOpeningStats,
  parseLiveSheet,
  parseRounds,
  parseWages,
  parseWithdrawals,
  OIL_SALE_ITEM,
  TABLE_START_ROW,
} from './ledger-sheet-parser'
import { LedgerData, LedgerEntry, LedgerPerson } from './paojiao-ledger.interface'

// Confirmed with the user 2026-08-19: only this tab is live data. "สำเนาของ ชีต1" is a manual
// backup copy that has already drifted from it and must not be read. Renamed from "ชีต1" to
// "main" per a later request - archive tab names (e.g. "สำเนาของ ชีต1", date-string tabs) are
// unaffected, only the live tab's own name changed.
const LIVE_SHEET_NAME = 'main'
// Sheet names with non-ASCII characters (or spaces) must be single-quoted inside an A1 range, or
// the Sheets API rejects the whole range with "Unable to parse range" (learned the hard way
// against the user's real spreadsheet) - kept quoted here even though "main" itself doesn't
// strictly need it, since this range string is built from LIVE_SHEET_NAME generically.
const LIVE_SHEET_RANGE = `'${LIVE_SHEET_NAME}'!A1:Z1010`
const ARCHIVE_TAB_EXCLUDE = new Set([LIVE_SHEET_NAME, 'สำเนาของ ชีต1'])

// Fallback only - the live sheet's own dashboard area normally provides these (see
// parseLiveOpeningStats). Used if those labelled cells are ever missing/renamed.
const MANUAL_OPENING = {
  cash: 10300,
  bank: 20091.76,
  startDate: '2026-06-10',
}

// These three item names are matched literally elsewhere in the calculation logic - "ขาย น้ำมัน"
// by deriveRounds (backend) and computeOilSalesPerRound (frontend) to detect round closes, "ขาย
// กาก" by computeDraffSales (frontend), and "ค่าแรง" by computeWageTotals (frontend) and the
// vendor-spend exclusion list. Renaming or deleting any of them would silently break those
// calculations for every past and future entry, so both are blocked at the API level (not just
// hidden in the UI).
const PROTECTED_ITEM_NAMES = new Set(['ขาย น้ำมัน', 'ขาย กาก', 'ค่าแรง'])

const RATIO_KEY = 'paojiao-ledger:share-ratio'
const DEFAULT_RATIO = 50
// kv_store rows need an expiry; this one is a setting, not login state, so it just gets a long one.
const RATIO_TTL_MS = 10 * 365 * 24 * 60 * 60 * 1000

const LOCK_KEY = 'paojiao-ledger:sheet-lock'
const LOCK_TTL_MS = 60_000 // frees the lock if the instance holding it dies mid-write
const LOCK_WAIT_MS = 20_000
const LOCK_POLL_MS = 150

// Every write reads the sheet, works out a row number, then writes to it. Two of those running at
// once can pick the same row and silently overwrite each other, so they take turns.
function WithSheetLock<A extends unknown[], R>(
  _target: object,
  _key: string,
  descriptor: TypedPropertyDescriptor<(...args: A) => Promise<R>>
): void {
  const original = descriptor.value!
  descriptor.value = function (this: PaojiaoLedgerService, ...args: A) {
    return this.runWithSheetLock(() => original.apply(this, args) as Promise<R>)
  }
}

// Shared by add/edit/delete - matches both AddLedgerEntryDto/EditLedgerEntryDto and LedgerEntry
// (the latter's numbers are always present, which still satisfies this optional-number shape).
function entryRowValues(entry: {
  date: string
  item: string
  inCash?: number
  inBank?: number
  outCash?: number
  outBank?: number
  note?: string
  round?: string
}): (string | number)[] {
  return [
    isoDateToExcelSerial(entry.date),
    entry.item,
    entry.inCash || '',
    entry.inBank || '',
    entry.outCash || '',
    entry.outBank || '',
    entry.note || '',
    entry.round ? isoDateToExcelSerial(entry.round) : '',
  ]
}

// Column H (the entry's assigned round) travels with the row, so every entries-table write covers
// A-H - a move or delete that rewrote only A-G would leave the round behind on the wrong entry.
const ENTRY_BLANK_ROW = ['', '', '', '', '', '', '', '']

// The round picker only offers rounds that already closed on or before the payment's date, and
// never on an oil-sale row (those are what close a round). deriveRounds would quietly ignore a bad
// value anyway; refusing it here just stops a wrong date from being written into the sheet.
function assertRoundAssignable(
  entries: LedgerEntry[],
  dto: { date: string; item: string; round?: string }
): void {
  if (!dto.round) return
  if (dto.item === OIL_SALE_ITEM) {
    throw new BadRequestException('รายการขายน้ำมันย้ายไปนับในรอบอื่นไม่ได้')
  }
  const closed = deriveRounds(entries).rounds.some(r => r.date === dto.round)
  if (!closed || dto.round > dto.date) {
    throw new BadRequestException(
      'รอบที่เลือกต้องเป็นรอบที่ปิดแล้ว ในวันเดียวกันหรือก่อนวันที่ของรายการ'
    )
  }
}

@Injectable()
export class PaojiaoLedgerService {
  private readonly logger = new Logger(PaojiaoLedgerService.name)

  constructor(
    @InjectRepository(LedgerItemEntity)
    private readonly ledgerItemRepo: Repository<LedgerItemEntity>,
    private readonly kv: KvStore
  ) {}

  // The lock lives in Postgres, not in memory, because the app can run as several instances.
  async runWithSheetLock<T>(write: () => Promise<T>): Promise<T> {
    const token = randomUUID()
    const deadline = Date.now() + LOCK_WAIT_MS
    while (!(await this.kv.setIfAbsent(LOCK_KEY, token, LOCK_TTL_MS))) {
      if (Date.now() >= deadline) {
        throw new ConflictException('มีการบันทึกอื่นกำลังทำอยู่ กรุณาลองใหม่อีกครั้ง')
      }
      await new Promise(resolve => setTimeout(resolve, LOCK_POLL_MS))
    }
    try {
      return await write()
    } finally {
      // Only release our own lock - if this write outlived the TTL someone else may hold it now.
      if ((await this.kv.get(LOCK_KEY)) === token) await this.kv.del(LOCK_KEY)
    }
  }

  private async getRatio(): Promise<number> {
    const saved = await this.kv.get(RATIO_KEY)
    return saved === null ? DEFAULT_RATIO : Number(saved)
  }

  async setRatio(ratio: number): Promise<void> {
    await this.kv.set(RATIO_KEY, String(ratio), RATIO_TTL_MS)
  }

  // `rev` is optional so a page loaded before this check existed keeps working.
  private requireRow<T extends { row: number }>(
    records: T[],
    row: number,
    rev: string | undefined,
    notFoundMessage: string
  ): T {
    const target = records.find(r => r.row === row)
    if (rev !== undefined && (!target || ledgerRowRev(target) !== rev)) {
      throw new ConflictException(
        'รายการนี้ถูกแก้ไขหรือย้ายไปแล้วจากที่อื่น โหลดข้อมูลล่าสุดให้แล้ว กรุณาลองใหม่อีกครั้ง'
      )
    }
    if (!target) throw new NotFoundException(notFoundMessage)
    return target
  }

  // No more silent fallback to hardcoded demo data on a failed Sheets read - that used to mask
  // real connection problems (wrong spreadsheet ID, wrong tab name, missing env vars) behind a
  // 200 response full of stale sample numbers, which looked enough like real data that a broken
  // connection went unnoticed more than once. Letting this throw means a real failure now surfaces
  // as an actual error (PaojiaoLedgerShell already has a "โหลดข้อมูลไม่สำเร็จ" state for exactly this).
  async getLedger(): Promise<LedgerData> {
    this.assertGoogleSheetsConfigured()
    const [items, ratio] = await Promise.all([this.getItemNames(), this.getRatio()])
    try {
      const data = await this.readFromSheets()
      const withRev = <T extends object>(record: T) => ({ ...record, rev: ledgerRowRev(record) })
      return {
        ...data,
        items,
        ratio,
        entries: data.entries.map(withRev),
        withdrawals: data.withdrawals.map(withRev),
        wages: data.wages.map(withRev),
      }
    } catch (error) {
      this.logger.error('Failed to read paojiao-ledger from Google Sheets', error)
      throw error
    }
  }

  // Category names for the add-entry dropdown - DB-backed (shared across both users). Sorted
  // with Thai-locale collation here in application code, not an SQL ORDER BY, since Postgres's
  // default collation doesn't sort Thai the way a Thai reader expects (consonant/vowel reordering
  // that plain byte/codepoint order gets wrong).
  private async getItemNames(): Promise<string[]> {
    const rows = await this.ledgerItemRepo.find()
    return rows.map(r => r.name).sort((a, b) => a.localeCompare(b, 'th'))
  }

  // `protected` tells the editor UI which rows to disable rename/delete on - renameItem and
  // deleteItem below are the actual enforcement, this is just so the UI doesn't offer a button
  // that will only 400.
  async listItems(): Promise<{ id: string; name: string; protected: boolean }[]> {
    const rows = await this.ledgerItemRepo.find()
    return rows
      .map(r => ({ id: r.id, name: r.name, protected: PROTECTED_ITEM_NAMES.has(r.name) }))
      .sort((a, b) => a.name.localeCompare(b.name, 'th'))
  }

  async addItem(dto: AddLedgerItemDto): Promise<{ id: string; name: string }> {
    const name = dto.name.trim()
    try {
      const saved = await this.ledgerItemRepo.save(this.ledgerItemRepo.create({ name }))
      return { id: saved.id, name: saved.name }
    } catch (error) {
      this.throwIfDuplicateName(error, name)
      throw error
    }
  }

  // Also retroactively relabels every past entry in the live sheet that used the old name (see
  // syncItemRename) - the point of renaming a category is that old entries should read the new
  // name too, not just future ones.
  @WithSheetLock
  async renameItem(id: string, dto: EditLedgerItemDto): Promise<{ id: string; name: string }> {
    const existing = await this.ledgerItemRepo.findOneBy({ id })
    if (!existing) {
      throw new NotFoundException(`No item found with id ${id}`)
    }
    const oldName = existing.name
    const name = dto.name.trim()
    if (PROTECTED_ITEM_NAMES.has(oldName)) {
      throw new BadRequestException(
        `ไม่สามารถแก้ไข "${oldName}" ได้ - ระบบใช้ชื่อนี้อ้างอิงการคำนวณโดยตรง (ปิดรอบขายน้ำมัน/ยอดขายกาก/ค่าแรง)`
      )
    }
    try {
      await this.ledgerItemRepo.update({ id }, { name })
    } catch (error) {
      this.throwIfDuplicateName(error, name)
      throw error
    }
    if (name !== oldName) {
      await this.syncItemRename(oldName, name)
    }
    return { id, name }
  }

  async deleteItem(id: string): Promise<void> {
    const existing = await this.ledgerItemRepo.findOneBy({ id })
    if (!existing) {
      throw new NotFoundException(`No item found with id ${id}`)
    }
    if (PROTECTED_ITEM_NAMES.has(existing.name)) {
      throw new BadRequestException(
        `ไม่สามารถลบ "${existing.name}" ได้ - ระบบใช้ชื่อนี้อ้างอิงการคำนวณโดยตรง (ปิดรอบขายน้ำมัน/ยอดขายกาก/ค่าแรง)`
      )
    }
    await this.ledgerItemRepo.softDelete({ id })
  }

  // The partial unique index on (name) where not deleted is what actually prevents duplicates -
  // this just turns Postgres's generic unique-violation (23505) into a message the UI can show.
  // Throws and returns nothing when it IS a duplicate; otherwise returns so the caller re-throws
  // the original error unchanged.
  private throwIfDuplicateName(error: unknown, name: string): void {
    if (error instanceof Object && 'code' in error && error.code === '23505') {
      throw new ConflictException(`มีรายการชื่อ "${name}" อยู่แล้ว`)
    }
  }

  // Writes go to an exact, precomputed row via values.update - NOT values.append with
  // insertDataOption: INSERT_ROWS. This sheet has four different logical tables (entries A-H,
  // withdrawals M-T, wages Y-Z, plus the round-marker column I) packed into the same row-number
  // space at different lengths. INSERT_ROWS performs a real row insert - it shifts *every*
  // column of that row and below, not just the table being appended to - so appending to the
  // short wage table would insert a blank row in the middle of the much longer entries table,
  // desyncing every round/withdrawal/entry below it. Verified this the hard way against a test
  // copy of the real spreadsheet before it was caught. A targeted update to one exact row/column
  // range cannot shift anything else.
  @WithSheetLock
  async addEntry(dto: AddLedgerEntryDto): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const entries = parseEntries(await this.fetchLiveGrid(sheets, spreadsheetId))
    assertRoundAssignable(entries, dto)
    const nextRow = entries.length ? entries[entries.length - 1].row + 1 : TABLE_START_ROW
    this.logSheetWrite('addEntry', { row: nextRow, before: null, after: entryRowValues(dto) })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!A${nextRow}:H${nextRow}`,
      valueInputOption: 'RAW',
      requestBody: { values: [entryRowValues(dto)] },
    })
    // A brand-new entry is always appended after the last row, so it's already in date order
    // unless its date is earlier than something above it (a backdated entry) - repositionByDate
    // handles that case the same way it handles an edited date.
    await this.repositionByDate(sheets, spreadsheetId, nextRow)
    await this.syncRoundColumn(sheets, spreadsheetId)
  }

  // In-place update of one row's values - the row number doesn't change, so this is always safe,
  // including for entries already inside a closed round: round profit is derived fresh from
  // entries on every read (see deriveRounds in ledger-sheet-parser.ts), so an edited amount is
  // picked up automatically without touching anything else.
  @WithSheetLock
  async editEntry(row: number, dto: EditLedgerEntryDto, rev?: string): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    // Read the row's current value right before overwriting it, purely so the log below can show
    // what was actually replaced - if a mystery change ever turns up later (e.g. a date that
    // nobody remembers editing), this before/after trail is what makes it possible to tell
    // whether it was this call's own doing or something else entirely.
    const grid = await this.fetchLiveGrid(sheets, spreadsheetId)
    const entries = parseEntries(grid)
    const target = this.requireRow(entries, row, rev, `No entry found at row ${row}`)
    assertRoundAssignable(entries, dto)
    // A page loaded before the round picker existed doesn't send `round` - keep what the row has
    // rather than wiping it (deriveRounds ignores it if the edit made it no longer fit).
    const values = {
      ...dto,
      round: dto.round ?? (dto.item === OIL_SALE_ITEM ? '' : target.round),
    }
    // Same-day rows typed by hand leave the date blank and inherit it from the row above, so
    // re-dating this row would silently re-date them too - pin the next row's own date first.
    const next = entries.find(e => e.row === row + 1)
    if (next && (grid[row]?.[0] ?? '') === '') {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${LIVE_SHEET_NAME}'!A${next.row}:A${next.row}`,
        valueInputOption: 'RAW',
        requestBody: { values: [[isoDateToExcelSerial(next.date)]] },
      })
    }
    this.logSheetWrite('editEntry', {
      row,
      before: grid[row - 1]?.slice(0, 8) ?? null,
      after: entryRowValues(values),
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!A${row}:H${row}`,
      valueInputOption: 'RAW',
      requestBody: { values: [entryRowValues(values)] },
    })
    // Rounds are computed from row position, not date (see the design handoff spec), so a date
    // edit that leaves the row out of date order would otherwise silently misattribute this
    // entry's amount to whichever round happens to occupy its old row position. Reposition first
    // so syncRoundColumn below sees the entries in their final physical order.
    await this.repositionByDate(sheets, spreadsheetId, row)
    // Covers the user's other request directly: if this row's item changed away from an oil
    // sale, it's no longer a round-closing row, so syncRoundColumn below clears column I here.
    await this.syncRoundColumn(sheets, spreadsheetId)
  }

  // Moves one row to keep column A sorted by date, shifting only the minimal contiguous window
  // of rows between its old and new position (see computeDateReorder) - never a full-table
  // rewrite. Same-date entries keep their relative order (ties resolved after existing rows with
  // that date), matching how a normal append would have placed them.
  private async repositionByDate(
    sheets: ReturnType<typeof getSheetsClient>,
    spreadsheetId: string,
    movedRow: number
  ): Promise<void> {
    const entries = parseEntries(await this.fetchLiveGrid(sheets, spreadsheetId))
    const plan = computeDateReorder(entries, movedRow)
    if (!plan) return

    const before = entries.filter(e => e.row >= plan.fromRow && e.row <= plan.toRow)
    this.logSheetWrite('repositionByDate', {
      movedRow,
      range: `${plan.fromRow}:${plan.toRow}`,
      before: before.map(entryRowValues),
      after: plan.entries.map(entryRowValues),
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!A${plan.fromRow}:H${plan.toRow}`,
      valueInputOption: 'RAW',
      requestBody: { values: plan.entries.map(entryRowValues) },
    })
  }

  // Unlike edit, deleting changes the entries table's length, which means every entry after the
  // deleted one has to move up one row. Rows already inside a closed round are historical
  // settlements the user has already acted on (profit taken, shares split) - shifting them is a
  // correctness risk even though round profit is derived fresh each read, so only entries after
  // the last closed round (row > lastRoundRow) can be deleted safely - including one assigned to an
  // earlier round, which then simply drops out of that round's profit.
  @WithSheetLock
  async deleteEntry(row: number, rev?: string): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const grid = await this.fetchLiveGrid(sheets, spreadsheetId)
    const entries = parseEntries(grid)
    const { lastRoundRow } = parseRounds(grid)

    this.requireRow(entries, row, rev, `No entry found at row ${row}`)
    if (row <= lastRoundRow) {
      throw new BadRequestException(
        `Row ${row} is inside an already-closed round (rows up to ${lastRoundRow}) - deleting it would desync that round's profit total. Only entries after the last closed round can be deleted.`
      )
    }

    const lastRow = entries[entries.length - 1].row
    const following = entries.filter(e => e.row > row)
    const values = [...following.map(entryRowValues), ENTRY_BLANK_ROW]
    this.logSheetWrite('deleteEntry', {
      row,
      range: `${row}:${lastRow}`,
      before: entries.filter(e => e.row >= row).map(entryRowValues),
      after: values,
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!A${row}:H${lastRow}`,
      valueInputOption: 'RAW',
      requestBody: { values },
    })
    await this.syncRoundColumn(sheets, spreadsheetId)
  }

  @WithSheetLock
  async addWage(dto: AddLedgerWageDto): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const wages = parseWages(await this.fetchLiveGrid(sheets, spreadsheetId))
    const nextRow = TABLE_START_ROW + wages.length
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!Y${nextRow}:Z${nextRow}`,
      valueInputOption: 'RAW',
      requestBody: { values: [[isoDateToExcelSerial(dto.date), dto.amount]] },
    })
  }

  // In-place update of one row's date/amount, same shape as editEntry - the row number never
  // changes, so this is always safe. No repositioning needed: unlike the entries table, the wage
  // table's row order is just entry order (pre-filled dates ahead of time), not something that
  // gets re-sorted after an edit.
  @WithSheetLock
  async editWage(row: number, dto: EditLedgerWageDto, rev?: string): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const wages = parseWages(await this.fetchLiveGrid(sheets, spreadsheetId))
    this.requireRow(wages, row, rev, `No wage found at row ${row}`)
    this.logSheetWrite('editWage', { row, after: [isoDateToExcelSerial(dto.date), dto.amount] })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!Y${row}:Z${row}`,
      valueInputOption: 'RAW',
      requestBody: { values: [[isoDateToExcelSerial(dto.date), dto.amount]] },
    })
  }

  // Shifts every later wage up by one row, then blanks the last one - same shift-up approach as
  // deleteWithdrawal, not deleteEntry's approach, since the wage table has no "closed round"
  // concept restricting which rows can be removed. The blanked amount cell becomes the new
  // end-of-data signal parseWages stops at; each shifted row keeps its own recorded date, so the
  // pre-filled-calendar convenience the (now unused) rows below it had is simply lost, same as it
  // already is for every row past real data.
  @WithSheetLock
  async deleteWage(row: number, rev?: string): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const wages = parseWages(await this.fetchLiveGrid(sheets, spreadsheetId))
    this.requireRow(wages, row, rev, `No wage found at row ${row}`)

    const lastRow = wages[wages.length - 1].row
    const following = wages.filter(w => w.row > row)
    const values = [...following.map(w => [isoDateToExcelSerial(w.date), w.amount]), ['', '']]
    this.logSheetWrite('deleteWage', {
      row,
      range: `${row}:${lastRow}`,
      before: wages.filter(w => w.row >= row).map(w => [isoDateToExcelSerial(w.date), w.amount]),
      after: values,
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!Y${row}:Z${lastRow}`,
      valueInputOption: 'RAW',
      requestBody: { values },
    })
  }

  // Each person's withdrawal history lives in its own column block (M-P for น้าปุ้ม, Q-T for
  // ปัญญา) at the same row numbers as everything else on the sheet. Appends after the highest
  // existing row for that person, not TABLE_START_ROW + count - parseWithdrawalTable now skips
  // (rather than stops at) blank rows, so a gap from a manually-cleared row must not make this
  // undercount and write into an already-blank slot that sits before real, later rows.
  @WithSheetLock
  async addWithdrawal(dto: AddLedgerWithdrawalDto): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const withdrawals = parseWithdrawals(await this.fetchLiveGrid(sheets, spreadsheetId))
    const forPerson = withdrawals.filter(w => w.who === dto.who)
    const nextRow = forPerson.length ? Math.max(...forPerson.map(w => w.row)) + 1 : TABLE_START_ROW
    const columns = dto.who === 'น้าปุ้ม' ? 'M:P' : 'Q:T'
    const [fromCol, toCol] = columns.split(':')
    const values = [
      [isoDateToExcelSerial(dto.date), dto.bank || '', dto.cash || '', dto.note || ''],
    ]
    this.logSheetWrite('addWithdrawal', {
      who: dto.who,
      row: nextRow,
      before: null,
      after: values[0],
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!${fromCol}${nextRow}:${toCol}${nextRow}`,
      valueInputOption: 'RAW',
      requestBody: { values },
    })
    // Only the first several rows of this column block ever got a date number format applied
    // when the sheet was originally set up - a brand new row past that point has no format of
    // its own, so the raw serial this just wrote (e.g. 46256) displays as that literal number
    // instead of a date until this is set explicitly.
    await this.formatWithdrawalDateCells(sheets, spreadsheetId, dto.who, nextRow, nextRow)
  }

  // In-place update of one row's values within that person's own column block - same shape as
  // editEntry/editWage. Row number and column block never change (who isn't editable - it's a
  // path param, not part of the body), so this is always safe.
  @WithSheetLock
  async editWithdrawal(
    who: LedgerPerson,
    row: number,
    dto: EditLedgerWithdrawalDto,
    rev?: string
  ): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const withdrawals = parseWithdrawals(await this.fetchLiveGrid(sheets, spreadsheetId)).filter(
      w => w.who === who
    )
    this.requireRow(withdrawals, row, rev, `No withdrawal found for ${who} at row ${row}`)
    const columns = who === 'น้าปุ้ม' ? 'M:P' : 'Q:T'
    const [fromCol, toCol] = columns.split(':')
    const values = [
      [isoDateToExcelSerial(dto.date), dto.bank || '', dto.cash || '', dto.note || ''],
    ]
    this.logSheetWrite('editWithdrawal', { who, row, after: values[0] })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!${fromCol}${row}:${toCol}${row}`,
      valueInputOption: 'RAW',
      requestBody: { values },
    })
    // Same reasoning as addWithdrawal - a row's date cell only has date formatting applied to it
    // once something actually writes to it with the format explicitly set.
    await this.formatWithdrawalDateCells(sheets, spreadsheetId, who, row, row)
  }

  // Deleting shifts every later withdrawal for the SAME person up by one row, then blanks the
  // last row - same shift-up approach as deleteEntry, but scoped to just that one person's own
  // column block so it never touches the other person's withdrawal history.
  @WithSheetLock
  async deleteWithdrawal(who: LedgerPerson, row: number, rev?: string): Promise<void> {
    this.assertGoogleSheetsConfigured()
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const withdrawals = parseWithdrawals(await this.fetchLiveGrid(sheets, spreadsheetId)).filter(
      w => w.who === who
    )
    this.requireRow(withdrawals, row, rev, `No withdrawal found for ${who} at row ${row}`)

    const toValues = (w: { date: string; bank: number; cash: number; note: string }) => [
      isoDateToExcelSerial(w.date),
      w.bank || '',
      w.cash || '',
      w.note || '',
    ]
    const lastRow = withdrawals[withdrawals.length - 1].row
    const following = withdrawals.filter(w => w.row > row)
    const values = [...following.map(toValues), ['', '', '', '']]
    const columns = who === 'น้าปุ้ม' ? 'M:P' : 'Q:T'
    const [fromCol, toCol] = columns.split(':')
    this.logSheetWrite('deleteWithdrawal', {
      who,
      row,
      range: `${row}:${lastRow}`,
      before: withdrawals.filter(w => w.row >= row).map(toValues),
      after: values,
    })
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${LIVE_SHEET_NAME}'!${fromCol}${row}:${toCol}${lastRow}`,
      valueInputOption: 'RAW',
      requestBody: { values },
    })
    // Same reasoning as addWithdrawal: a shifted-up row's date cell may be landing somewhere that
    // never had date formatting applied before (every row here shifts one position earlier), so
    // reassert it for the whole range that just got new values (excluding the final blanked row).
    if (lastRow > row) {
      await this.formatWithdrawalDateCells(sheets, spreadsheetId, who, row, lastRow - 1)
    }
  }

  // Only looked up when a withdrawal is actually added/deleted, not cached across calls - this
  // service has no per-request state to cache it in anyway, and it's a cheap read alongside the
  // values.get calls those flows already make.
  private async getLiveSheetId(
    sheets: ReturnType<typeof getSheetsClient>,
    spreadsheetId: string
  ): Promise<number> {
    const meta = await sheets.spreadsheets.get({ spreadsheetId })
    const sheetId = meta.data.sheets?.find(s => s.properties?.title === LIVE_SHEET_NAME)?.properties
      ?.sheetId
    if (sheetId == null) {
      throw new Error(`Could not find sheet "${LIVE_SHEET_NAME}" to set date formatting on`)
    }
    return sheetId
  }

  // Forces the withdrawal date column back to a real date display (dd/mm/yy, matching the rest of
  // this sheet) for the given row range - values.update only ever changes a cell's *value*, never
  // its number format, so a row that never had date formatting applied before (only the sheet's
  // first several rows did, from when it was originally set up) writes a raw excel serial (e.g.
  // 46256) that displays as that literal number instead of a date.
  private async formatWithdrawalDateCells(
    sheets: ReturnType<typeof getSheetsClient>,
    spreadsheetId: string,
    who: LedgerPerson,
    fromRow: number,
    toRow: number
  ): Promise<void> {
    const sheetId = await this.getLiveSheetId(sheets, spreadsheetId)
    const dateCol = who === 'น้าปุ้ม' ? 12 : 16 // M or Q, 0-indexed
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            repeatCell: {
              range: {
                sheetId,
                startRowIndex: fromRow - 1,
                endRowIndex: toRow,
                startColumnIndex: dateCol,
                endColumnIndex: dateCol + 1,
              },
              cell: {
                userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yy' } },
              },
              fields: 'userEnteredFormat.numberFormat',
            },
          },
        ],
      },
    })
  }

  // Relabels every past entry in the live sheet whose item text matches oldName, so a category
  // rename covers history too, not just what's picked from the dropdown going forward. Skipped
  // silently when Sheets isn't configured (the DB rename above still succeeds on its own) - only
  // writes column B (item) on the exact rows that match, never touching anything else.
  private async syncItemRename(oldName: string, newName: string): Promise<void> {
    if (!isGoogleSheetsConfigured()) return
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID
    const entries = parseEntries(await this.fetchLiveGrid(sheets, spreadsheetId))
    const matches = entries.filter(e => e.item === oldName)
    if (matches.length === 0) return

    this.logSheetWrite('syncItemRename', {
      rows: matches.map(e => e.row),
      before: oldName,
      after: newName,
    })
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: 'RAW',
        data: matches.map(e => ({
          range: `'${LIVE_SHEET_NAME}'!B${e.row}`,
          values: [[newName]],
        })),
      },
    })
  }

  // Keeps the live sheet's column I in sync with round-closing as derived from item text (see
  // deriveRounds) - so opening the spreadsheet directly still shows a summary number on every
  // round-closing row, same as when this was maintained by hand. Re-fetches fresh state rather
  // than reasoning about the write that just happened, so it's correct regardless of which write
  // path called it. Only touches cells whose value actually needs to change: writes a plain
  // number where a round now closes, and blanks any row that used to hold one but no longer
  // closes anything (e.g. its item was edited away from an oil sale).
  private async syncRoundColumn(
    sheets: ReturnType<typeof getSheetsClient>,
    spreadsheetId: string
  ): Promise<void> {
    const grid = await this.fetchLiveGrid(sheets, spreadsheetId)
    const entries = parseEntries(grid)
    const { rounds } = deriveRounds(entries)
    const profitByRow = new Map(rounds.map(r => [r.toRow, r.profit]))
    const lastRow = entries.length ? entries[entries.length - 1].row : TABLE_START_ROW - 1

    const data: { range: string; values: (string | number)[][] }[] = []
    const changes: { row: number; before: unknown; after: unknown }[] = []
    for (let row = TABLE_START_ROW; row <= lastRow; row++) {
      const cell = grid[row - 1]?.[8] // column I, 0-indexed 8
      const current = cell === undefined || cell === null || cell === '' ? undefined : Number(cell)
      const want = profitByRow.get(row)

      if (want !== undefined) {
        if (current === undefined || Number.isNaN(current) || Math.abs(current - want) > 0.005) {
          data.push({ range: `'${LIVE_SHEET_NAME}'!I${row}`, values: [[want]] })
          changes.push({ row, before: cell ?? null, after: want })
        }
      } else if (current !== undefined) {
        data.push({ range: `'${LIVE_SHEET_NAME}'!I${row}`, values: [['']] })
        changes.push({ row, before: cell ?? null, after: null })
      }
    }
    if (data.length === 0) return

    this.logSheetWrite('syncRoundColumn', { changes })
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: { valueInputOption: 'RAW', data },
    })
  }

  private async fetchLiveGrid(
    sheets: ReturnType<typeof getSheetsClient>,
    spreadsheetId: string
  ): Promise<Grid> {
    const result = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: LIVE_SHEET_RANGE,
      valueRenderOption: 'UNFORMATTED_VALUE',
    })
    return (result.data.values ?? []) as Grid
  }

  private async readFromSheets(): Promise<LedgerData> {
    const sheets = getSheetsClient()
    const spreadsheetId = appConfig.GOOGLE_SHEETS_SPREADSHEET_ID

    const [liveGrid, meta] = await Promise.all([
      this.fetchLiveGrid(sheets, spreadsheetId),
      sheets.spreadsheets.get({ spreadsheetId }),
    ])

    const { entries, rounds, withdrawals, wages, lastRoundRow } = parseLiveSheet(liveGrid)
    const liveOpening = parseLiveOpeningStats(liveGrid)

    const archiveTabName = (meta.data.sheets ?? [])
      .map(s => s.properties?.title)
      .filter((title): title is string => {
        if (!title) return false
        return !ARCHIVE_TAB_EXCLUDE.has(title)
      })
      .pop()

    let priorProfit = 0
    let priorWithdraw: Record<LedgerPerson, number> = { น้าปุ้ม: 0, ปัญญา: 0 }
    if (archiveTabName) {
      const archiveResult = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `'${archiveTabName}'!A1:Z1010`,
        valueRenderOption: 'UNFORMATTED_VALUE',
      })
      const stats = parseArchiveOpeningStats((archiveResult.data.values ?? []) as Grid)
      if (stats.priorProfit !== undefined) priorProfit = stats.priorProfit
      if (stats.priorWithdraw !== undefined) {
        priorWithdraw = stats.priorWithdraw
      } else {
        this.logger.warn(
          `Could not find withdrawal totals in archive tab "${archiveTabName}" - defaulting to 0`
        )
      }
    }

    if (
      liveOpening.cash === undefined ||
      liveOpening.bank === undefined ||
      liveOpening.startDate === undefined
    ) {
      this.logger.warn(
        'Could not find opening cash/bank/start-date labels on the live sheet - falling back to the hardcoded MANUAL_OPENING value(s)'
      )
    }

    return {
      opening: {
        cash: liveOpening.cash ?? MANUAL_OPENING.cash,
        bank: liveOpening.bank ?? MANUAL_OPENING.bank,
        priorProfit,
        priorWithdraw,
      },
      startDate: liveOpening.startDate ?? MANUAL_OPENING.startDate,
      lastRoundRow,
      entries,
      rounds,
      withdrawals,
      wages,
      items: [], // placeholder - getLedger() always overwrites this with the DB-backed list
      ratio: DEFAULT_RATIO, // placeholder, same as items
    }
  }

  private assertGoogleSheetsConfigured(): void {
    if (!isGoogleSheetsConfigured()) {
      throw new ServiceUnavailableException(
        'Google Sheets is not configured yet - adding entries/wages needs GOOGLE_SHEETS_* env vars set'
      )
    }
  }

  // Writes through this app take turns (WithSheetLock) and refuse stale rows (requireRow), but
  // nothing stops someone typing in the spreadsheet itself at the same moment. This is the audit
  // trail for that case: if a value ever turns up changed with nobody able to account for why,
  // these before/after log lines let it be traced back to which write did it.
  private logSheetWrite(op: string, details: Record<string, unknown>): void {
    this.logger.log(`[sheet-write] ${op} ${JSON.stringify(details)}`)
  }
}
