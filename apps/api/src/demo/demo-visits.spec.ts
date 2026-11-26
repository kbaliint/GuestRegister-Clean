import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GuestVisitsService } from '../guest-visits/guest-visits.service';
import { UpdateSignatureDto } from '../guest-visits/dto/update-signature.dto';
import { UpdatePresentGuestDto } from '../guest-visits/dto/update-present-guest.dto';

const signature = 'data:image/png;base64,iVBORw0KGgo=';
describe('card-free demo visits', () => {
  const originalMode = process.env.DEMO_MODE;
  beforeEach(() => { process.env.DEMO_MODE = 'true'; });
  afterEach(() => {
    if (originalMode === undefined) delete process.env.DEMO_MODE;
    else process.env.DEMO_MODE = originalMode;
  });
  const pipe = new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true });
  it('accepts signature and present-guest edits without a card, but still validates the signature', async () => {
    await expect(pipe.transform({ signature }, { type: 'body', metatype: UpdateSignatureDto })).resolves.toMatchObject({ signature });
    await expect(pipe.transform({ firstName: 'Demo' }, { type: 'body', metatype: UpdatePresentGuestDto })).resolves.toMatchObject({ firstName: 'Demo' });
    await expect(pipe.transform({}, { type: 'body', metatype: UpdateSignatureDto })).rejects.toBeInstanceOf(BadRequestException);
  });
  it('completes, edits and checks out a visit without calling SIS', async () => {
    const guest = { id: 1, registrationStatus: 'DRAFT', privacyNoticeAcceptedAt: new Date(), checkedOutAt: null, cardNumber: null };
    const repository = { findOne: jest.fn().mockResolvedValue(guest), save: jest.fn(async value => value), update: jest.fn().mockResolvedValue({ affected: 1 }) };
    const sis = { ensureCreated: jest.fn(), ensureDeleted: jest.fn() };
    const service = new GuestVisitsService(repository as any, null!, null!, { find: async () => [] } as any, null!, sis as any, new ConfigService({ DEMO_MODE: 'true' }));
    const result = await service.updateSignature(1, { signature } as UpdateSignatureDto);
    expect(result.registrationStatus).toBe('COMPLETED');
    expect(result.cardNumber).toBeNull();
    await service.updatePresent(1, { firstName: 'Demo' } as UpdatePresentGuestDto);
    expect(repository.update).toHaveBeenCalledWith(expect.anything(), { firstName: 'Demo' });
    await service.checkOut(1);
    expect(repository.update).toHaveBeenLastCalledWith(expect.anything(), { checkedOutAt: expect.any(Date) });
    expect(sis.ensureCreated).not.toHaveBeenCalled();
    expect(sis.ensureDeleted).not.toHaveBeenCalled();
  });
});
