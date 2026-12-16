import { createHash } from 'crypto'

// Fingerprint of a row's content. Edits and deletes address rows by position, and positions shift
// whenever another device adds, deletes or re-dates something - the client sends back the rev it
// was looking at so a write can be refused when that position now holds a different record.
// `id` and `row` are left out: they describe the position, not the record.
export function ledgerRowRev(record: object): string {
  const content = Object.entries(record)
    .filter(([key]) => key !== 'id' && key !== 'row')
    .sort(([a], [b]) => a.localeCompare(b))
  return createHash('sha1').update(JSON.stringify(content)).digest('hex').slice(0, 16)
}
