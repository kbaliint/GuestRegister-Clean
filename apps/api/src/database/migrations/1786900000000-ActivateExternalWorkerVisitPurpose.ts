import { MigrationInterface, QueryRunner } from 'typeorm';

export class ActivateExternalWorkerVisitPurpose1786900000000 implements MigrationInterface {
  name = 'ActivateExternalWorkerVisitPurpose1786900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO visit_purposes (name_hu, name_en, deleted_at)
        SELECT $1::varchar, $2::varchar, NULL
        WHERE NOT EXISTS (
          SELECT 1
          FROM visit_purposes
          WHERE lower(name_hu) = lower($1::varchar)
        )
      `,
      ['Külső partner munkavégzés', 'External worker'],
    );

    await queryRunner.query(
      `
        UPDATE visit_purposes
        SET name_en = $2::varchar,
            deleted_at = NULL,
            updated_at = now()
        WHERE lower(name_hu) = lower($1::varchar)
      `,
      ['Külső partner munkavégzés', 'External worker'],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        UPDATE visit_purposes
        SET deleted_at = now(),
            updated_at = now()
        WHERE name_hu = $1
      `,
      ['Külső partner munkavégzés'],
    );
  }
}
