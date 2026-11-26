import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { DeclarationPoint } from './entities/declaration-point.entity';
import { DeclarationPointsController } from './declaration-points.controller';
import { DeclarationPointsService } from './declaration-points.service';

@Module({
  imports: [TypeOrmModule.forFeature([DeclarationPoint])],
  controllers: [DeclarationPointsController],
  providers: [DeclarationPointsService],
})
export class DeclarationPointsModule {}
