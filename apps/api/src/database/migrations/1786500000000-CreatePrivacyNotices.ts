import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreatePrivacyNotices1786500000000 implements MigrationInterface {
  name = 'CreatePrivacyNotices1786500000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "privacy_notices" (
        "id" SERIAL NOT NULL,
        "content_hu" jsonb NOT NULL,
        "content_en" jsonb NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_privacy_notices" PRIMARY KEY ("id")
      )
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE "privacy_notices"');
  }
}
