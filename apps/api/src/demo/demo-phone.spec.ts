import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DemoService } from './demo.service';
import { DemoSysApiService } from './demo-sys-api.service';
import { CreateGuestVisitsDto } from '../guest-visits/dto/create-guest-visits.dto';
import type { PersonsResponse } from '../sys-api/sys-api.types';

const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
const metadata = { type: 'body' as const, metatype: CreateGuestVisitsDto };
const base = {
  names: ['Demo Visitor'], companyName: 'Demo', arrivalAt: '2026-10-14T10:00:00Z',
  visitPurposeId: 1, hostDepartmentId: 1, requiresWorkwear: false,
  requiresParking: false, requiresPlantAccess: false, requiresVisitorCorridor: false,
};

describe('demo host phone registration', () => {
  const config = new ConfigService({ DEMO_MODE: 'true' });
  const demo = new DemoService(config);
  const service = new DemoSysApiService(config, demo);
  it('accepts every demo host through the same bulk DTO used by the UI', async () => {
    const { PersonList } = await service.get<PersonsResponse>('/persons');
    for (const person of PersonList) {
      expect(person.Phone).toBe('');
      await expect(pipe.transform({ ...base, phoneNumber: person.Phone, hostPersonId: person.ID, hostPersonName: person.Name }, metadata)).resolves.toMatchObject({ phoneNumber: '' });
    }
    expect(demo.read<PersonsResponse>('persons.json').PersonList[0].Phone).toBe('+00 000 000 0000');
  });
  it('keeps real phone numbers and still rejects other invalid input', async () => {
    const read = jest.spyOn(demo, 'read').mockReturnValue({ PersonList: [{ ID: 1, Name: 'Demo', DepID: 1, Phone: '+36 30 123 4567' }] });
    try {
      expect((await service.get<PersonsResponse>('/persons')).PersonList[0].Phone).toBe('+36 30 123 4567');
    } finally { read.mockRestore(); }
    await expect(pipe.transform({ ...base, phoneNumber: '+00 000 000 0000' }, metadata)).rejects.toBeInstanceOf(BadRequestException);
  });
});
