import { Controller, Get } from '@nestjs/common';
import { SysApiService } from './sys-api.service';
import type { DepartmentsResponse, PersonsResponse } from './sys-api.types';

@Controller('sysapi')
export class SysApiController {
  constructor(private readonly sysApiService: SysApiService) {}

  @Get('persons')
  getPersons(): Promise<PersonsResponse> {
    return this.sysApiService.get<PersonsResponse>('/persons');
  }

  @Get('departments')
  getDepartments(): Promise<DepartmentsResponse> {
    return this.sysApiService.get<DepartmentsResponse>('/departments');
  }
}
