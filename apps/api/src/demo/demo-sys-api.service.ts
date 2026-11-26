import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SysApiService } from '../sys-api/sys-api.service';
import type { SysApiRequestOptions } from '../sys-api/sys-api.service';
import type { PersonsResponse } from '../sys-api/sys-api.types';
import { DemoService } from './demo.service';

// Demo only needs the host directory; no credentials or visitor lifecycle.
export class DemoSysApiService extends SysApiService {
  constructor(config: ConfigService, private readonly demo: DemoService) { super(config); }

  override async request<T = unknown>(path: string, options: SysApiRequestOptions = {}): Promise<T> {
    const method = String(options.method ?? 'GET').toUpperCase();
    if (method === 'GET' && path === '/persons') {
      const data = this.demo.read<PersonsResponse>('persons.json');
      return {
        ...data,
        PersonList: data.PersonList.map(person => ({
          ...person,
          // Fictional +00... fixture values are placeholders, not dialable phone numbers.
          Phone: /^\+0+$/.test(person.Phone?.replace(/\s/g, '') ?? '') ? '' : person.Phone,
        })),
      } as T;
    }
    if (method === 'GET' && path === '/departments') {
      return this.demo.read<T>(path.slice(1) + '.json');
    }
    throw new NotFoundException('Unsupported demo SIS endpoint');
  }
}
