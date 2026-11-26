import { Controller, Get } from '@nestjs/common';

import { HostDepartment } from './entities/host-department.entity';
import { HostDepartmentsService } from './host-departments.service';

@Controller('host-departments')
export class HostDepartmentsController {
  constructor(
    private readonly hostDepartmentsService: HostDepartmentsService,
  ) {}

  @Get()
  findAll(): Promise<HostDepartment[]> {
    return this.hostDepartmentsService.findAll();
  }
}
