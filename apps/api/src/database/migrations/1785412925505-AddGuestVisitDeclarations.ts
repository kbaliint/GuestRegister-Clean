import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddGuestVisitDeclarations1785412925505 implements MigrationInterface {
  name = 'AddGuestVisitDeclarations1785412925505';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "guest_visit_declarations" (
                "id" SERIAL NOT NULL,
                "accepted_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "guest_visit_id" integer NOT NULL,
                "declaration_point_id" integer NOT NULL,
                CONSTRAINT "UQ_bbf877ed2ab701b3c2c79f5de5d" UNIQUE ("guest_visit_id", "declaration_point_id"),
                CONSTRAINT "PK_b063566d391675c87061165d7eb" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visit_declarations"
            ADD CONSTRAINT "FK_b94130558bd8c1d32fc93c8ee25" FOREIGN KEY ("guest_visit_id") REFERENCES "guest_visits"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visit_declarations"
            ADD CONSTRAINT "FK_84a2d3808c94e47c8c3713c7004" FOREIGN KEY ("declaration_point_id") REFERENCES "declaration_points"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "guest_visit_declarations" DROP CONSTRAINT "FK_84a2d3808c94e47c8c3713c7004"
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visit_declarations" DROP CONSTRAINT "FK_b94130558bd8c1d32fc93c8ee25"
        `);
    await queryRunner.query(`
            DROP TABLE "guest_visit_declarations"
        `);
  }
}
