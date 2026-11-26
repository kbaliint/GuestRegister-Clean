import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DeclarationPoint } from '../declaration-points/entities/declaration-point.entity';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { PrivacyNoticesModule } from '../privacy-notices/privacy-notices.module';
import { GuestVisitDeclaration } from './entities/guest-visit-declaration.entity';
import { GuestVisitDeclarationsController } from './guest-visit-declarations.controller';
import { GuestVisitDeclarationsService } from './guest-visit-declarations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      GuestVisitDeclaration,
      GuestVisit,
      DeclarationPoint,
    ]),
    PrivacyNoticesModule,
  ],
  controllers: [GuestVisitDeclarationsController],
  providers: [GuestVisitDeclarationsService],
})
export class GuestVisitDeclarationsModule {}
