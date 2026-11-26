import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitRequiresNda1786300000000 implements MigrationInterface {
  name = 'AddGuestVisitRequiresNda1786300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "guest_visits" ADD "requires_nda" boolean NOT NULL DEFAULT false',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE "guest_visits" DROP COLUMN "requires_nda"',
    );
  }
}
