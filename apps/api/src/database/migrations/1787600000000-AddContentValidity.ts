import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddContentValidity1787600000000 implements MigrationInterface {
  name = 'AddContentValidity1787600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE declaration_points
      ADD COLUMN valid_from timestamptz DEFAULT NOW(),
      ADD COLUMN valid_to timestamptz
    `);
    await queryRunner.query(`
      UPDATE declaration_points
      SET valid_from = created_at
      WHERE valid_from IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE declaration_points
      ALTER COLUMN valid_from SET NOT NULL
    `);
    await queryRunner.query(`
      ALTER TABLE privacy_notices
      ADD COLUMN valid_from timestamptz DEFAULT NOW(),
      ADD COLUMN valid_to timestamptz
    `);
    await queryRunner.query(`
      UPDATE privacy_notices
      SET valid_from = created_at
      WHERE valid_from IS NULL
    `);
    await queryRunner.query(`
      ALTER TABLE privacy_notices
      ALTER COLUMN valid_from SET NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE privacy_notices
      DROP COLUMN valid_to,
      DROP COLUMN valid_from
    `);
    await queryRunner.query(`
      ALTER TABLE declaration_points
      DROP COLUMN valid_to,
      DROP COLUMN valid_from
    `);
  }
}
