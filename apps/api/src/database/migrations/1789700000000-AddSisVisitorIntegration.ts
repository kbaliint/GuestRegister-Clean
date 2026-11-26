import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSisVisitorIntegration1789700000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`ALTER TABLE guest_visits
      ADD COLUMN host_person_id integer,
      ADD COLUMN sis_api_id integer,
      ADD COLUMN sis_sync_state varchar(24),
      ADD CONSTRAINT guest_visits_sis_state CHECK (sis_sync_state IS NULL OR sis_sync_state IN ('creating', 'created', 'deleting', 'deleted'))`);
    await runner.query('CREATE UNIQUE INDEX guest_visits_sis_api_id_unique ON guest_visits (sis_api_id) WHERE sis_api_id IS NOT NULL');
  }
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP INDEX guest_visits_sis_api_id_unique');
    await runner.query('ALTER TABLE guest_visits DROP CONSTRAINT guest_visits_sis_state, DROP COLUMN sis_sync_state, DROP COLUMN sis_api_id, DROP COLUMN host_person_id');
  }
}
