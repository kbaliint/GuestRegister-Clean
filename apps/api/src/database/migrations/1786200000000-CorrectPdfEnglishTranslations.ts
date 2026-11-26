import { MigrationInterface, QueryRunner } from 'typeorm';

type TranslationCorrection = {
  sortOrder: number;
  textEn: string;
};

const correctedTranslations: TranslationCorrection[] = [
  {
    sortOrder: 20,
    textEn:
      'Before entering the production area and after leaving it, the external contractor must use the entry card to record the entry and exit times in the Nexon time-recording system.',
  },
  {
    sortOrder: 30,
    textEn:
      'After completing work on production machinery or in its surroundings, the external contractor must remove all contamination caused by the work from the machines and the surrounding area. Particular attention must be paid to metal shavings and other metal waste, cleaning cloths, screws, welding electrodes, tools, glass and hard plastic fragments.',
  },
  {
    sortOrder: 40,
    textEn:
      'After completing the work, the external contractor must leave the production machinery and its surroundings in the same condition suitable for food production as they were before the repair.',
  },
  {
    sortOrder: 50,
    textEn:
      'The external contractor is responsible for any damage caused and for any contamination of raw materials or finished products resulting from the work.',
  },
  {
    sortOrder: 60,
    textEn:
      'The external contractor may begin maintenance work on machinery only after receiving approval from the designated escort. Starting maintenance work without permission is prohibited.',
  },
  {
    sortOrder: 70,
    textEn:
      'The external contractor must comply with all applicable occupational health and safety, accident-prevention and fire-safety regulations on the premises.',
  },
  {
    sortOrder: 80,
    textEn:
      'The external contractor acknowledges that the factory and its premises are equipped with cameras and that the work may be recorded for food-safety purposes in accordance with the GDPR.',
  },
  {
    sortOrder: 110,
    textEn:
      'Entry into processing areas is permitted only after washing hands and while wearing protective clothing, a mask and a hairnet.',
  },
  {
    sortOrder: 120,
    textEn:
      'Hair must be fully covered by the hairnet. No personal items may be worn over the protective coat.',
  },
  {
    sortOrder: 130,
    textEn:
      'Necklaces, watches, earrings, rings, artificial nails and nail decorations are prohibited in processing areas. Chewing gum is also prohibited.',
  },
  {
    sortOrder: 150,
    textEn:
      'Smoking is permitted only in designated areas. This also applies to electronic cigarettes.',
  },
  {
    sortOrder: 180,
    textEn:
      'Eggs, walnuts, hazelnuts, almonds and other nuts or seeds must not be brought onto the factory premises.',
  },
  {
    sortOrder: 210,
    textEn:
      'I declare that I do not suffer from any infectious disease, including tuberculosis, diarrhea, hepatitis, skin disease, smallpox or typhoid fever, that could endanger food safety, food quality or the health of employees. During the past three days, I have not experienced any symptoms of an infectious disease, such as vomiting, diarrhea, bloody stools, abdominal pain, fever or chills. If I notice any symptoms of an infectious disease, I will immediately report them to the person designated by NISSIN as responsible for the work.',
  },
];

export class CorrectPdfEnglishTranslations1786200000000 implements MigrationInterface {
  name = 'CorrectPdfEnglishTranslations1786200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const translation of correctedTranslations) {
      await queryRunner.query(
        'UPDATE declaration_points SET text_en = $1 WHERE usage IN ($$PDF$$, $$BOTH$$) AND sort_order = $2 AND deleted_at IS NULL',
        [translation.textEn, translation.sortOrder],
      );
    }
  }

  async down(): Promise<void> {
    // A fordítások tartalmi javítások, ezért visszaállításkor sem írjuk vissza
    // a korábbi, pontatlan szövegeket.
  }
}
