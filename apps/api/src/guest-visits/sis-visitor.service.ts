import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { SisCredentialUnavailableException, SisHostUnavailableException, SisEntitlementUnavailableException, SisCredentialStockUnavailableException, SysApiService } from '../sys-api/sys-api.service';
import type { CreateSisVisitor, PersonsResponse } from '../sys-api/sys-api.types';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitRegistrationStatus as Status } from './enums/guest-visit-registration-status.enum';

export function visitorPayload(guest: GuestVisit, tagId: number, hostId: number, now = new Date()): CreateSisVisitor {
  const name = `${guest.lastName} ${guest.firstName}`.trim().replace(/\s+/g, ' ');
  const separator = name.indexOf(' ');
  if (separator < 1) throw new BadRequestException('Teljes név szükséges a SIS-belépéshez.');
  if (!guest.departureAt) throw new BadRequestException('Tervezett távozás szükséges a SIS-belépéshez.');
  const validTo = new Date(new Date(guest.departureAt).getTime() + 24 * 60 * 60 * 1000);
  if (!Number.isFinite(validTo.getTime()) || validTo <= now) throw new BadRequestException('A SIS-belépés érvényességének vége már elmúlt. Javítsa a tervezett távozást.');
  return {
    Name: name, FirstName: name.slice(0, separator), LastName: name.slice(separator + 1),
    IDCard: '', BirthPlace: '', MotherName: '', Address: '', Barcode: '',
    TagID: tagId, ValidFrom: now.toISOString(), ValidTo: validTo.toISOString(),
    EntitlementID: guest.visitPurpose.nameHu.trim().toLocaleLowerCase('hu') === 'külső partner munkavégzés' ? 1380 : 1200,
    LicencePlate: guest.licensePlate?.trim() || '', Company: guest.companyName,
    Purpose: guest.visitPurpose.nameHu, HostDepartmentID: false, HostPersonID: hostId,
  };
}

@Injectable()
export class SisVisitorService {
  constructor(@InjectRepository(GuestVisit) private readonly visits: Repository<GuestVisit>, private readonly sys: SysApiService) {}

  async ensureCreated(guest: GuestVisit, cardNumber: string): Promise<void> {
    if (guest.sysApiID && guest.sisSyncState === 'created') {
      if (guest.cardNumber !== cardNumber) throw new ConflictException('A SIS-ben már más kártyával létrejött a látogató.');
      return;
    }
    if (guest.sisSyncState) throw new ConflictException('A SIS-belépés folyamatban van vagy ellenőrzést igényel. Az ismételt létrehozás tiltva.');
    if (!/^\d{4}$/.test(cardNumber)) throw new BadRequestException('Négyjegyű kártyaszám szükséges.');
    let hostId = guest.hostPersonId;
    if (!hostId) {
      if (!guest.hostPersonName?.trim()) throw new BadRequestException('Fogadó személy szükséges a SIS-belépéshez.');
      const directory = await this.sys.get<PersonsResponse>('/persons');
      const matches = directory.PersonList?.filter(person => person.Name.trim() === guest.hostPersonName!.trim());
      if (matches?.length !== 1) throw new BadRequestException('A fogadó személy nem azonosítható egyértelműen a SIS-ben. Válassza ki újra.');
      hostId = matches[0].ID;
    }
    if (!Number.isSafeInteger(hostId) || hostId! <= 0) throw new BadRequestException('Érvénytelen fogadó személy azonosító.');
    const tagId = await this.sys.getCardIdByNumber(Number(cardNumber));
    if (tagId === undefined) throw new BadRequestException('A kártyaszám nem található a SIS-ben.');
    const payload = visitorPayload(guest, tagId, hostId!);
    // Persist the claim BEFORE the external POST. Unknown outcomes must never be retried blindly.
    const claim = await this.visits.update({ id: guest.id, registrationStatus: Status.Draft, sisSyncState: IsNull(), sysApiID: IsNull() }, { sisSyncState: 'creating', cardNumber, hostPersonId: hostId });
    if (!claim.affected) throw new ConflictException('A SIS-belépést egy másik kérés már elindította.');
    let id: number;
    try {
      id = await this.sys.createVisitor(payload);
    } catch (error) {
      if (error instanceof SisCredentialUnavailableException || error instanceof SisHostUnavailableException || error instanceof SisEntitlementUnavailableException || error instanceof SisCredentialStockUnavailableException) {
        await this.visits.update(
          { id: guest.id, registrationStatus: Status.Draft, sisSyncState: 'creating', sysApiID: IsNull() },
          { sisSyncState: null },
        );
      }
      throw error;
    }
    await this.visits.update({ id: guest.id, sisSyncState: 'creating' }, { sysApiID: id, sisSyncState: 'created' });
    guest.sysApiID = id;
    guest.sisSyncState = 'created';
    guest.hostPersonId = hostId;
    guest.cardNumber = cardNumber;
  }

  async ensureDeleted(guest: GuestVisit): Promise<void> {
    if (!guest.sysApiID) return; // Legacy visits were never sent to SIS.
    if (guest.sisSyncState === 'deleted') return;
    if (guest.sisSyncState !== 'created') throw new ConflictException('A SIS-kiléptetés folyamatban van vagy ellenőrzést igényel.');
    const claim = await this.visits.update({ id: guest.id, sisSyncState: 'created' }, { sisSyncState: 'deleting' });
    if (!claim.affected) throw new ConflictException('A SIS-kiléptetést egy másik kérés már elindította.');
    await this.sys.deleteVisitor(guest.sysApiID);
    await this.visits.update({ id: guest.id, sisSyncState: 'deleting' }, { sisSyncState: 'deleted' });
    guest.sisSyncState = 'deleted';
  }
}
