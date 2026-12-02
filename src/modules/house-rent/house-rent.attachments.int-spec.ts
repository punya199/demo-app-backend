// Runs against the throwaway Postgres via `yarn test:integration`.
import dataSource from '../../config/database.config'
import { AttachmentEntity } from '../../db/entities/attachment.entity'
import { startTestDatabase, stopTestDatabase, sql } from '../monster/int-test-helpers'
import { HouseRentService } from './house-rent.service'

jest.setTimeout(120_000)

describe('house rent monthly attachments', () => {
  const service = new HouseRentService(
    { manager: dataSource.manager } as never,
    dataSource.getRepository(AttachmentEntity) as never,
    null as never,
    null as never
  )

  beforeAll(startTestDatabase)
  afterAll(stopTestDatabase)
  // the options are capped at the newest 10 months, so earlier runs' rows would leak into results
  // (startTestDatabase only accepts a throwaway local test database)
  beforeEach(() => sql(`TRUNCATE house_rent_members, house_rent_details, house_rents CASCADE`))

  const newFile = async (name: string) => {
    const [row] = await sql<{ id: string }[]>(
      `INSERT INTO attachments (file_name, file_path, mime_type, size)
       VALUES ($1, $1, 'image/png', 1) RETURNING id`,
      [name]
    )
    return row.id
  }

  const rentRow = (month: string, attachmentIds: string[]) => ({
    month: new Date(month),
    houseRentPrice: 1,
    waterPrice: 1,
    electricity: { totalPrice: 1, unit: 1 },
    attachmentIds,
  })

  it('links each month files to its own rent row, in submitted order', async () => {
    const [general, jan, feb, mar] = await Promise.all(['g', 'jan', 'feb', 'mar'].map(newFile))
    const params = {
      name: `hr-att-${Date.now()}`,
      baseHouseRent: 1,
      paymentFee: 0,
      internet: { pricePerMonth: 0 },
      airCondition: { pricePerUnit: 0, unit: 0 },
      rents: [
        rentRow('2026-01-01', [jan]),
        rentRow('2026-02-01', [feb]),
        rentRow('2026-03-01', [mar]),
      ],
      members: [],
      attachmentIds: [general],
    } as never

    const { houseRent } = await dataSource.transaction(etm => service.createHouseRent(params, etm))

    const rows = await sql<{ id: string; type: string; month: string; owner: string }[]>(
      `SELECT a.file_name AS id, a.attachable_type AS type, d.month::text AS month, a.attachable_id AS owner
       FROM attachments a LEFT JOIN house_rent_details d ON d.id = a.attachable_id
       WHERE a.id = ANY($1) AND a.deleted_at IS NULL ORDER BY a.file_name`,
      [[general, jan, feb, mar]]
    )
    const by = Object.fromEntries(rows.map(r => [r.id, r]))
    expect(by.g.type).toBe('house_rent')
    expect(by.g.owner).toBe(houseRent.id)
    for (const [file, month] of [
      ['jan', '2026-01'],
      ['feb', '2026-02'],
      ['mar', '2026-03'],
    ]) {
      expect(by[file].type).toBe('house_rent_detail')
      expect(by[file].month.startsWith(month)).toBe(true)
    }
  })

  it('saves house prevRentDetailId on update and rejects a month of its own house', async () => {
    const mk = (name: string) =>
      dataSource.transaction(etm =>
        service.createHouseRent(
          {
            name: `${name}-${Date.now()}`,
            baseHouseRent: 1,
            paymentFee: 0,
            internet: { pricePerMonth: 0 },
            airCondition: { pricePerUnit: 0, unit: 0 },
            rents: [rentRow('2026-01-01', []), rentRow('2026-02-01', [])],
            members: [],
            attachmentIds: [],
          } as never,
          etm
        )
      )
    const detailIds = async (houseRentId: string) =>
      (
        await sql<{ id: string }[]>(
          `SELECT id FROM house_rent_details WHERE house_rent_id=$1 AND deleted_at IS NULL ORDER BY month`,
          [houseRentId]
        )
      ).map(r => r.id)
    const prevOf = async (id: string) =>
      (
        await sql<{ prev: string | null }[]>(
          `SELECT prev_rent_detail_id AS prev FROM house_rents WHERE id=$1`,
          [id]
        )
      )[0].prev
    const { houseRent } = await mk('prev-a')
    const { houseRent: other } = await mk('prev-b')
    const [jan, feb] = await detailIds(houseRent.id)
    const [otherJan] = await detailIds(other.id)
    // a soft-deleted house rent keeps its months: they must not break or appear in the options
    const { houseRent: gone } = await mk('prev-gone')
    const [goneJan] = await detailIds(gone.id)
    await sql(`UPDATE house_rents SET deleted_at = now() WHERE id = $1`, [gone.id])

    const update = (prevRentDetailId: string | null) =>
      dataSource.transaction(etm =>
        service.updateHouseRent(
          houseRent.id,
          {
            name: houseRent.name,
            rents: [
              { ...rentRow('2026-01-01', []), id: jan },
              { ...rentRow('2026-02-01', []), id: feb },
            ],
            members: [],
            attachmentIds: [],
            prevRentDetailId,
          } as never,
          etm
        )
      )

    const file = await newFile('prev-file')
    await sql(
      `UPDATE attachments SET attachable_type='house_rent_detail', attachable_id=$1 WHERE id=$2`,
      [otherJan, file]
    )
    const { options } = await service.getPrevRentOptions(houseRent.id)
    const ids = options.map(o => o.value)
    expect(ids).toContain(otherJan)
    expect(ids).not.toContain(jan) // own months are not offered
    expect(ids).not.toContain(goneJan) // nor months of a deleted house rent
    expect(options.find(o => o.value === otherJan)?.attachments.map(a => a.id)).toEqual([file])
    expect(options.find(o => o.value === otherJan)?.label).toMatch(/^prev-b-\d+ 01\/2026$/)

    await update(otherJan)
    expect(await prevOf(houseRent.id)).toBe(otherJan)

    await expect(update(jan)).rejects.toThrow('Invalid previous rent month')
    await expect(update(goneJan)).rejects.toThrow('Invalid previous rent month')
    expect(await prevOf(houseRent.id)).toBe(otherJan)

    await update(null)
    expect(await prevOf(houseRent.id)).toBeNull()
  })

  it('offers at most 10 months, newest first', async () => {
    const months = Array.from({ length: 12 }, (_, i) =>
      rentRow(`2030-${String(i + 1).padStart(2, '0')}-01`, [])
    )
    await dataSource.transaction(etm =>
      service.createHouseRent(
        {
          name: `prev-many-${Date.now()}`,
          baseHouseRent: 1,
          paymentFee: 0,
          internet: { pricePerMonth: 0 },
          airCondition: { pricePerUnit: 0, unit: 0 },
          rents: months,
          members: [],
          attachmentIds: [],
        } as never,
        etm
      )
    )
    const { options } = await service.getPrevRentOptions('00000000-0000-4000-8000-000000000000')
    expect(options).toHaveLength(10)
    expect(options[0].label).toMatch(/12\/2030$/)
  })
})
