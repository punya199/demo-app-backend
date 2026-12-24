import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddUserLatestSignInAt1796700000000 implements MigrationInterface {
  name = 'AddUserLatestSignInAt1796700000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "latest_sign_in_at" TIMESTAMP WITH TIME ZONE`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "latest_sign_in_at"`)
  }
}
