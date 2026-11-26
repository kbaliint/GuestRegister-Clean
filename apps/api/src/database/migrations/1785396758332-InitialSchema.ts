import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1785396758332 implements MigrationInterface {
  name = 'InitialSchema1785396758332';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "declaration_points" (
                "id" SERIAL NOT NULL,
                "text_hu" text NOT NULL,
                "text_en" text NOT NULL,
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_365f1a2093717e17f558175730c" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "host_departments" (
                "id" SERIAL NOT NULL,
                "name_hu" character varying(150) NOT NULL,
                "name_en" character varying(150) NOT NULL,
                "organization_code" character varying(50) NOT NULL,
                CONSTRAINT "PK_e6a44868df4941b06e9305129fa" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "visit_purposes" (
                "id" SERIAL NOT NULL,
                "name_hu" character varying(150) NOT NULL,
                "name_en" character varying(150) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "deleted_at" TIMESTAMP WITH TIME ZONE,
                CONSTRAINT "PK_68dbaad359718cbbe4cc1d4c6e0" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "guest_visits" (
                "id" SERIAL NOT NULL,
                "last_name" character varying(100) NOT NULL,
                "first_name" character varying(100) NOT NULL,
                "company_name" character varying(200) NOT NULL,
                "arrival_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "departure_at" TIMESTAMP WITH TIME ZONE,
                "phone_number" character varying(30) NOT NULL,
                "requires_workwear" boolean NOT NULL DEFAULT false,
                "requires_parking" boolean NOT NULL DEFAULT false,
                "license_plate" character varying(20),
                "requires_plant_access" boolean NOT NULL DEFAULT false,
                "signature" bytea,
                "signed_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "visit_purpose_id" integer NOT NULL,
                "host_department_id" integer NOT NULL,
                CONSTRAINT "PK_e34a5c2b1f312f21064ef1be43a" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visits"
            ADD CONSTRAINT "FK_7809e114bf4ebf508e22e5078ef" FOREIGN KEY ("visit_purpose_id") REFERENCES "visit_purposes"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visits"
            ADD CONSTRAINT "FK_515619b7faa7a7af7c3d57dbba1" FOREIGN KEY ("host_department_id") REFERENCES "host_departments"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "guest_visits" DROP CONSTRAINT "FK_515619b7faa7a7af7c3d57dbba1"
        `);
    await queryRunner.query(`
            ALTER TABLE "guest_visits" DROP CONSTRAINT "FK_7809e114bf4ebf508e22e5078ef"
        `);
    await queryRunner.query(`
            DROP TABLE "guest_visits"
        `);
    await queryRunner.query(`
            DROP TABLE "visit_purposes"
        `);
    await queryRunner.query(`
            DROP TABLE "host_departments"
        `);
    await queryRunner.query(`
            DROP TABLE "declaration_points"
        `);
  }
}
