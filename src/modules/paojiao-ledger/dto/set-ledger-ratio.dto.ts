import { IsInt, Max, Min } from 'class-validator'

export class SetLedgerRatioDto {
  // น้าปุ้ม's share in percent; ปัญญา gets the rest.
  @IsInt()
  @Min(0)
  @Max(100)
  ratio: number
}
