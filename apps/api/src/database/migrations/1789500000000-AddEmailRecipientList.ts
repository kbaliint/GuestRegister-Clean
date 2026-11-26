import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEmailRecipientList1789500000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE email_recipient_list (id integer PRIMARY KEY CHECK (id = 1), addresses text NOT NULL DEFAULT '')`,
    );
    await queryRunner.query(`INSERT INTO email_recipient_list (id) VALUES (1)`);
  }
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE email_recipient_list');
  }
}
