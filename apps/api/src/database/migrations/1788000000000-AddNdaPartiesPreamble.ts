import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNdaPartiesPreamble1788000000000 implements MigrationInterface {
  name = 'AddNdaPartiesPreamble1788000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO declaration_points
          (text_hu, text_en, usage, section, sort_order, is_required, is_active, is_external_worker_direction)
        VALUES ($1, $2, 'NDA', 'GENERAL', 0, false, true, false)
      `,
      [
        `TITOKTARTÁSI NYILATKOZAT – DEMÓ

Ez a dokumentum kizárólag az alkalmazás működésének bemutatására szolgál.

Látogató vállalata: {{companyName}}

A dokumentum kitalált tesztadatokat használ, és nem minősül valódi jogi megállapodásnak.`,
        `NON-DISCLOSURE AGREEMENT – DEMO

This document is provided solely to demonstrate the functionality of the application.

Visitor's company: {{companyName}}

This document uses fictional test data and does not constitute a legally binding agreement.`,
      ],
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM declaration_points
      WHERE usage = 'NDA'
        AND sort_order = 0
        AND text_hu LIKE 'TITOKTARTÁSI NYILATKOZAT – DEMÓ%'
    `);
  }
}
