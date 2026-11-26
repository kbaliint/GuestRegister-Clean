import { EmailRecipientList } from '../email-list/email-list.entity';
import 'dotenv/config';
import { GuestPdf } from '../guest-pdfs/guest-pdf.entity';

import { DataSource } from 'typeorm';

import { DeclarationPoint } from '../declaration-points/entities/declaration-point.entity';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { HostDepartment } from '../host-departments/entities/host-department.entity';
import { VisitPurpose } from '../visit-purposes/entities/visit-purpose.entity';
import { GuestVisitDeclaration } from '../guest-visit-declarations/entities/guest-visit-declaration.entity';
import { PrivacyNotice } from '../privacy-notices/entities/privacy-notice.entity';

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('A DATABASE_URL környezeti változó nincs beállítva.');
}

export default new DataSource({
  type: 'postgres',
  url: databaseUrl,

  entities: [
    EmailRecipientList,
    GuestVisit,
    GuestPdf,
    GuestVisitDeclaration,
    HostDepartment,
    VisitPurpose,
    DeclarationPoint,
    PrivacyNotice,
  ],

  migrations: [`${__dirname}/migrations/*{.ts,.js}`],

  synchronize: false,
  migrationsRun: false,
});
