import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitRegistrationStatus1785744674458 implements MigrationInterface {
  name = 'AddGuestVisitRegistrationStatus1785744674458';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
    CREATE TYPE "public"."guest_visits_registration_status_enum"
    AS ENUM('DRAFT', 'COMPLETED', 'CANCELLED')
  `);

    await queryRunner.query(`
    ALTER TABLE "guest_visits"
    ADD "registration_status"
    "public"."guest_visits_registration_status_enum"
    NOT NULL DEFAULT 'DRAFT'
  `);

    await queryRunner.query(`
    UPDATE "guest_visits"
    SET "registration_status" = 'COMPLETED'
    WHERE "signed_at" IS NOT NULL
  `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "guest_visits" DROP COLUMN "registration_status"`,
    );
    await queryRunner.query(
      `DROP TYPE "public"."guest_visits_registration_status_enum"`,
    );
  }
}
