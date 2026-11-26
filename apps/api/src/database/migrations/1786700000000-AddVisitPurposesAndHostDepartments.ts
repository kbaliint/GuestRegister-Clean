import { MigrationInterface, QueryRunner } from 'typeorm';

interface HostDepartmentSeed {
  nameHu: string;
  nameEn: string;
  organizationCode: string;
}

const hostDepartments: HostDepartmentSeed[] = [
  { nameHu: 'IT', nameEn: 'IT', organizationCode: 'IT' },
  { nameHu: 'HR', nameEn: 'HR', organizationCode: 'HR' },
  { nameHu: 'Pénzügy', nameEn: 'Finance', organizationCode: 'FINANCE' },
  { nameHu: 'GA', nameEn: 'GA', organizationCode: 'GA' },
  { nameHu: 'SCM', nameEn: 'SCM', organizationCode: 'SCM' },
  { nameHu: 'Raktár', nameEn: 'Warehouse', organizationCode: 'WAREHOUSE' },
  { nameHu: 'Sales', nameEn: 'Sales', organizationCode: 'SALES' },
  {
    nameHu: 'Igazgató - gyártás',
    nameEn: 'Director - Manufacturing',
    organizationCode: 'DIRECTOR_MANUFACTURING',
  },
  {
    nameHu: 'Igazgató - pénzügy',
    nameEn: 'Director - Finance',
    organizationCode: 'DIRECTOR_FINANCE',
  },
  {
    nameHu: 'Karbantartás',
    nameEn: 'Maintenance',
    organizationCode: 'MAINTENANCE',
  },
  {
    nameHu: 'Termelés',
    nameEn: 'Production',
    organizationCode: 'PRODUCTION',
  },
  {
    nameHu: 'Termelés Indirekt',
    nameEn: 'Indirect Production',
    organizationCode: 'INDIRECT_PRODUCTION',
  },
  {
    nameHu: 'Anyaggazdálkodás',
    nameEn: 'Materials Management',
    organizationCode: 'MATERIALS_MANAGEMENT',
  },
  { nameHu: 'QC labor', nameEn: 'QC Laboratory', organizationCode: 'QC_LAB' },
  {
    nameHu: 'QC takarítás',
    nameEn: 'QC Cleaning',
    organizationCode: 'QC_CLEANING',
  },
  {
    nameHu: 'Igazgató - R&D',
    nameEn: 'Director - R&D',
    organizationCode: 'DIRECTOR_RD',
  },
  { nameHu: 'QA/QC', nameEn: 'QA/QC', organizationCode: 'QA_QC' },
  { nameHu: 'R&D', nameEn: 'R&D', organizationCode: 'RD' },
  {
    nameHu: 'Beszerzés',
    nameEn: 'Purchasing',
    organizationCode: 'PURCHASING',
  },
  { nameHu: 'Telephely', nameEn: 'Site', organizationCode: 'SITE' },
  {
    nameHu: 'Provim Kft.',
    nameEn: 'Provim Kft.',
    organizationCode: 'PROVIM',
  },
  { nameHu: 'Securitas', nameEn: 'Securitas', organizationCode: 'SECURITAS' },
  {
    nameHu: 'Dolnau Kft.',
    nameEn: 'Dolnau Kft.',
    organizationCode: 'DOLNAU',
  },
  {
    nameHu: 'Trenkwalder',
    nameEn: 'Trenkwalder',
    organizationCode: 'TRENKWALDER',
  },
  { nameHu: 'Future FM', nameEn: 'Future FM', organizationCode: 'FUTURE_FM' },
  { nameHu: 'Kaizen', nameEn: 'Kaizen', organizationCode: 'KAIZEN' },
  { nameHu: 'Humánia', nameEn: 'Humánia', organizationCode: 'HUMANIA' },
  { nameHu: 'Viapan', nameEn: 'Viapan', organizationCode: 'VIAPAN' },
  {
    nameHu: 'Taképszolg Kft.',
    nameEn: 'Taképszolg Kft.',
    organizationCode: 'TAKEPSZOLG',
  },
  {
    nameHu: 'Igazgató - Kaizen/Investment',
    nameEn: 'Director - Kaizen/Investment',
    organizationCode: 'DIRECTOR_KAIZEN_INVESTMENT',
  },
  {
    nameHu: 'Prohumán Zrt.',
    nameEn: 'Prohumán Zrt.',
    organizationCode: 'PROHUMAN',
  },
  {
    nameHu: 'Sustainability',
    nameEn: 'Sustainability',
    organizationCode: 'SUSTAINABILITY',
  },
  {
    nameHu: 'Projekt osztály',
    nameEn: 'Project Department',
    organizationCode: 'PROJECT_DEPARTMENT',
  },
  {
    nameHu: 'PCB Project Kft.',
    nameEn: 'PCB Project Kft.',
    organizationCode: 'PCB_PROJECT',
  },
  {
    nameHu: 'Hungeclipse',
    nameEn: 'Hungeclipse',
    organizationCode: 'HUNGECLIPSE',
  },
  {
    nameHu: 'Munkavédelem',
    nameEn: 'Occupational Safety',
    organizationCode: 'OCCUPATIONAL_SAFETY',
  },
  {
    nameHu: 'Montivíz Zrt.',
    nameEn: 'Montivíz Zrt.',
    organizationCode: 'MONTIVIZ',
  },
];

export class AddVisitPurposesAndHostDepartments1786700000000 implements MigrationInterface {
  name = 'AddVisitPurposesAndHostDepartments1786700000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        INSERT INTO visit_purposes (name_hu, name_en)
        SELECT $1::varchar, $2::varchar
        WHERE NOT EXISTS (
          SELECT 1
          FROM visit_purposes
          WHERE lower(name_hu) = lower($1::varchar) OR lower(name_en) = lower($2::varchar)
        )
      `,
      ['Külső partner munkavégzés', 'External worker'],
    );

    for (const department of hostDepartments) {
      await queryRunner.query(
        `
          INSERT INTO host_departments (name_hu, name_en, organization_code)
          SELECT $1::varchar, $2::varchar, $3::varchar
          WHERE NOT EXISTS (
            SELECT 1
            FROM host_departments
            WHERE organization_code = $3::varchar
              OR lower(name_hu) = lower($1::varchar)
          )
        `,
        [department.nameHu, department.nameEn, department.organizationCode],
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `
        DELETE FROM visit_purposes
        WHERE name_hu = $1 AND name_en = $2
          AND NOT EXISTS (
            SELECT 1
            FROM guest_visits
            WHERE guest_visits.visit_purpose_id = visit_purposes.id
          )
      `,
      ['Külső partner munkavégzés', 'External worker'],
    );

    await queryRunner.query(
      `
        DELETE FROM host_departments
        WHERE organization_code = ANY($1::varchar[])
          AND NOT EXISTS (
            SELECT 1
            FROM guest_visits
            WHERE guest_visits.host_department_id = host_departments.id
          )
      `,
      [hostDepartments.map((department) => department.organizationCode)],
    );
  }
}
