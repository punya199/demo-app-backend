import { MigrationInterface, QueryRunner } from 'typeorm'

export class CreateUserIdentities1796300000000 implements MigrationInterface {
  name = 'CreateUserIdentities1796300000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TYPE "user_identities_provider_enum" AS ENUM ('google')`)
    await queryRunner.query(`
      CREATE TABLE "user_identities" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "creator_id" uuid,
        "updater_id" uuid,
        "deleter_id" uuid,
        "user_id" uuid NOT NULL,
        "provider" "user_identities_provider_enum" NOT NULL,
        "subject" character varying NOT NULL,
        "email" character varying,
        CONSTRAINT "PK_user_identities_id" PRIMARY KEY ("id"),
        CONSTRAINT "FK_user_identities_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id")
      )
    `)
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_user_identities_provider_subject" ON "user_identities" ("provider", "subject") WHERE deleted_at IS NULL`
    )
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_user_identities_user_provider" ON "user_identities" ("user_id", "provider") WHERE deleted_at IS NULL`
    )
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "user_identities"`)
    await queryRunner.query(`DROP TYPE "user_identities_provider_enum"`)
  }
}
