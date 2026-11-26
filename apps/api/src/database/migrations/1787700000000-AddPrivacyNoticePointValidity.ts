import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPrivacyNoticePointValidity1787700000000
  implements MigrationInterface
{
  name = 'AddPrivacyNoticePointValidity1787700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE privacy_notices
      ADD COLUMN content_validity jsonb
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE privacy_notices
      DROP COLUMN content_validity
    `);
  }
}
