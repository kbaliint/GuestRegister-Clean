import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Repository } from 'typeorm';
import { GuestPdf } from './guest-pdf.entity';
import { GuestPdfsService } from './guest-pdfs.service';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';

describe('PDF archive', () => {
  const original = Buffer.from('%PDF-1.4\nOriginal signed document\n%%EOF');
  const changed = Buffer.from('%PDF-1.4\nChanged document\n%%EOF');
  let service: GuestPdfsService;
  let stored: Partial<GuestPdf> | undefined;
  let pending: Partial<GuestPdf>;
  let visit: Partial<GuestVisit> | null;
  let builder: Record<string, jest.Mock>;

  beforeEach(() => {
    stored = undefined;
    visit = {
      id: 1,
      signedAt: new Date(),
      registrationStatus: 'COMPLETED' as GuestVisit['registrationStatus'],
    };
    builder = {
      insert: jest.fn().mockReturnThis(),
      into: jest.fn().mockReturnThis(),
      values: jest.fn().mockImplementation((value) => {
        pending = value;
        return builder;
      }),
      orIgnore: jest.fn().mockReturnThis(),
      execute: jest.fn().mockImplementation(async () => {
        stored ??= { ...pending, savedAt: new Date() };
      }),
    };
    const pdfs = {
      createQueryBuilder: () => builder,
      findOneOrFail: async () => stored,
      findOne: async () => stored,
      findOneBy: async () => stored,
    } as unknown as Repository<GuestPdf>;
    service = new GuestPdfsService(pdfs, {
      findOne: async () => visit,
    } as unknown as Repository<GuestVisit>);
  });
  it('stores the file with its operator and returns identical bytes', async () => {
    expect(await service.save(1, original, 'operator')).toEqual(original);
    expect(await service.get(1)).toEqual(original);
    expect(stored?.savedBy).toBe('operator');
    expect(stored?.sha256).toHaveLength(64);
    expect((await service.info(1)).savedAt).toBeInstanceOf(Date);
  });
  it('preserves the first PDF on retries with modified content', async () => {
    await service.save(1, original, 'operator');
    expect(await service.save(1, changed, 'operator')).toEqual(original);
    expect(builder.orIgnore).toHaveBeenCalledTimes(2);
  });
  it('does not disclose an existing PDF to a different uploading operator', async () => {
    await service.save(1, original, 'first');
    await expect(service.save(1, changed, 'second')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(await service.get(1)).toEqual(original);
  });
  it('reports missing historical PDF without generating a replacement', async () => {
    expect(await service.info(1)).toEqual({ savedAt: null });
    await expect(service.get(1)).rejects.toBeInstanceOf(NotFoundException);
  });
  it.each([
    ['non-PDF', Buffer.from('not pdf')],
    ['truncated', Buffer.from('%PDF-1.4\ntruncated')],
    ['oversized', Buffer.alloc(10 * 1024 * 1024 + 1)],
  ] as const)('rejects %s files', async (_name, value) => {
    await expect(service.save(1, value, 'operator')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(builder.execute).not.toHaveBeenCalled();
  });
  it.each(['DRAFT', 'CANCELLED'])('rejects %s visits', async (status) => {
    visit!.registrationStatus = status as GuestVisit['registrationStatus'];
    await expect(service.save(1, original, 'operator')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(builder.execute).not.toHaveBeenCalled();
  });
  it('rejects unsigned completed visits', async () => {
    visit!.signedAt = null;
    await expect(service.save(1, original, 'operator')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });
  it('rejects nonexistent visits', async () => {
    visit = null;
    await expect(service.save(1, original, 'operator')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
