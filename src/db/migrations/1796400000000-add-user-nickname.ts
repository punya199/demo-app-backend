import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddUserNickname1796400000000 implements MigrationInterface {
  name = 'AddUserNickname1796400000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "nickname" character varying(255)`)
    // Existing users start with their username as the nickname.
    await queryRunner.query(`UPDATE "users" SET "nickname" = "username"`)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "nickname"`)
  }
}
