import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitHostPerson1789100000000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE guest_visits ADD COLUMN host_person_name varchar(200)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE guest_visits DROP COLUMN host_person_name');
  }
}
