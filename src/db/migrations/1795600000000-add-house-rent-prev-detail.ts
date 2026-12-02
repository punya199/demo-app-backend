import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddHouseRentPrevDetail1795600000000 implements MigrationInterface {
  name = 'AddHouseRentPrevDetail1795600000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "house_rents" ADD "prev_rent_detail_id" uuid`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "house_rents" DROP COLUMN "prev_rent_detail_id"`)
  }
}
