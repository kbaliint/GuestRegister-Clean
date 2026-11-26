import { MigrationInterface, QueryRunner } from 'typeorm';
export class AddWeeklyReportRuns1789600000000 implements MigrationInterface {
  async up(runner: QueryRunner): Promise<void> {
    await runner.query(`CREATE TABLE weekly_report_runs (
      week_start date PRIMARY KEY,
      status varchar(16) NOT NULL CHECK (status IN ('sending', 'sent', 'partial', 'failed')),
      started_at timestamptz NOT NULL DEFAULT now(),
      finished_at timestamptz
    )`);
  }
  async down(runner: QueryRunner): Promise<void> {
    await runner.query('DROP TABLE weekly_report_runs');
  }
}
