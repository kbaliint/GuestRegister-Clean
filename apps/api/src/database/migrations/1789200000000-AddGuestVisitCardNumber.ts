import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitCardNumber1789200000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE guest_visits ADD COLUMN card_number varchar(4)');
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE guest_visits DROP COLUMN card_number');
  }
}
