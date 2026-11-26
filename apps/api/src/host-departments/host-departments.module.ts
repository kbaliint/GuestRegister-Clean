import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { HostDepartment } from './entities/host-department.entity';
import { HostDepartmentsController } from './host-departments.controller';
import { HostDepartmentsService } from './host-departments.service';

@Module({
  imports: [TypeOrmModule.forFeature([HostDepartment])],
  controllers: [HostDepartmentsController],
  providers: [HostDepartmentsService],
})
export class HostDepartmentsModule {}
