import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitCheckedOutAt1786100000000 implements MigrationInterface {
  name = 'AddGuestVisitCheckedOutAt1786100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "guest_visits" ADD "checked_out_at" TIMESTAMP WITH TIME ZONE`,
    );

    await queryRunner.query(
      `UPDATE "guest_visits"
       SET "checked_out_at" = "departure_at"
       WHERE "registration_status" = 'COMPLETED'
         AND "departure_at" IS NOT NULL
         AND "departure_at" <= CURRENT_TIMESTAMP`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "guest_visits" DROP COLUMN "checked_out_at"`,
    );
  }
}
