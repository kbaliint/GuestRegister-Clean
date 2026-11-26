import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { HostDepartment } from './entities/host-department.entity';

@Injectable()
export class HostDepartmentsService {
  constructor(
    @InjectRepository(HostDepartment)
    private readonly hostDepartmentsRepository: Repository<HostDepartment>,
  ) {}

  findAll(): Promise<HostDepartment[]> {
    return this.hostDepartmentsRepository.find({
      order: {
        nameHu: 'ASC',
      },
    });
  }
}
