import { MigrationInterface, QueryRunner } from 'typeorm'

// No seed row: AppConfigService.onModuleInit creates it from the schema defaults.
export class CreateAppConfigs1796500000000 implements MigrationInterface {
  name = 'CreateAppConfigs1796500000000'

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "app_configs" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP WITH TIME ZONE,
        "creator_id" uuid,
        "updater_id" uuid,
        "deleter_id" uuid,
        "singleton" boolean NOT NULL DEFAULT true,
        "data" jsonb NOT NULL DEFAULT '{}',
        CONSTRAINT "PK_app_configs_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_app_configs_singleton" UNIQUE ("singleton"),
        CONSTRAINT "CHK_app_configs_singleton" CHECK ("singleton")
      )
    `)
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "app_configs"`)
  }
}
