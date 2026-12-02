import { MigrationInterface, QueryRunner } from 'typeorm'

export class AddLineIdentityProvider1796600000000 implements MigrationInterface {
  name = 'AddLineIdentityProvider1796600000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TYPE "user_identities_provider_enum" ADD VALUE IF NOT EXISTS 'line'`
    )
  }

  // Postgres cannot drop one enum value. Rows with 'line' would block a rebuild, so this is a no-op.
  public async down(): Promise<void> {
    return Promise.resolve()
  }
}
