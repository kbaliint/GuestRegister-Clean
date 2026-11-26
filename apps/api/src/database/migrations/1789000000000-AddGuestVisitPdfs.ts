import { MigrationInterface, QueryRunner } from 'typeorm';
export class AddGuestVisitPdfs1789000000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE guest_visit_pdfs (
      guest_visit_id integer PRIMARY KEY REFERENCES guest_visits(id) ON DELETE CASCADE,
      content bytea NOT NULL,
      sha256 varchar(64) NOT NULL,
      saved_by varchar(255) NOT NULL,
      saved_at timestamptz NOT NULL DEFAULT now()
    )`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE guest_visit_pdfs');
  }
}
