import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaceNdaContentFromDraft1787500000000
  implements MigrationInterface
{
  name = 'ReplaceNdaContentFromDraft1787500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      UPDATE declaration_points
      SET deleted_at = NOW(), is_active = false
      WHERE usage = 'NDA' AND deleted_at IS NULL
    `);

    
const content: Array<[string, string]> = [
  [
    'TITOKTARTÁSI NYILATKOZAT – DEMÓ',
    'NON-DISCLOSURE AGREEMENT – DEMO',
  ],
  [
    'A jelen nyilatkozat kizárólag az alkalmazás működésének bemutatására szolgál.',
    'This declaration is intended solely to demonstrate the functionality of the application.',
  ],
  [
    'A bemutató során kizárólag kitalált tesztadatok kerülnek felhasználásra.',
    'Only fictional test data is used during the demonstration.',
  ],
  [
    'Ez a dokumentum nem minősül valódi jogi megállapodásnak.',
    'This document does not constitute a legally binding agreement.',
  ],
];


    for (let index = 0; index < content.length; index += 1) {
      const [textHu, textEn] = content[index];
      await queryRunner.query(
        `
          INSERT INTO declaration_points
            (text_hu, text_en, usage, section, sort_order, is_required, is_active, is_external_worker_direction)
          VALUES ($1, $2, 'NDA', 'GENERAL', $3, false, true, false)
        `,
        [textHu, textEn, (index + 1) * 10],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM declaration_points
      WHERE usage = 'NDA' AND deleted_at IS NULL
    `);
    await queryRunner.query(`
      UPDATE declaration_points
      SET deleted_at = NULL, is_active = true
      WHERE usage = 'NDA' AND deleted_at IS NOT NULL
    `);
  }
}
