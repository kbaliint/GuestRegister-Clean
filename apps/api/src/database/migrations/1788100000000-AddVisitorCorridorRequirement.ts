import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVisitorCorridorRequirement1788100000000
  implements MigrationInterface
{
  name = 'AddVisitorCorridorRequirement1788100000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE guest_visits ADD requires_visitor_corridor boolean NOT NULL DEFAULT false',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE guest_visits DROP COLUMN requires_visitor_corridor',
    );
  }
}
