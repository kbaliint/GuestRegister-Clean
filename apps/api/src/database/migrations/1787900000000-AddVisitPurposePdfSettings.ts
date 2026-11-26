import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddVisitPurposePdfSettings1787900000000 implements MigrationInterface {
  name = 'AddVisitPurposePdfSettings1787900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE visit_purposes
      ADD COLUMN pdf_sections jsonb NOT NULL DEFAULT '[]'::jsonb,
      ADD COLUMN include_external_worker_directions boolean NOT NULL DEFAULT false,
      ADD COLUMN requires_nda boolean NOT NULL DEFAULT false
    `);

    await queryRunner.query(`
      UPDATE visit_purposes
      SET pdf_sections = CASE name_hu
        WHEN 'Megbeszélés' THEN '["VISITOR_DECLARATION"]'::jsonb
        WHEN 'Interjú' THEN '["VISITOR_DECLARATION"]'::jsonb
        WHEN 'Bejárás' THEN '["VISITOR_DECLARATION", "GENERAL_SAFETY", "CLOTHING_HYGIENE", "HEALTH_DECLARATION"]'::jsonb
        WHEN 'Külső partner munkavégzés' THEN '["VISITOR_DECLARATION", "GENERAL_SAFETY", "CLOTHING_HYGIENE", "HEALTH_DECLARATION"]'::jsonb
        WHEN 'Szerviz' THEN '["VISITOR_DECLARATION", "GENERAL_SAFETY", "CLOTHING_HYGIENE", "HEALTH_DECLARATION"]'::jsonb
        WHEN 'Audit' THEN '["VISITOR_DECLARATION", "GENERAL_SAFETY", "CLOTHING_HYGIENE", "HEALTH_DECLARATION"]'::jsonb
        ELSE '["VISITOR_DECLARATION"]'::jsonb
      END,
      include_external_worker_directions = name_hu IN ('Külső partner munkavégzés', 'Szerviz'),
      requires_nda = name_hu IN ('Megbeszélés', 'Külső partner munkavégzés', 'Szerviz', 'Audit'),
      updated_at = now()
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE visit_purposes
      DROP COLUMN requires_nda,
      DROP COLUMN include_external_worker_directions,
      DROP COLUMN pdf_sections
    `);
  }
}
