import { MigrationInterface, QueryRunner } from 'typeorm';

const visitorDeclarationPoints = [
  {
    textHu:
      'Alulírott – mint a Nissin Foods Kft. kecskeméti élelmiszeripari üzemének látogatója – ezennel kijelentem, hogy:',
    textEn:
      'As visitor of Nissin Foods Kft at Kecskemét Factory – declare the followings:',
    sortOrder: 10,
  },
  {
    textHu:
      'Nem szenvedek semminemű fertőző betegségben (TBC, Hepatitis, fertőző bőrbetegség, himlő, tífusz), amely az élelmiszerek biztonságát és minőségét vagy a munkatársak egészségét veszélyeztetheti. Az elmúlt három napban fertőző betegség gyanúját (hányás, hasmenés, véres széklet, hasi fájdalom, láz, hidegrázás) nem tapasztaltam magamon.',
    textEn:
      'I do not have any infectious disease (TBC, Hepatitis, skin disease, vaccine pox, typhoid), which could expose the workers’ health and safety or quality of food to danger. I didn’t observe any kind of symptoms of infectious disease (vomit, diarrhoea, melaena, abdominal pain, fever, cold shiver) on myself in the last three days.',
    sortOrder: 20,
  },
  {
    textHu:
      'Az élelmiszeripari üzemre vonatkozó magatartási és higiéniai rendszabályokat maradéktalanul betartom (lásd az alábbi összefoglalót).',
    textEn:
      'I keep myself to all behaving and hygienic regulations of the factory (see below).',
    sortOrder: 30,
  },
  {
    textHu:
      'Az üzemben birtokomba jutott technológiai információkat bizalmasan kezelem. Az üzemben fényképezni szigorúan tilos!',
    textEn:
      'I handle all received technological information at the factory as confidential. I understood prohibited to take photo in factory.',
    sortOrder: 40,
  },
];

export class AddVisitorDeclarationPdfSection1787800000000
  implements MigrationInterface
{
  name = 'AddVisitorDeclarationPdfSection1787800000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TYPE public.declaration_points_section_enum RENAME TO declaration_points_section_enum_old',
    );
    await queryRunner.query(
      'CREATE TYPE public.declaration_points_section_enum AS ENUM ($$GENERAL$$, $$VISITOR_DECLARATION$$, $$GENERAL_SAFETY$$, $$CLOTHING_HYGIENE$$, $$HEALTH_DECLARATION$$)',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section TYPE public.declaration_points_section_enum USING section::text::public.declaration_points_section_enum',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section SET DEFAULT $$GENERAL$$',
    );
    await queryRunner.query(
      'DROP TYPE public.declaration_points_section_enum_old',
    );

    for (const point of visitorDeclarationPoints) {
      await queryRunner.query(
        'INSERT INTO declaration_points (text_hu, text_en, usage, section, sort_order, is_required, is_active) VALUES ($1, $2, $$PDF$$, $$VISITOR_DECLARATION$$, $3, true, true)',
        [point.textHu, point.textEn, point.sortOrder],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DELETE FROM declaration_points WHERE usage = $$PDF$$ AND section = $$VISITOR_DECLARATION$$',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section DROP DEFAULT',
    );
    await queryRunner.query(
      'ALTER TYPE public.declaration_points_section_enum RENAME TO declaration_points_section_enum_old',
    );
    await queryRunner.query(
      'CREATE TYPE public.declaration_points_section_enum AS ENUM ($$GENERAL$$, $$GENERAL_SAFETY$$, $$CLOTHING_HYGIENE$$, $$HEALTH_DECLARATION$$)',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section TYPE public.declaration_points_section_enum USING section::text::public.declaration_points_section_enum',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ALTER COLUMN section SET DEFAULT $$GENERAL$$',
    );
    await queryRunner.query(
      'DROP TYPE public.declaration_points_section_enum_old',
    );
  }
}
