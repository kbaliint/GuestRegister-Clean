import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPrivacyNoticeAcceptance1787300000000
  implements MigrationInterface
{
  name = 'AddPrivacyNoticeAcceptance1787300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visits
      ADD COLUMN privacy_notice_accepted_at timestamptz
    `);
    await queryRunner.query(`
      UPDATE guest_visits
      SET privacy_notice_accepted_at = signed_at
      WHERE registration_status = 'COMPLETED'
        AND signed_at IS NOT NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visits
      DROP COLUMN privacy_notice_accepted_at
    `);
  }
}
