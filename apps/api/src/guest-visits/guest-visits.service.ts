import { ConfigService } from '@nestjs/config';
import { SisVisitorService } from './sis-visitor.service';
import { UpdatePresentGuestDto } from './dto/update-present-guest.dto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  Optional,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { HostDepartment } from '../host-departments/entities/host-department.entity';
import { VisitPurpose } from '../visit-purposes/entities/visit-purpose.entity';
import { CreateGuestVisitDto } from './dto/create-guest-visit.dto';
import { CreateGuestVisitsDto } from './dto/create-guest-visits.dto';
import { GuestVisit } from './entities/guest-visit.entity';
import { UpdateGuestVisitDto } from './dto/update-guest-visit.dto';
import { UpdateSignatureDto } from './dto/update-signature.dto';
import { DeclarationPoint } from '../declaration-points/entities/declaration-point.entity';
import { DeclarationPointUsage } from '../declaration-points/enums/declaration-point-usage.enum';
import { GuestVisitDeclaration } from '../guest-visit-declarations/entities/guest-visit-declaration.entity';
import { GuestVisitRegistrationStatus } from './enums/guest-visit-registration-status.enum';

interface AdminGuestVisitQuery {
  offset: number;
  limit: number;
  search?: string;
  status?: string;
  sortField?: string;
  sortOrder?: string;
  companyName?: string;
  guestName?: string;
  visitPurpose?: string;
  hostDepartment?: string;
  departed?: boolean;
}

@Injectable()
export class GuestVisitsService {
  constructor(
    @InjectRepository(GuestVisit)
    private readonly guestVisitsRepository: Repository<GuestVisit>,

    @InjectRepository(VisitPurpose)
    private readonly visitPurposesRepository: Repository<VisitPurpose>,

    @InjectRepository(HostDepartment)
    private readonly hostDepartmentsRepository: Repository<HostDepartment>,

    @InjectRepository(DeclarationPoint)
    private readonly declarationPointsRepository: Repository<DeclarationPoint>,

    @InjectRepository(GuestVisitDeclaration)
    private readonly guestVisitDeclarationsRepository: Repository<GuestVisitDeclaration>,
    private readonly sisVisitors: SisVisitorService,
    @Optional() private readonly config?: ConfigService,
  ) {}

  private get isDemo() { return this.config?.get('DEMO_MODE') === 'true'; }

  async create(dto: CreateGuestVisitDto): Promise<GuestVisit> {
    const visitPurpose = await this.visitPurposesRepository.findOneBy({
      id: dto.visitPurposeId,
    });

    if (!visitPurpose) {
      throw new NotFoundException('A megadott látogatási cél nem található.');
    }

    const hostDepartment = await this.hostDepartmentsRepository.findOneBy({
      id: dto.hostDepartmentId,
    });

    if (!hostDepartment) {
      throw new NotFoundException('A megadott fogadó osztály nem található.');
    }

    const guestVisit = this.guestVisitsRepository.create({
      lastName: dto.lastName,
      firstName: dto.firstName,
      companyName: dto.companyName,
      arrivalAt: new Date(dto.arrivalAt),
      departureAt: dto.departureAt ? new Date(dto.departureAt) : null,
      phoneNumber: dto.phoneNumber ?? '',
      hostPersonName: dto.hostPersonName?.trim() || null,
      hostPersonId: dto.hostPersonId ?? null,
      visitPurpose,
      hostDepartment,
      requiresWorkwear: dto.requiresWorkwear,
      requiresParking: dto.requiresParking,
      licensePlate: dto.licensePlate ?? null,
      requiresPlantAccess: dto.requiresPlantAccess,
      isExternalMaintenance: dto.isExternalMaintenance ?? false,
      requiresVisitorCorridor: dto.requiresVisitorCorridor,
      requiresNda: dto.requiresPlantAccess || visitPurpose.requiresNda,
      signedAt: null,
      registrationStatus: GuestVisitRegistrationStatus.Draft,
    });

    return this.guestVisitsRepository.save(guestVisit);
  }

  async createMany(dto: CreateGuestVisitsDto) {
    const normalizedNames = dto.names.map((name) => name.trim());

    if (normalizedNames.some((name) => name.split(/\s+/).length < 2)) {
      throw new BadRequestException(
        'Minden vendégnél a teljes név megadása kötelező.',
      );
    }

    return this.guestVisitsRepository.manager.transaction(async (manager) => {
      const visitPurpose = await manager.findOneBy(VisitPurpose, {
        id: dto.visitPurposeId,
      });

      if (!visitPurpose) {
        throw new NotFoundException('A megadott látogatási cél nem található.');
      }

      const hostDepartment = await manager.findOneBy(HostDepartment, {
        id: dto.hostDepartmentId,
      });

      if (!hostDepartment) {
        throw new NotFoundException('A megadott fogadó osztály nem található.');
      }

      const guestVisits = normalizedNames.map((fullName) => {
        const [lastName, ...firstNameParts] = fullName.split(/\s+/);

        return manager.create(GuestVisit, {
          lastName,
          firstName: firstNameParts.join(' '),
          companyName: dto.companyName,
          arrivalAt: new Date(dto.arrivalAt),
          departureAt: dto.departureAt ? new Date(dto.departureAt) : null,
          phoneNumber: dto.phoneNumber ?? '',
          hostPersonName: dto.hostPersonName?.trim() || null,
      hostPersonId: dto.hostPersonId ?? null,
          visitPurpose,
          hostDepartment,
          requiresWorkwear: dto.requiresWorkwear,
          requiresParking: dto.requiresParking,
          licensePlate: dto.licensePlate ?? null,
          requiresPlantAccess: dto.requiresPlantAccess,
      isExternalMaintenance: dto.isExternalMaintenance ?? false,
          requiresVisitorCorridor: dto.requiresVisitorCorridor,
          requiresNda: dto.requiresPlantAccess || visitPurpose.requiresNda,
          signature: null,
          signedAt: null,
          registrationStatus: GuestVisitRegistrationStatus.Draft,
        });
      });

      const savedGuestVisits = await manager.save(GuestVisit, guestVisits);

      return {
        count: savedGuestVisits.length,
        guestVisits: savedGuestVisits,
      };
    });
  }
  findAll(): Promise<GuestVisit[]> {
    return this.guestVisitsRepository.find({
      select: {
        id: true,
        lastName: true,
        firstName: true,
        companyName: true,
        arrivalAt: true,
        departureAt: true,
        checkedOutAt: true,
        cardNumber: true,
        sysApiID: true,
        phoneNumber: true,
        hostPersonName: true,
        requiresWorkwear: true,
        requiresParking: true,
        licensePlate: true,
        requiresPlantAccess: true,
        isExternalMaintenance: true,
        requiresVisitorCorridor: true,
        requiresNda: true,
        signedAt: true,
        registrationStatus: true,
        createdAt: true,
        updatedAt: true,
      },
      relations: {
        visitPurpose: true,
        hostDepartment: true,
      },
      order: {
        arrivalAt: 'DESC',
      },
    });
  }
  async findAdminPage(query: AdminGuestVisitQuery) {
    const offset = Math.max(0, query.offset);
    const limit = Math.min(Math.max(1, query.limit), 100);
    const builder = this.guestVisitsRepository
      .createQueryBuilder('guestVisit')
      .leftJoinAndSelect('guestVisit.visitPurpose', 'visitPurpose')
      .leftJoinAndSelect('guestVisit.hostDepartment', 'hostDepartment');

    const addTextFilter = (
      expression: string,
      name: string,
      value?: string,
    ) => {
      const normalizedValue = value?.trim().toLocaleLowerCase('hu');
      if (normalizedValue) {
        builder.andWhere('LOWER(' + expression + ') LIKE :' + name, {
          [name]: '%' + normalizedValue + '%',
        });
      }
    };

    const search = query.search?.trim().toLocaleLowerCase('hu');
    if (search) {
      builder.andWhere(
        '(LOWER(guestVisit.lastName) LIKE :search OR LOWER(guestVisit.firstName) LIKE :search OR LOWER(guestVisit.companyName) LIKE :search OR LOWER(visitPurpose.nameHu) LIKE :search OR LOWER(visitPurpose.nameEn) LIKE :search OR LOWER(hostDepartment.nameHu) LIKE :search OR LOWER(hostDepartment.nameEn) LIKE :search)',
        { search: '%' + search + '%' },
      );
    }

    if (
      query.status &&
      Object.values(GuestVisitRegistrationStatus).includes(
        query.status as GuestVisitRegistrationStatus,
      )
    ) {
      builder.andWhere('guestVisit.registrationStatus = :status', {
        status: query.status,
      });
    }

    if (query.departed) {
      builder.andWhere('guestVisit.checkedOutAt IS NOT NULL');
    } else {
      builder.andWhere('guestVisit.checkedOutAt IS NULL');
    }

    addTextFilter(
      "CONCAT(guestVisit.lastName, ' ', guestVisit.firstName)",
      'guestName',
      query.guestName,
    );
    addTextFilter('guestVisit.companyName', 'companyName', query.companyName);

    const purposeFilter = query.visitPurpose?.trim().toLocaleLowerCase('hu');
    if (purposeFilter) {
      builder.andWhere(
        '(LOWER(visitPurpose.nameHu) LIKE :visitPurpose OR LOWER(visitPurpose.nameEn) LIKE :visitPurpose)',
        { visitPurpose: '%' + purposeFilter + '%' },
      );
    }

    const departmentFilter = query.hostDepartment
      ?.trim()
      .toLocaleLowerCase('hu');
    if (departmentFilter) {
      builder.andWhere(
        '(LOWER(hostDepartment.nameHu) LIKE :hostDepartment OR LOWER(hostDepartment.nameEn) LIKE :hostDepartment)',
        { hostDepartment: '%' + departmentFilter + '%' },
      );
    }

    const sortableFields: Record<string, string> = {
      id: 'guestVisit.id',
      lastName: 'guestVisit.lastName',
      companyName: 'guestVisit.companyName',
      arrivalAt: 'guestVisit.arrivalAt',
      registrationStatus: 'guestVisit.registrationStatus',
      checkedOutAt: 'guestVisit.checkedOutAt',
    };
    const sortColumn =
      sortableFields[query.sortField ?? 'id'] ??
      sortableFields.id;
    const sortDirection = query.sortOrder === 'ASC' ? 'ASC' : 'DESC';
    builder.orderBy(sortColumn, sortDirection).skip(offset).take(limit);

    const [data, total] = await builder.getManyAndCount();
    return { data, total };
  }

  async findOne(id: number): Promise<GuestVisit> {
    const guestVisit = await this.guestVisitsRepository.findOne({
      where: { id },
      relations: {
        visitPurpose: true,
        hostDepartment: true,
      },
    });

    if (!guestVisit) {
      throw new NotFoundException(
        `A(z) ${id} azonosítójú látogatás nem található.`,
      );
    }

    return guestVisit;
  }

  async getPdfData(id: number) {
    const guestVisit = await this.guestVisitsRepository
      .createQueryBuilder('guestVisit')
      .addSelect('guestVisit.signature')
      .leftJoinAndSelect('guestVisit.visitPurpose', 'visitPurpose')
      .leftJoinAndSelect('guestVisit.hostDepartment', 'hostDepartment')
      .where('guestVisit.id = :id', { id })
      .getOne();

    if (!guestVisit) {
      throw new NotFoundException(
        `A(z) ${id} azonosítójú látogatás nem található.`,
      );
    }

    if (
      guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Completed
    ) {
      throw new ConflictException(
        'PDF-adat csak befejezett regisztrációhoz kérhető le.',
      );
    }

    if (!guestVisit.signature || !guestVisit.signedAt) {
      throw new ConflictException(
        'A PDF elkészítéséhez mentett aláírás szükséges.',
      );
    }

    const now = new Date();
    const commonPdfPointWhere = {
      usage: In([
        DeclarationPointUsage.Pdf,
        DeclarationPointUsage.Both,
        DeclarationPointUsage.Nda,
      ]),
      isActive: true,
      validFrom: LessThanOrEqual(now),
    };
    const candidatePdfPoints = await this.declarationPointsRepository.find({
      where: [
        { ...commonPdfPointWhere, validTo: IsNull() },
        { ...commonPdfPointWhere, validTo: MoreThan(now) },
      ],
      order: {
        sortOrder: 'ASC',
        id: 'ASC',
      },
    });
    const requiresNda = guestVisit.requiresPlantAccess || guestVisit.visitPurpose.requiresNda;
    if (requiresNda && !candidatePdfPoints.some((point) => point.usage === DeclarationPointUsage.Nda)) {
      throw new ConflictException('A kötelező NDA szövege nem érhető el. Ellenőrizze az aktív NDA törzsadatokat.');
    }
    const pdfPoints = candidatePdfPoints.filter((point) => {
      if (point.usage === DeclarationPointUsage.Nda) {
        return requiresNda;
      }

      return (
        guestVisit.visitPurpose.pdfSections.includes(point.section) &&
        (!point.isExternalWorkerDirection ||
          guestVisit.visitPurpose.includeExternalWorkerDirections)
      );
    });

    return {
      id: guestVisit.id,
      sysApiID: guestVisit.sysApiID,
      lastName: guestVisit.lastName,
      firstName: guestVisit.firstName,
      companyName: guestVisit.companyName,
      phoneNumber: guestVisit.phoneNumber,
      arrivalAt: guestVisit.arrivalAt,
      departureAt: guestVisit.departureAt,
      checkedOutAt: guestVisit.checkedOutAt,
      requiresWorkwear: guestVisit.requiresWorkwear,
      requiresParking: guestVisit.requiresParking,
      requiresPlantAccess: guestVisit.requiresPlantAccess,
      requiresVisitorCorridor: guestVisit.requiresVisitorCorridor,
      requiresNda,
      includeExternalWorkerDirections:
        guestVisit.visitPurpose.includeExternalWorkerDirections,
      licensePlate: guestVisit.licensePlate,
      visitPurpose: {
        id: guestVisit.visitPurpose.id,
        nameHu: guestVisit.visitPurpose.nameHu,
        nameEn: guestVisit.visitPurpose.nameEn,
      },
      hostDepartment: {
        id: guestVisit.hostDepartment.id,
        nameHu: guestVisit.hostDepartment.nameHu,
        nameEn: guestVisit.hostDepartment.nameEn,
      },
      signedAt: guestVisit.signedAt,
      signature: `data:image/png;base64,${guestVisit.signature.toString(
        'base64',
      )}`,
      pdfPoints: pdfPoints.map((point) => ({
        id: point.id,
        textHu: point.textHu,
        textEn: point.textEn,
        usage: point.usage,
        section: point.section,
        sortOrder: point.sortOrder,
        isExternalWorkerDirection: point.isExternalWorkerDirection,
      })),
    };
  }
  async update(
    id: number,
    dto: UpdateGuestVisitDto,
    admin = false,
  ): Promise<GuestVisit> {
    const {
      visitPurposeId,
      hostDepartmentId,
      arrivalAt,
      departureAt,
      ...changedFields
    } = dto;

    const guestVisit = await this.findOne(id);

    if (
      !admin &&
      guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Draft
    ) {
      throw new ConflictException(
        'Csak folyamatban lévő regisztráció módosítható.',
      );
    }

    if (visitPurposeId !== undefined) {
      const visitPurpose = await this.visitPurposesRepository.findOneBy({
        id: visitPurposeId,
      });

      if (!visitPurpose) {
        throw new NotFoundException('A megadott látogatási cél nem található.');
      }

      guestVisit.visitPurpose = visitPurpose;
    }

    if (hostDepartmentId !== undefined) {
      const hostDepartment = await this.hostDepartmentsRepository.findOneBy({
        id: hostDepartmentId,
      });

      if (!hostDepartment) {
        throw new NotFoundException('A megadott fogadó osztály nem található.');
      }

      guestVisit.hostDepartment = hostDepartment;
    }

    if (changedFields.hostPersonName !== undefined && changedFields.hostPersonName !== guestVisit.hostPersonName && changedFields.hostPersonId === undefined) guestVisit.hostPersonId = null;
    Object.assign(guestVisit, changedFields);
    guestVisit.requiresNda = Boolean(
      guestVisit.requiresPlantAccess || guestVisit.visitPurpose?.requiresNda,
    );

    if ('phoneNumber' in changedFields) {
      guestVisit.phoneNumber = changedFields.phoneNumber ?? '';
    }

    if (arrivalAt !== undefined) {
      guestVisit.arrivalAt = new Date(arrivalAt);
    }

    if (departureAt !== undefined) {
      guestVisit.departureAt = departureAt ? new Date(departureAt) : null;
    }

    return this.guestVisitsRepository.save(guestVisit);
  }
  async updatePresent(id: number, dto: UpdatePresentGuestDto): Promise<GuestVisit> {
    const guest = await this.findOne(id);
    if (guest.registrationStatus !== GuestVisitRegistrationStatus.Completed || guest.checkedOutAt) {
      throw new ConflictException('Csak bent lévő vendég módosítható.');
    }
    if (dto.licensePlate !== undefined && !guest.licensePlate && !guest.requiresParking) {
      throw new ConflictException('Rendszám parkolóhely-igény vagy meglévő rendszám esetén módosítható.');
    }
    const changes = {
      ...(dto.lastName !== undefined ? { lastName: dto.lastName } : {}),
      ...(dto.firstName !== undefined ? { firstName: dto.firstName } : {}),
      ...(dto.companyName !== undefined ? { companyName: dto.companyName } : {}),
      ...(dto.licensePlate !== undefined ? { licensePlate: dto.licensePlate } : {}),
      ...(!this.isDemo ? { cardNumber: dto.cardNumber } : {}),
    };
    const result = await this.guestVisitsRepository.update(
      { id, registrationStatus: GuestVisitRegistrationStatus.Completed, checkedOutAt: IsNull() },
      changes,
    );
    if (!result.affected) throw new ConflictException('A vendég időközben kilépett vagy megváltozott az állapota.');
    return this.findOne(id);
  }

  async cancel(id: number): Promise<GuestVisit> {
    const guestVisit = await this.findOne(id);

    if (guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Draft) {
      throw new ConflictException(
        'Csak folyamatban lévő regisztráció szakítható meg.',
      );
    }

    guestVisit.registrationStatus = GuestVisitRegistrationStatus.Cancelled;

    return this.guestVisitsRepository.save(guestVisit);
  }

  async checkOutOverdue(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const overdue = await this.guestVisitsRepository.find({
      where: { registrationStatus: GuestVisitRegistrationStatus.Completed, checkedOutAt: IsNull(), departureAt: LessThanOrEqual(cutoff) },
    });
    let count = 0;
    for (const guest of overdue) {
      try { await this.checkOut(guest.id); count++; } catch { /* Retained for the next check or SIS reconciliation. */ }
    }
    return count;
  }

  async checkOut(id: number): Promise<GuestVisit> {
    const guestVisit = await this.findOne(id);

    if (
      guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Completed
    ) {
      throw new ConflictException('Csak bent lévő vendég léptethető ki.');
    }

    if (guestVisit.checkedOutAt) {
      throw new ConflictException('A vendég már ki lett léptetve.');
    }

    if (!this.isDemo) await this.sisVisitors.ensureDeleted(guestVisit);
    const checkedOutAt = new Date();
    const result = await this.guestVisitsRepository.update(
      {
        id,
        checkedOutAt: IsNull(),
        registrationStatus: GuestVisitRegistrationStatus.Completed,
      },
      { checkedOutAt },
    );
    if (!result.affected) {
      throw new ConflictException(
        'A vendég már ki lett léptetve vagy nem léptethető ki.',
      );
    }

    guestVisit.checkedOutAt = checkedOutAt;
    return guestVisit;
  }

  async updateSignature(
    id: number,
    dto: UpdateSignatureDto,
  ): Promise<GuestVisit> {
    const guestVisit = await this.findOne(id);
    if (guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Draft) {
      throw new ConflictException(
        'Csak folyamatban lévő regisztráció írható alá.',
      );
    }

    if (!guestVisit.privacyNoticeAcceptedAt) {
      throw new ConflictException(
        'Az aláírás előtt az adatkezelési tájékoztató elfogadása kötelező.',
      );
    }

    const now = new Date();
    const commonPointWhere = {
      usage: In([
        DeclarationPointUsage.Declaration,
        DeclarationPointUsage.Both,
      ]),
      isActive: true,
      validFrom: LessThanOrEqual(now),
    };
    const declarationPoints = await this.declarationPointsRepository.find({
      select: {
        id: true,
      },
      where: [
        { ...commonPointWhere, validTo: IsNull() },
        { ...commonPointWhere, validTo: MoreThan(now) },
      ],
    });

    const declarationPointIds = declarationPoints.map(
      (declarationPoint) => declarationPoint.id,
    );

    const acceptedCount =
      declarationPointIds.length === 0
        ? 0
        : await this.guestVisitDeclarationsRepository.count({
            where: {
              guestVisit: { id },
              declarationPoint: {
                id: In(declarationPointIds),
              },
            },
          });

    if (acceptedCount !== declarationPointIds.length) {
      throw new ConflictException(
        'Az aláírás előtt minden nyilatkozati pont elfogadása kötelező.',
      );
    }

    const base64Data = dto.signature.replace(/^data:image\/png;base64,/, '');

    const signatureBuffer = Buffer.from(base64Data, 'base64');

    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);

    if (
      signatureBuffer.length < pngHeader.length ||
      !signatureBuffer.subarray(0, pngHeader.length).equals(pngHeader)
    ) {
      throw new BadRequestException('Az aláírás nem érvényes PNG-kép.');
    }

    if (!this.isDemo) await this.sisVisitors.ensureCreated(guestVisit, dto.cardNumber);
    guestVisit.cardNumber = this.isDemo ? null : dto.cardNumber;
    guestVisit.signature = signatureBuffer;
    guestVisit.signedAt = new Date();
    guestVisit.registrationStatus = GuestVisitRegistrationStatus.Completed;

    return this.guestVisitsRepository.save(guestVisit);
  }
}
