import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { VisitPurpose } from './entities/visit-purpose.entity';

@Injectable()
export class VisitPurposesService {
  constructor(
    @InjectRepository(VisitPurpose)
    private readonly visitPurposesRepository: Repository<VisitPurpose>,
  ) {}

  findAll(): Promise<VisitPurpose[]> {
    return this.visitPurposesRepository.find({
      order: {
        nameHu: 'ASC',
      },
    });
  }
}
