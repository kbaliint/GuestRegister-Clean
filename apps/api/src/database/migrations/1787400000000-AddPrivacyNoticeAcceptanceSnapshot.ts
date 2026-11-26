import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPrivacyNoticeAcceptanceSnapshot1787400000000
  implements MigrationInterface
{
  name = 'AddPrivacyNoticeAcceptanceSnapshot1787400000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visits
      ADD COLUMN privacy_notice_content_hu jsonb,
      ADD COLUMN privacy_notice_content_en jsonb,
      ADD COLUMN privacy_notice_version_at timestamptz
    `);
    await queryRunner.query(`
      UPDATE guest_visits AS guest_visit
      SET privacy_notice_content_hu = privacy_notice.content_hu,
          privacy_notice_content_en = privacy_notice.content_en,
          privacy_notice_version_at = privacy_notice.updated_at
      FROM privacy_notices AS privacy_notice
      WHERE privacy_notice.id = (
        SELECT id
        FROM privacy_notices
        WHERE is_active = true
        ORDER BY id DESC
        LIMIT 1
      )
        AND guest_visit.privacy_notice_accepted_at IS NOT NULL
        AND privacy_notice.updated_at <= guest_visit.privacy_notice_accepted_at
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE guest_visits
      DROP COLUMN privacy_notice_version_at,
      DROP COLUMN privacy_notice_content_en,
      DROP COLUMN privacy_notice_content_hu
    `);
  }
}
