import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddExternalMaintenance1789800000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE guest_visits ADD COLUMN is_external_maintenance boolean NOT NULL DEFAULT false');
  }
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('ALTER TABLE guest_visits DROP COLUMN is_external_maintenance');
  }
}
