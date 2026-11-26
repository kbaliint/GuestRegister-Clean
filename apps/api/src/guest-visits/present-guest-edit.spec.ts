import { BadRequestException, ConflictException, ValidationPipe } from '@nestjs/common';
import { UpdatePresentGuestDto } from './dto/update-present-guest.dto';
import { GuestVisitsService } from './guest-visits.service';
import { Repository } from 'typeorm';
import { GuestVisit } from './entities/guest-visit.entity';

describe('Present guest editing', () => {
  const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
  const metadata = { type: 'body' as const, metatype: UpdatePresentGuestDto };
  it('preserves leading zeroes and accepts the permitted identity fields', async () => {
    const body = { lastName: 'Kiss', firstName: 'Anna', companyName: 'Example', licensePlate: 'ABC-123', cardNumber: '0042' };
    await expect(pipe.transform(body, metadata)).resolves.toMatchObject(body);
  });
  it.each([undefined, null, '', '123', '12345', '12a4', 1234])('rejects invalid card code %s', async cardNumber => {
    await expect(pipe.transform({ cardNumber }, metadata)).rejects.toBeInstanceOf(BadRequestException);
  });
  it.each(['registrationStatus', 'checkedOutAt', 'signature', 'requiresParking', 'arrivalAt'])('rejects forbidden field %s', async field => {
    await expect(pipe.transform({ cardNumber: '0042', [field]: 'changed' }, metadata)).rejects.toBeInstanceOf(BadRequestException);
  });
  function setup(registrationStatus = 'COMPLETED', checkedOutAt: Date | null = null, affected = 1, licensePlate: string | null = 'ABC-123') {
    const guest = { id: 1, registrationStatus, checkedOutAt, licensePlate, cardNumber: '1234', signedAt: new Date() };
    const repository = { findOne: jest.fn().mockResolvedValue(guest), update: jest.fn().mockResolvedValue({ affected }) };
    const service = new GuestVisitsService(repository as unknown as Repository<GuestVisit>, null!, null!, null!, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    return { service, repository };
  }
  it('updates only the requested fields with an active-visit condition', async () => {
    const { service, repository } = setup();
    await service.updatePresent(1, { firstName: 'Anna', cardNumber: '0042' });
    expect(repository.update).toHaveBeenCalledWith(expect.objectContaining({ id: 1, registrationStatus: 'COMPLETED', checkedOutAt: expect.anything() }), { firstName: 'Anna', cardNumber: '0042' });
  });
  it.each(['DRAFT', 'CANCELLED'])('rejects %s visits', async status => {
    const { service, repository } = setup(status);
    await expect(service.updatePresent(1, { cardNumber: '0042' })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });
  it('rejects departed visitors', async () => {
    const { service, repository } = setup('COMPLETED', new Date());
    await expect(service.updatePresent(1, { cardNumber: '0042' })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });
  it('rejects a concurrent checkout', async () => {
    const { service } = setup('COMPLETED', null, 0);
    await expect(service.updatePresent(1, { cardNumber: '0042' })).rejects.toBeInstanceOf(ConflictException);
  });
  it('cannot add a plate to a visitor without one', async () => {
    const { service, repository } = setup('COMPLETED', null, 1, null);
    await expect(service.updatePresent(1, { cardNumber: '0042', licensePlate: 'NEW-123' })).rejects.toBeInstanceOf(ConflictException);
    expect(repository.update).not.toHaveBeenCalled();
  });
  it('allows the gatehouse to fill in a missing plate for a parking request', async () => {
    const { service, repository } = setup('COMPLETED', null, 1, null);
    repository.findOne.mockResolvedValue({ id: 1, registrationStatus: 'COMPLETED', checkedOutAt: null, licensePlate: null, cardNumber: '0042', signedAt: new Date(), requiresParking: true } as any);
    await service.updatePresent(1, { cardNumber: '0042', licensePlate: 'NEW-123' });
    expect(repository.update).toHaveBeenCalledWith(expect.anything(), { cardNumber: '0042', licensePlate: 'NEW-123' });
  });

});
