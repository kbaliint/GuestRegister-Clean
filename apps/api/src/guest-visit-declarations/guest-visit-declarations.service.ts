import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  In,
  IsNull,
  LessThanOrEqual,
  MoreThan,
  QueryFailedError,
  Repository,
} from 'typeorm';

import { DeclarationPoint } from '../declaration-points/entities/declaration-point.entity';
import { DeclarationPointUsage } from '../declaration-points/enums/declaration-point-usage.enum';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { AcceptDeclarationsDto } from './dto/accept-declarations.dto';
import { GuestVisitDeclaration } from './entities/guest-visit-declaration.entity';
import { GuestVisitRegistrationStatus } from '../guest-visits/enums/guest-visit-registration-status.enum';
import { PrivacyNoticesService } from '../privacy-notices/privacy-notices.service';

@Injectable()
export class GuestVisitDeclarationsService {
  constructor(
    @InjectRepository(GuestVisitDeclaration)
    private readonly guestVisitDeclarationsRepository: Repository<GuestVisitDeclaration>,

    @InjectRepository(GuestVisit)
    private readonly guestVisitsRepository: Repository<GuestVisit>,

    @InjectRepository(DeclarationPoint)
    private readonly declarationPointsRepository: Repository<DeclarationPoint>,

    private readonly privacyNoticesService: PrivacyNoticesService,
  ) {}

  async findAccepted(guestVisitId: number): Promise<GuestVisitDeclaration[]> {
    const guestVisitExists = await this.guestVisitsRepository.existsBy({
      id: guestVisitId,
    });

    if (!guestVisitExists) {
      throw new NotFoundException(
        `A(z) ${guestVisitId} azonosítójú látogatás nem található.`,
      );
    }

    return this.guestVisitDeclarationsRepository.find({
      where: {
        guestVisit: { id: guestVisitId },
      },
      relations: {
        declarationPoint: true,
      },
      withDeleted: true,
      order: {
        acceptedAt: 'ASC',
        id: 'ASC',
      },
    });
  }

  async accept(
    guestVisitId: number,
    dto: AcceptDeclarationsDto,
  ): Promise<GuestVisitDeclaration[]> {
    const guestVisit = await this.guestVisitsRepository.findOneBy({
      id: guestVisitId,
    });

    if (!guestVisit) {
      throw new NotFoundException(
        `A(z) ${guestVisitId} azonosítójú látogatás nem található.`,
      );
    }

    if (guestVisit.registrationStatus !== GuestVisitRegistrationStatus.Draft) {
      throw new ConflictException(
        'Csak folyamatban lévő regisztrációhoz fogadhatók el nyilatkozatok.',
      );
    }
    const now = new Date();
    const commonPointWhere = {
      id: In(dto.declarationPointIds),
      usage: In([
        DeclarationPointUsage.Declaration,
        DeclarationPointUsage.Both,
      ]),
      isActive: true,
      validFrom: LessThanOrEqual(now),
    };
    const declarationPoints = await this.declarationPointsRepository.find({
      where: [
        { ...commonPointWhere, validTo: IsNull() },
        { ...commonPointWhere, validTo: MoreThan(now) },
      ],
    });

    const foundIds = new Set(declarationPoints.map(({ id }) => id));
    const missingIds = dto.declarationPointIds.filter(
      (id) => !foundIds.has(id),
    );

    if (missingIds.length > 0) {
      throw new NotFoundException(
        `A következő nyilatkozati pontok nem találhatók: ${missingIds.join(', ')}.`,
      );
    }

    const alreadyAccepted = await this.guestVisitDeclarationsRepository.find({
      where: {
        guestVisit: { id: guestVisitId },
        declarationPoint: { id: In(dto.declarationPointIds) },
      },
      relations: {
        declarationPoint: true,
      },
    });

    if (alreadyAccepted.length > 0) {
      const alreadyAcceptedIds = alreadyAccepted.map(
        ({ declarationPoint }) => declarationPoint.id,
      );

      throw new ConflictException(
        `A következő nyilatkozati pontok már el lettek fogadva: ${alreadyAcceptedIds.join(', ')}.`,
      );
    }

    if (!guestVisit.privacyNoticeAcceptedAt) {
      const privacyNotice = await this.privacyNoticesService.findActive();

      guestVisit.privacyNoticeAcceptedAt = new Date();
      guestVisit.privacyNoticeContentHu = privacyNotice.contentHu;
      guestVisit.privacyNoticeContentEn = privacyNotice.contentEn;
      guestVisit.privacyNoticeVersionAt = privacyNotice.updatedAt;
      await this.guestVisitsRepository.save(guestVisit);
    }

    const declarations = declarationPoints.map((declarationPoint) =>
      this.guestVisitDeclarationsRepository.create({
        guestVisit,
        declarationPoint,
        acceptedTextHu: declarationPoint.textHu,
        acceptedTextEn: declarationPoint.textEn,
        pointCreatedAt: declarationPoint.createdAt,
        pointUpdatedAt: declarationPoint.updatedAt,
      }),
    );

    try {
      return await this.guestVisitDeclarationsRepository.save(declarations);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error as QueryFailedError & { driverError?: { code?: string } })
          .driverError?.code === '23505'
      ) {
        throw new ConflictException(
          'A nyilatkozati pontok közül legalább egy már el lett fogadva.',
        );
      }

      throw error;
    }
  }
}
