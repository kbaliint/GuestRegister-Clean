import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { UpdateSignatureDto } from './dto/update-signature.dto';
import { GuestVisitsService } from './guest-visits.service';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitRegistrationStatus } from './enums/guest-visit-registration-status.enum';
import { Repository } from 'typeorm';

const signature = 'data:image/png;base64,iVBORw0KGgo=';
const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });

describe('Check-in card number', () => {
  it.each([undefined, '', '123', '12345', '12a4', ' 1234', 1234])('rejects invalid card number %s', async cardNumber => {
    await expect(pipe.transform({ signature, cardNumber }, { type: 'body', metatype: UpdateSignatureDto })).rejects.toBeInstanceOf(BadRequestException);
  });
  it('preserves leading zeroes during validation', async () => {
    const dto = await pipe.transform({ signature, cardNumber: '0042' }, { type: 'body', metatype: UpdateSignatureDto });
    expect(dto.cardNumber).toBe('0042');
  });
  it('saves card number together with the completed registration', async () => {
    const guest = { id: 1, registrationStatus: GuestVisitRegistrationStatus.Draft, privacyNoticeAcceptedAt: new Date() } as GuestVisit;
    const save = jest.fn().mockImplementation(async value => value);
    const service = new GuestVisitsService(
      { findOne: async () => guest, save } as unknown as Repository<GuestVisit>,
      null!, null!, { find: async () => [] } as any, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any,
    );
    const result = await service.updateSignature(1, { signature, cardNumber: '0042' });
    expect(result.cardNumber).toBe('0042');
    expect(result.registrationStatus).toBe(GuestVisitRegistrationStatus.Completed);
    expect(save).toHaveBeenCalledTimes(1);
  });
  it('does not complete the registration when SIS creation fails', async () => {
    const guest = { id: 1, registrationStatus: GuestVisitRegistrationStatus.Draft, privacyNoticeAcceptedAt: new Date() } as GuestVisit;
    const save = jest.fn();
    const service = new GuestVisitsService({ findOne: async () => guest, save } as any, null!, null!, { find: async () => [] } as any, null!, { ensureCreated: jest.fn().mockRejectedValue(new Error('SIS unavailable')) } as any);
    await expect(service.updateSignature(1, { signature, cardNumber: '0042' })).rejects.toThrow('SIS unavailable');
    expect(save).not.toHaveBeenCalled();
    expect(guest.registrationStatus).toBe(GuestVisitRegistrationStatus.Draft);
  });

});
