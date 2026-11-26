import { SysApiModule } from '../sys-api/sys-api.module';
import { SisVisitorService } from './sis-visitor.service';
import { GuestCheckoutScheduler } from './guest-checkout.scheduler';
import { GuestPdfsModule } from '../guest-pdfs/guest-pdfs.module';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DeclarationPoint } from '../declaration-points/entities/declaration-point.entity';
import { HostDepartment } from '../host-departments/entities/host-department.entity';
import { VisitPurpose } from '../visit-purposes/entities/visit-purpose.entity';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitsController } from './guest-visits.controller';
import { GuestVisitsService } from './guest-visits.service';
import { GuestVisitDeclaration } from '../guest-visit-declarations/entities/guest-visit-declaration.entity';

@Module({
  imports: [
    GuestPdfsModule,
    SysApiModule,
    TypeOrmModule.forFeature([
      GuestVisit,
      HostDepartment,
      VisitPurpose,
      DeclarationPoint,
      GuestVisitDeclaration,
    ]),
  ],
  controllers: [GuestVisitsController],
  providers: [GuestVisitsService, GuestCheckoutScheduler, SisVisitorService],
})
export class GuestVisitsModule {}
