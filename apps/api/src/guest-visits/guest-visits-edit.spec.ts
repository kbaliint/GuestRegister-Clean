import { BadRequestException, ConflictException, ValidationPipe } from '@nestjs/common';
import { Repository } from 'typeorm';
import { UpdateGuestIdentityDto } from './dto/update-guest-identity.dto';
import { UpdateGuestVisitDto } from './dto/update-guest-visit.dto';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitsService } from './guest-visits.service';
import { GuestVisitRegistrationStatus as Status } from './enums/guest-visit-registration-status.enum';

describe('Guest visit editing', () => {
  const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

  it('accepts names and company at the gatehouse', async () => {
    const data = { lastName: 'Kiss', firstName: 'Anna', companyName: 'Example' };
    await expect(pipe.transform(data, { type: 'body', metatype: UpdateGuestIdentityDto })).resolves.toMatchObject(data);
  });

  it.each(['ABC-123', null])('saves the gatehouse license plate change to %s', async (licensePlate) => {
    const guest = { id: 1, registrationStatus: Status.Draft, licensePlate: 'OLD-123' } as GuestVisit;
    const repository = { findOne: jest.fn().mockResolvedValue(guest), save: jest.fn().mockImplementation(async (value) => value) };
    const service = new GuestVisitsService(repository as unknown as Repository<GuestVisit>, null!, null!, null!, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    const dto = await pipe.transform({ licensePlate }, { type: 'body', metatype: UpdateGuestIdentityDto });
    await expect(service.update(1, dto)).resolves.toMatchObject({ licensePlate, registrationStatus: Status.Draft });
    expect(repository.save).toHaveBeenCalledWith(expect.objectContaining({ licensePlate }));
  });

  it('rejects gatehouse license plates longer than 20 characters', async () => {
    await expect(pipe.transform({ licensePlate: 'A'.repeat(21) }, { type: 'body', metatype: UpdateGuestIdentityDto })).rejects.toBeInstanceOf(BadRequestException);
  });

  it.each(['phoneNumber', 'arrivalAt', 'visitPurposeId', 'requiresParking', 'registrationStatus'])(
    'rejects gatehouse changes to %s', async (field) => {
      await expect(pipe.transform({ [field]: 'changed' }, { type: 'body', metatype: UpdateGuestIdentityDto })).rejects.toBeInstanceOf(BadRequestException);
    },
  );

  it.each([Status.Draft, Status.Completed, Status.Cancelled])('allows admin changes for %s visits, including clearing departure', async (registrationStatus) => {
    const guest = { id: 1, registrationStatus, departureAt: new Date(), phoneNumber: '+36301234567' } as GuestVisit;
    const repository = { findOne: jest.fn().mockResolvedValue(guest), save: jest.fn().mockImplementation(async (value) => value) };
    const service = new GuestVisitsService(repository as unknown as Repository<GuestVisit>, null!, null!, null!, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    const dto = await pipe.transform({ phoneNumber: '+36307654321', departureAt: null, licensePlate: null }, { type: 'body', metatype: UpdateGuestVisitDto });
    await expect(service.update(1, dto, true)).resolves.toMatchObject({ phoneNumber: '+36307654321', departureAt: null, licensePlate: null, registrationStatus });
  });

  it('keeps the gatehouse draft restriction', async () => {
    const repository = { findOne: jest.fn().mockResolvedValue({ id: 1, registrationStatus: Status.Completed }), save: jest.fn() };
    const service = new GuestVisitsService(repository as unknown as Repository<GuestVisit>, null!, null!, null!, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    await expect(service.update(1, { firstName: 'Anna' })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.save).not.toHaveBeenCalled();
  });
});
