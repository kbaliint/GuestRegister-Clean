import { Controller, Get } from '@nestjs/common';

import { VisitPurpose } from './entities/visit-purpose.entity';
import { VisitPurposesService } from './visit-purposes.service';

@Controller('visit-purposes')
export class VisitPurposesController {
  constructor(private readonly visitPurposesService: VisitPurposesService) {}

  @Get()
  findAll(): Promise<VisitPurpose[]> {
    return this.visitPurposesService.findAll();
  }
}
