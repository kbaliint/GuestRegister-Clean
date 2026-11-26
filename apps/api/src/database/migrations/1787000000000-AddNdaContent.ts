import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddNdaContent1787000000000 implements MigrationInterface {
  name = 'AddNdaContent1787000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TYPE "public"."declaration_points_usage_enum" RENAME TO "declaration_points_usage_enum_old"`);
    await queryRunner.query(`CREATE TYPE "public"."declaration_points_usage_enum" AS ENUM('DECLARATION', 'PDF', 'BOTH', 'NDA')`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" TYPE "public"."declaration_points_usage_enum" USING "usage"::text::"public"."declaration_points_usage_enum"`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" SET DEFAULT 'DECLARATION'`);
    await queryRunner.query(`DROP TYPE "public"."declaration_points_usage_enum_old"`);

    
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
        `INSERT INTO "declaration_points" ("text_hu", "text_en", "usage", "section", "sort_order", "is_required", "is_active") VALUES ($1, $2, 'NDA', 'GENERAL', $3, false, true)`,
        [textHu, textEn, (index + 1) * 10],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DELETE FROM "declaration_points" WHERE "usage" = 'NDA'`);
    await queryRunner.query(`ALTER TYPE "public"."declaration_points_usage_enum" RENAME TO "declaration_points_usage_enum_old"`);
    await queryRunner.query(`CREATE TYPE "public"."declaration_points_usage_enum" AS ENUM('DECLARATION', 'PDF', 'BOTH')`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" DROP DEFAULT`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" TYPE "public"."declaration_points_usage_enum" USING "usage"::text::"public"."declaration_points_usage_enum"`);
    await queryRunner.query(`ALTER TABLE "declaration_points" ALTER COLUMN "usage" SET DEFAULT 'DECLARATION'`);
    await queryRunner.query(`DROP TYPE "public"."declaration_points_usage_enum_old"`);
  }
}
