export type LedgerPerson = 'น้าปุ้ม' | 'ปัญญา'

export interface LedgerEntry {
  id: number
  row: number
  date: string
  item: string
  inCash: number
  inBank: number
  outCash: number
  outBank: number
  note: string
  round: string // close date of the earlier round this counts toward, '' = the round its row is in
  rev?: string // set by getLedger only, see ledger-row-rev.ts
}

export interface LedgerRound {
  date: string
  fromRow: number
  toRow: number
  rows: number[] // every entry row counted in this round, including ones assigned from later rows
  profit: number
}

export interface LedgerWithdrawal {
  who: LedgerPerson
  row: number
  date: string
  bank: number
  cash: number
  note: string
  rev?: string // set by getLedger only, see ledger-row-rev.ts
}

export interface LedgerWage {
  row: number
  date: string
  amount: number
  rev?: string
}

export interface LedgerOpening {
  cash: number
  bank: number
  priorProfit: number
  priorWithdraw: Record<LedgerPerson, number>
}

export interface LedgerData {
  opening: LedgerOpening
  startDate: string
  lastRoundRow: number
  entries: LedgerEntry[]
  rounds: LedgerRound[]
  withdrawals: LedgerWithdrawal[]
  wages: LedgerWage[]
  items: string[]
  ratio: number // น้าปุ้ม's share in percent
}
