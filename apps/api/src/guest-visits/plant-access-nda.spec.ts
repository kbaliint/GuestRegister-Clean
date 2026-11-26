import { ConflictException } from '@nestjs/common';
import { GuestVisitsService } from './guest-visits.service';
import { DeclarationPointUsage } from '../declaration-points/enums/declaration-point-usage.enum';

describe('Plant access NDA in PDF', () => {
  it.each([
    [true, false, true],
    [true, true, true],
    [false, true, true],
    [false, false, false],
  ])('plant access %s, purpose NDA %s => includes NDA %s', async (requiresPlantAccess, purposeNda, expected) => {
    const guest = {
      id: 1, registrationStatus: 'COMPLETED', signature: Buffer.from('signature'),
      signedAt: new Date(), requiresPlantAccess, requiresNda: false,
      visitPurpose: { requiresNda: purposeNda, pdfSections: ['VISITOR_DECLARATION'], includeExternalWorkerDirections: false },
      hostDepartment: {},
    };
    const query: any = { getOne: jest.fn().mockResolvedValue(guest) };
    for (const method of ['addSelect', 'leftJoinAndSelect', 'where']) query[method] = jest.fn().mockReturnValue(query);
    const nda = { id: 1, usage: DeclarationPointUsage.Nda, section: 'NDA' };
    const normal = { id: 2, usage: DeclarationPointUsage.Pdf, section: 'VISITOR_DECLARATION' };
    const service = new GuestVisitsService(
      { createQueryBuilder: () => query } as any, null!, null!,
      { find: jest.fn().mockResolvedValue([nda, normal]) } as any, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any,
    );
    const result = await service.getPdfData(1);
    expect(result.requiresNda).toBe(expected);
    expect(result.pdfPoints.some(point => point.id === 1)).toBe(expected);
    expect(result.pdfPoints.some(point => point.id === 2)).toBe(true);
  });
  it('refuses to generate a required NDA without active NDA content', async () => {
    const guest = { id: 1, registrationStatus: 'COMPLETED', signature: Buffer.from('signature'), signedAt: new Date(), requiresPlantAccess: true, visitPurpose: { requiresNda: false }, hostDepartment: {} };
    const query: any = { getOne: jest.fn().mockResolvedValue(guest) };
    for (const method of ['addSelect', 'leftJoinAndSelect', 'where']) query[method] = jest.fn().mockReturnValue(query);
    const service = new GuestVisitsService({ createQueryBuilder: () => query } as any, null!, null!, { find: jest.fn().mockResolvedValue([]) } as any, null!, { ensureCreated: jest.fn(), ensureDeleted: jest.fn() } as any);
    await expect(service.getPdfData(1)).rejects.toBeInstanceOf(ConflictException);
  });

});
