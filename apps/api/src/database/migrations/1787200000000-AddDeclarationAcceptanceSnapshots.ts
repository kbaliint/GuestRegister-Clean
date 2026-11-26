import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDeclarationAcceptanceSnapshots1787200000000
  implements MigrationInterface
{
  name = 'AddDeclarationAcceptanceSnapshots1787200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visit_declarations
      ADD COLUMN accepted_text_hu text,
      ADD COLUMN accepted_text_en text,
      ADD COLUMN point_created_at timestamptz,
      ADD COLUMN point_updated_at timestamptz
    `);

    await queryRunner.query(`
      UPDATE guest_visit_declarations AS acceptance
      SET
        accepted_text_hu = point.text_hu,
        accepted_text_en = point.text_en,
        point_created_at = point.created_at,
        point_updated_at = point.updated_at
      FROM declaration_points AS point
      WHERE point.id = acceptance.declaration_point_id
    `);

    await queryRunner.query(`
      ALTER TABLE guest_visit_declarations
      ALTER COLUMN accepted_text_hu SET NOT NULL,
      ALTER COLUMN accepted_text_en SET NOT NULL,
      ALTER COLUMN point_created_at SET NOT NULL,
      ALTER COLUMN point_updated_at SET NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visit_declarations
      DROP COLUMN point_updated_at,
      DROP COLUMN point_created_at,
      DROP COLUMN accepted_text_en,
      DROP COLUMN accepted_text_hu
    `);
  }
}
