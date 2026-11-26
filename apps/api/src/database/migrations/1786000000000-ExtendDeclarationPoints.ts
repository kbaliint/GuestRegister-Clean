import { MigrationInterface, QueryRunner } from 'typeorm';

interface SeedPoint {
  textHu: string;
  textEn: string;
  section: 'GENERAL_SAFETY' | 'CLOTHING_HYGIENE' | 'HEALTH_DECLARATION';
  sortOrder: number;
}

const pdfPoints: SeedPoint[] = [
  {
    textHu:
      'Az üzem területén a hivatalos kísérő általános és a biztonságra vonatkozó utasításait be kell tartani.',
    textEn:
      'All general and safety instructions given by the official escort in the production area must be followed.',
    section: 'GENERAL_SAFETY',
    sortOrder: 10,
  },
  {
    textHu:
      'Az üzembe történő belépés előtt (és kilépés után) a külső vállalkozónak a Belépő kártyával regisztrálni kell a belépés (ill. kilépés) idejét a Nexon időnyilvántartó rendszerben.',
    textEn:
      'Before entering the production area and after leaving it, the external contractor must use the entry card to record the entry and exit times in the Nexon time-recording system.',
    section: 'GENERAL_SAFETY',
    sortOrder: 20,
  },
  {
    textHu:
      'Külső munkavállaló a termelő gépeken vagy azok környezetében történő munkavégzés után köteles a munkavégzése során keletkezett szennyeződéseket a gépekről, illetve azok környezetéből eltávolítani. Különös tekintettel kell lenni a fémforgácsokra, illetve fémes hulladékokra, géprongyra, csavarokra, hegesztő elektródákra, szerszámokra, üveg és kemény műanyag darabokra.',
    textEn:
      'After completing work on production machinery or in its surroundings, the external contractor must remove all contamination caused by the work from the machines and the surrounding area. Particular attention must be paid to metal shavings and other metal waste, cleaning cloths, screws, welding electrodes, tools, glass and hard plastic fragments.',
    section: 'GENERAL_SAFETY',
    sortOrder: 30,
  },
  {
    textHu:
      'A termelő gépeket, illetve azok környezetét ismét élelmiszertermelésre alkalmas állapotban kell, hogy hagyja a külső munkavállaló a munkavégzés befejezése után, mint az volt javítás előtt.',
    textEn:
      'After completing the work, the external contractor must leave the production machinery and its surroundings in the same condition suitable for food production as they were before the repair.',
    section: 'GENERAL_SAFETY',
    sortOrder: 40,
  },
  {
    textHu:
      'A külső munkavállaló az általa esetleg okozott bármilyen rongálásért, élelmiszer alapanyag és késztermék szennyeződéséért felelősséggel tartozik.',
    textEn:
      'The external contractor is responsible for any damage caused and for any contamination of raw materials or finished products resulting from the work.',
    section: 'GENERAL_SAFETY',
    sortOrder: 50,
  },
  {
    textHu:
      'A külső munkavállaló a hivatalos kísérő jóváhagyásával kezdheti meg a gépeken a karbantartási munkát, engedély nélkül a karbantartást elkezdeni tilos!',
    textEn:
      'The external contractor may begin maintenance work on machinery only after receiving approval from the designated escort. Starting maintenance work without permission is prohibited.',
    section: 'GENERAL_SAFETY',
    sortOrder: 60,
  },
  {
    textHu:
      'A külső munkavállaló az üzem területén az érvényes munkavédelmi, balesetvédelmi és tűzvédelmi szabályokat köteles betartani.',
    textEn:
      'The external contractor must comply with all applicable occupational health and safety, accident-prevention and fire-safety regulations on the premises.',
    section: 'GENERAL_SAFETY',
    sortOrder: 70,
  },
  {
    textHu:
      'A külső munkavállaló tudomásul veszi, hogy az üzem és a telephely kamerákkal felszerelt, munkavégzésről felvétel készülhet élelmiszerbiztonsági szempontok miatt, a GDPR szabályozásnak megfelelően.',
    textEn:
      'The external contractor acknowledges that the factory and its premises are equipped with cameras and that the work may be recorded for food-safety purposes in accordance with the GDPR.',
    section: 'GENERAL_SAFETY',
    sortOrder: 80,
  },
  {
    textHu:
      'Technológiai helységekbe csak védőruha, maszk és hajháló viselése esetén, illetve kézmosás után lehet belépni.',
    textEn:
      'Entry into processing areas is permitted only after washing hands and while wearing protective clothing, a mask and a hairnet.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 110,
  },
  {
    textHu:
      'A hajat teljes mértékben a hajháló alá kell helyezni. A köpeny felett személyes holmit viselni tilos.',
    textEn:
      'Hair must be fully covered by the hairnet. No personal items may be worn over the protective coat.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 120,
  },
  {
    textHu:
      'A technológiai helyiségekben nyakláncot, órát, fülbevalót, gyűrűt, műkörmöt és köröm díszítést viselni, rágógumit rágni tilos.',
    textEn:
      'Necklaces, watches, earrings, rings, artificial nails and nail decorations are prohibited in processing areas. Chewing gum is also prohibited.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 130,
  },
  {
    textHu: 'Az alapanyagokat és késztermékeket fogdosni, kóstolgatni tilos.',
    textEn:
      'Touching or tasting raw materials and finished products is prohibited.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 140,
  },
  {
    textHu:
      'Dohányozni csak a kijelölt helyen lehet, amely vonatkozik az elektromos cigarettára is.',
    textEn:
      'Smoking is permitted only in designated areas. This also applies to electronic cigarettes.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 150,
  },
  {
    textHu: 'Szemetet csak a kijelölt szemétgyűjtőbe lehet dobni.',
    textEn: 'Waste must be disposed of only in designated waste bins.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 160,
  },
  {
    textHu:
      'A külső munkavállaló csak a részére kijelölt területen tartózkodhat.',
    textEn:
      'The external contractor may remain only in the area designated for them.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 170,
  },
  {
    textHu:
      'Tilos az üzem területére tojást, diót, mogyorót, mandulát és egyéb csonthéjas magvat behozni.',
    textEn:
      'Eggs, walnuts, hazelnuts, almonds and other nuts or seeds must not be brought onto the factory premises.',
    section: 'CLOTHING_HYGIENE',
    sortOrder: 180,
  },
  {
    textHu:
      'Kijelentem, hogy nem szenvedek semminemű fertőző betegségben (TBC, hasmenés, Hepatitis, bőrbetegség, himlő, tífusz), amely az élelmiszerek biztonságát és minőségét vagy a munkatársak egészségét veszélyeztetheti. Az elmúlt három napban fertőző betegség gyanúját (hányás, hasmenés, véres széklet, hasi fájdalom, láz, hidegrázás) nem tapasztaltam magamon. Amennyiben fertőző betegség gyanúját észlelem magamon, azonnal jelentem a Nissin részéről rendelt munkáért felelős személynek.',
    textEn:
      'I declare that I do not suffer from any infectious disease, including tuberculosis, diarrhea, hepatitis, skin disease, smallpox or typhoid fever, that could endanger food safety, food quality or the health of employees. During the past three days, I have not experienced any symptoms of an infectious disease, such as vomiting, diarrhea, bloody stools, abdominal pain, fever or chills. If I notice any symptoms of an infectious disease, I will immediately report them to the person designated by NISSIN as responsible for the work.',
    section: 'HEALTH_DECLARATION',
    sortOrder: 210,
  },
];

export class ExtendDeclarationPoints1786000000000 implements MigrationInterface {
  name = 'ExtendDeclarationPoints1786000000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'CREATE TYPE public.declaration_points_usage_enum AS ENUM ($$DECLARATION$$, $$PDF$$, $$BOTH$$)',
    );
    await queryRunner.query(
      'CREATE TYPE public.declaration_points_section_enum AS ENUM ($$GENERAL$$, $$GENERAL_SAFETY$$, $$CLOTHING_HYGIENE$$, $$HEALTH_DECLARATION$$)',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ADD COLUMN usage public.declaration_points_usage_enum NOT NULL DEFAULT $$DECLARATION$$',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ADD COLUMN section public.declaration_points_section_enum NOT NULL DEFAULT $$GENERAL$$',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ADD COLUMN sort_order integer NOT NULL DEFAULT 0',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ADD COLUMN is_required boolean NOT NULL DEFAULT true',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points ADD COLUMN is_active boolean NOT NULL DEFAULT true',
    );
    await queryRunner.query(
      'UPDATE declaration_points SET sort_order = id * 10',
    );

    for (const point of pdfPoints) {
      await queryRunner.query(
        'INSERT INTO declaration_points (text_hu, text_en, usage, section, sort_order, is_required, is_active) VALUES ($1, $2, $$PDF$$, $3, $4, true, true)',
        [point.textHu, point.textEn, point.section, point.sortOrder],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'DELETE FROM declaration_points WHERE usage = $$PDF$$ AND section IN ($$GENERAL_SAFETY$$, $$CLOTHING_HYGIENE$$, $$HEALTH_DECLARATION$$)',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points DROP COLUMN is_active',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points DROP COLUMN is_required',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points DROP COLUMN sort_order',
    );
    await queryRunner.query(
      'ALTER TABLE declaration_points DROP COLUMN section',
    );
    await queryRunner.query('ALTER TABLE declaration_points DROP COLUMN usage');
    await queryRunner.query('DROP TYPE public.declaration_points_section_enum');
    await queryRunner.query('DROP TYPE public.declaration_points_usage_enum');
  }
}
