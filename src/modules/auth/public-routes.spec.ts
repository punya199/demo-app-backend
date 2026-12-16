import { BillController } from '../bill/bill.controller'
import { HouseRentController } from '../house-rent/house-rent.controller'
import { PermissionController } from '../permission/permission.controller'
import { UserController } from '../user/user.controller'

// Reads that must never be public again.
const guarded: [object, string][] = [
  [BillController, 'getBills'],
  [BillController, 'getBill'],
  [PermissionController, 'getPermissionOptions'],
  [UserController, 'getUser'],
  [UserController, 'getUserPermissions'],
  [HouseRentController, 'getHouseRents'],
  [HouseRentController, 'getHouseRent'],
  [HouseRentController, 'getHouseRentOverview'],
  [HouseRentController, 'getHouseRentUsers'],
  [HouseRentController, 'getHouseRentUser'],
  [HouseRentController, 'getPrevRentOptions'],
]

describe('previously public routes', () => {
  it.each(guarded)('%p.%s has an auth guard', (ctrl, method) => {
    const proto = (ctrl as { prototype: Record<string, unknown> }).prototype
    const guards = Reflect.getMetadata('__guards__', proto[method] as object) as unknown[]
    expect(guards?.length).toBeGreaterThan(0)
  })
})
