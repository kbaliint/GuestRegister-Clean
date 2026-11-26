import { SisCredentialUnavailableException, SisHostUnavailableException, SisEntitlementUnavailableException, SisCredentialStockUnavailableException } from '../sys-api/sys-api.service';
import { SisVisitorService, visitorPayload } from './sis-visitor.service';
import { GuestVisit } from './entities/guest-visit.entity';

function guest(overrides = {}): GuestVisit {
  return { id: 1, lastName: 'Teszt', firstName: 'Elek Péter', companyName: 'Cég',
    departureAt: new Date('2099-09-16T13:00:00Z'), licensePlate: null,
    hostPersonId: 296920, hostPersonName: 'Fogadó', sysApiID: null, sisSyncState: null,
    visitPurpose: { nameHu: 'Megbeszélés' }, ...overrides } as GuestVisit;
}
function setup() {
  const visits = { update: jest.fn().mockResolvedValue({ affected: 1 }) };
  const sys = { getCardIdByNumber: jest.fn().mockResolvedValue(21239), createVisitor: jest.fn().mockResolvedValue(123), deleteVisitor: jest.fn().mockResolvedValue(undefined), get: jest.fn() };
  return { visits, sys, service: new SisVisitorService(visits as any, sys as any) };
}
describe('SIS visitor integration', () => {
  it.each([['Szerviz', false, 1200], ['Külső partner munkavégzés', false, 1380], ['Megbeszélés', true, 1200], ['Szerviz', true, 1200]])('maps purpose %s with maintenance %s to %s', (nameHu, isExternalMaintenance, entitlement) => {
    expect(visitorPayload(guest({ isExternalMaintenance, visitPurpose: { nameHu }, licensePlate: 'ABC-123' }), 21239, 296920, new Date('2099-09-16T12:00:00Z'))).toEqual({
      Name: 'Teszt Elek Péter', FirstName: 'Teszt', LastName: 'Elek Péter',
      IDCard: '', BirthPlace: '', MotherName: '', Address: '', Barcode: '', TagID: 21239,
      ValidFrom: '2099-09-16T12:00:00.000Z', ValidTo: '2099-09-17T13:00:00.000Z',
      EntitlementID: entitlement, LicencePlate: 'ABC-123', Company: 'Cég', Purpose: nameHu,
      HostDepartmentID: false, HostPersonID: 296920,
    });
  });
  it('sends an empty licence plate when absent', () => {
    expect(visitorPayload(guest(), 1, 2).LicencePlate).toBe('');
  });
  it.each([null, new Date('2000-01-01')])('rejects missing or expired departure %s', departureAt => {
    expect(() => visitorPayload(guest({ departureAt }), 1, 2)).toThrow();
  });
  it('looks up a numeric card and persists the returned ID', async () => {
    const { service, sys, visits } = setup(); const value = guest();
    await service.ensureCreated(value, '0042');
    expect(sys.getCardIdByNumber).toHaveBeenCalledWith(42);
    expect(visits.update.mock.invocationCallOrder[0]).toBeLessThan(sys.createVisitor.mock.invocationCallOrder[0]);
    expect(visits.update).toHaveBeenLastCalledWith({ id: 1, sisSyncState: 'creating' }, { sysApiID: 123, sisSyncState: 'created' });
    expect(value.sysApiID).toBe(123);
  });
  it('resolves a legacy host only on a unique name match', async () => {
    const { service, sys } = setup(); sys.get.mockResolvedValue({ PersonList: [{ ID: 50, Name: 'Fogadó' }] });
    await service.ensureCreated(guest({ hostPersonId: null }), '0042');
    expect(sys.createVisitor).toHaveBeenCalledWith(expect.objectContaining({ HostPersonID: 50 }));
  });
  it('rejects ambiguous host names before creating', async () => {
    const { service, sys } = setup(); sys.get.mockResolvedValue({ PersonList: [{ ID: 50, Name: 'Fogadó' }, { ID: 51, Name: 'Fogadó' }] });
    await expect(service.ensureCreated(guest({ hostPersonId: null }), '0042')).rejects.toThrow();
    expect(sys.createVisitor).not.toHaveBeenCalled();
  });
  it('rejects unknown cards before claiming the visit', async () => {
    const { service, sys, visits } = setup();sys.getCardIdByNumber.mockResolvedValue(undefined);
    await expect(service.ensureCreated(guest(), '0042')).rejects.toThrow();
    expect(visits.update).not.toHaveBeenCalled();
  });
  it('does not POST when another request claimed the visit', async () => {
    const { service, sys, visits } = setup();visits.update.mockResolvedValue({ affected: 0 });
    await expect(service.ensureCreated(guest(), '0042')).rejects.toThrow();
    expect(sys.createVisitor).not.toHaveBeenCalled();
  });
  it('reuses a persisted result after a local completion failure', async () => {
    const { service, sys } = setup();
    await service.ensureCreated(guest({ sysApiID: 123, sisSyncState: 'created', cardNumber: '0042' }), '0042');
    expect(sys.createVisitor).not.toHaveBeenCalled();
  });
  it('does not retry an unknown POST outcome', async () => {
    const { service, sys } = setup();
    await expect(service.ensureCreated(guest({ sisSyncState: 'creating' }), '0042')).rejects.toThrow();
    expect(sys.createVisitor).not.toHaveBeenCalled();
  });
  it('deletes using the persisted ID and retains the ID for audit', async () => {
    const { service, sys, visits } = setup(); const value=guest({ sysApiID: 123, sisSyncState: 'created' });
    await service.ensureDeleted(value);
    expect(sys.deleteVisitor).toHaveBeenCalledWith(123);
    expect(visits.update).toHaveBeenLastCalledWith({ id: 1, sisSyncState: 'deleting' }, { sisSyncState: 'deleted' });
    expect(value.sysApiID).toBe(123);
  });
  it('leaves a failed delete pending and does not mark it deleted', async () => {
    const { service, sys, visits } = setup();sys.deleteVisitor.mockRejectedValue(new Error('offline'));
    await expect(service.ensureDeleted(guest({ sysApiID: 123, sisSyncState: 'created' }))).rejects.toThrow();
    expect(visits.update).toHaveBeenCalledTimes(1);
  });
  it('does not call SIS for legacy visits or completed deletions', async () => {
    const { service, sys } = setup();
    await service.ensureDeleted(guest());
    await service.ensureDeleted(guest({ sysApiID: 123, sisSyncState: 'deleted' }));
    expect(sys.deleteVisitor).not.toHaveBeenCalled();
  });
  it('releases a confirmed card rejection so another card can be used', async () => {
    const { service, sys, visits } = setup();
    sys.createVisitor.mockRejectedValueOnce(new SisCredentialUnavailableException());
    const value = guest();
    await expect(service.ensureCreated(value, '0042')).rejects.toBeInstanceOf(SisCredentialUnavailableException);
    expect(visits.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 1, registrationStatus: 'DRAFT', sisSyncState: 'creating' }),
      { sisSyncState: null },
    );
    await service.ensureCreated(value, '0043');
    expect(value.sysApiID).toBe(123);
    expect(value.cardNumber).toBe('0043');
  });

  it('retains the claim when the POST outcome is unknown', async () => {
    const { service, sys, visits } = setup();
    sys.createVisitor.mockRejectedValue(new Error('timeout'));
    await expect(service.ensureCreated(guest(), '0042')).rejects.toThrow('timeout');
    expect(visits.update).toHaveBeenCalledTimes(1);
  });

  it('releases a confirmed host rejection so the host can be corrected', async () => {
    const { service, sys, visits } = setup();
    sys.createVisitor.mockRejectedValueOnce(new SisHostUnavailableException());
    await expect(service.ensureCreated(guest(), '2913')).rejects.toBeInstanceOf(SisHostUnavailableException);
    expect(visits.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 1, registrationStatus: 'DRAFT', sisSyncState: 'creating' }),
      { sisSyncState: null },
    );
    const corrected = guest({ hostPersonId: 456 });
    await service.ensureCreated(corrected, '2913');
    expect(sys.createVisitor).toHaveBeenLastCalledWith(expect.objectContaining({ HostPersonID: 456 }));
    expect(corrected.sysApiID).toBe(123);
  });

  it('releases an explicit non-guest entitlement rejection', async () => {
    const { service, sys, visits } = setup();
    sys.createVisitor.mockRejectedValue(new SisEntitlementUnavailableException());
    await expect(service.ensureCreated(guest(), '2478')).rejects.toBeInstanceOf(SisEntitlementUnavailableException);
    expect(visits.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 1, registrationStatus: 'DRAFT', sisSyncState: 'creating' }),
      { sisSyncState: null },
    );
  });

  it('releases a rejected non-guest card so another card can be selected', async () => {
    const { service, sys, visits } = setup();
    sys.createVisitor.mockRejectedValueOnce(new SisCredentialStockUnavailableException());
    const value = guest();
    await expect(service.ensureCreated(value, '0002')).rejects.toBeInstanceOf(SisCredentialStockUnavailableException);
    expect(visits.update).toHaveBeenLastCalledWith(
      expect.objectContaining({ id: 1, registrationStatus: 'DRAFT', sisSyncState: 'creating' }),
      { sisSyncState: null },
    );
    await service.ensureCreated(value, '2913');
    expect(value.sysApiID).toBe(123);
    expect(value.cardNumber).toBe('2913');
  });

});
