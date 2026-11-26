import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddExternalWorkerDirectionsFlag1787100000000
  implements MigrationInterface
{
  name = 'AddExternalWorkerDirectionsFlag1787100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE declaration_points
      ADD COLUMN is_external_worker_direction boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      INSERT INTO declaration_points (
        text_hu,
        text_en,
        usage,
        section,
        sort_order,
        is_required,
        is_active,
        is_external_worker_direction
      )
      SELECT
        text_hu,
        text_en,
        usage,
        section,
        sort_order,
        is_required,
        is_active,
        true
      FROM declaration_points
      WHERE section = 'GENERAL_SAFETY'
        AND usage IN ('PDF', 'BOTH')
        AND deleted_at IS NULL
        AND is_external_worker_direction = false
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM declaration_points
      WHERE is_external_worker_direction = true
    `);
    await queryRunner.query(`
      ALTER TABLE declaration_points
      DROP COLUMN is_external_worker_direction
    `);
  }
}
