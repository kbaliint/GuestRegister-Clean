import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { VisitPurpose } from './entities/visit-purpose.entity';
import { VisitPurposesController } from './visit-purposes.controller';
import { VisitPurposesService } from './visit-purposes.service';

@Module({
  imports: [TypeOrmModule.forFeature([VisitPurpose])],
  controllers: [VisitPurposesController],
  providers: [VisitPurposesService],
})
export class VisitPurposesModule {}
