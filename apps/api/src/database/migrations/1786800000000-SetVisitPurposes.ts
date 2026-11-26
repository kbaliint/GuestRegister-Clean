import { MigrationInterface, QueryRunner } from 'typeorm';

const activeVisitPurposes = [
  { nameHu: 'Megbeszélés', nameEn: 'Meeting' },
  { nameHu: 'Interjú', nameEn: 'Interview' },
  { nameHu: 'Szerviz', nameEn: 'Service' },
  { nameHu: 'Audit', nameEn: 'Audit' },
  { nameHu: 'Bejárás', nameEn: 'Admittance' },
  { nameHu: 'Egyéb', nameEn: 'Other' },
];

export class SetVisitPurposes1786800000000 implements MigrationInterface {
  name = 'SetVisitPurposes1786800000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const activeHungarianNames = activeVisitPurposes.map(
      (purpose) => purpose.nameHu,
    );

    await queryRunner.query(
      `
        UPDATE visit_purposes
        SET deleted_at = now()
        WHERE name_hu <> ALL($1::varchar[])
          AND deleted_at IS NULL
      `,
      [activeHungarianNames],
    );

    for (const purpose of activeVisitPurposes) {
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
        [purpose.nameHu, purpose.nameEn],
      );

      await queryRunner.query(
        `
          UPDATE visit_purposes
          SET name_en = $2::varchar,
              deleted_at = NULL,
              updated_at = now()
          WHERE lower(name_hu) = lower($1::varchar)
        `,
        [purpose.nameHu, purpose.nameEn],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        UPDATE visit_purposes
        SET deleted_at = NULL,
            updated_at = now()
        WHERE name_hu IN (
          'Áruszállítás',
          'Karbantartás',
          'Külső partner munkavégzés'
        )
      `,
    );

    await queryRunner.query(
      `
        UPDATE visit_purposes
        SET deleted_at = now()
        WHERE name_hu IN ('Interjú', 'Szerviz', 'Audit', 'Bejárás', 'Egyéb')
          AND NOT EXISTS (
            SELECT 1
            FROM guest_visits
            WHERE guest_visits.visit_purpose_id = visit_purposes.id
          )
      `,
    );
  }
}
