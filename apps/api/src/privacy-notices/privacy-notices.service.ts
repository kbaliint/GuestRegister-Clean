import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { UpdatePrivacyNoticeDto } from './dto/update-privacy-notice.dto';
import { PrivacyNotice } from './entities/privacy-notice.entity';
import type {
  PrivacyNoticeContent,
  PrivacyNoticeContentValidity,
  PrivacyNoticeValidityPeriod,
} from './entities/privacy-notice.entity';

@Injectable()
export class PrivacyNoticesService {
  constructor(
    @InjectRepository(PrivacyNotice)
    private readonly privacyNoticesRepository: Repository<PrivacyNotice>,
  ) {}

  async findActive(): Promise<PrivacyNotice> {
    const now = new Date();
    const common = {
      isActive: true,
      validFrom: LessThanOrEqual(now),
    };
    const privacyNotice = await this.privacyNoticesRepository.findOne({
      where: [
        { ...common, validTo: IsNull() },
        { ...common, validTo: MoreThan(now) },
      ],
      order: { id: 'DESC' },
    });

    if (!privacyNotice) {
      throw new NotFoundException(
        'Nem található aktív adatkezelési tájékoztató.',
      );
    }

    return this.withEffectiveContent(privacyNotice, now);
  }

  async findForAdmin(): Promise<PrivacyNotice> {
    const privacyNotice = await this.privacyNoticesRepository.findOne({
      where: { isActive: true },
      order: { id: 'DESC' },
    });

    if (!privacyNotice) {
      throw new NotFoundException(
        'Nem található szerkeszthető adatkezelési tájékoztató.',
      );
    }

    return privacyNotice;
  }

  async update(dto: UpdatePrivacyNoticeDto): Promise<PrivacyNotice> {
    this.validateContentValidity(dto.contentValidity);

    let privacyNotice = await this.privacyNoticesRepository.findOne({
      where: { isActive: true },
      order: { id: 'DESC' },
    });

    if (!privacyNotice) {
      const validFrom = dto.validFrom ? new Date(dto.validFrom) : new Date();
      const validTo = dto.validTo ? new Date(dto.validTo) : null;
      if (validTo && validTo <= validFrom) {
        throw new BadRequestException(
          'Az érvényesség végének későbbinek kell lennie a kezdeténél.',
        );
      }
      privacyNotice = this.privacyNoticesRepository.create({
        contentHu: dto.contentHu,
        contentEn: dto.contentEn,
        contentValidity: dto.contentValidity ?? null,
        isActive: true,
        validFrom,
        validTo,
      });
    } else {
      const validFrom = dto.validFrom
        ? new Date(dto.validFrom)
        : privacyNotice.validFrom;
      const validTo =
        dto.validTo === undefined
          ? privacyNotice.validTo
          : dto.validTo
            ? new Date(dto.validTo)
            : null;
      if (validTo && validTo <= validFrom) {
        throw new BadRequestException(
          'Az érvényesség végének későbbinek kell lennie a kezdeténél.',
        );
      }
      privacyNotice.contentHu = dto.contentHu;
      privacyNotice.contentEn = dto.contentEn;
      privacyNotice.contentValidity =
        dto.contentValidity ?? privacyNotice.contentValidity;
      privacyNotice.validFrom = validFrom;
      privacyNotice.validTo = validTo;
    }

    return this.privacyNoticesRepository.save(privacyNotice);
  }

  private withEffectiveContent(
    privacyNotice: PrivacyNotice,
    now: Date,
  ): PrivacyNotice {
    const validity = privacyNotice.contentValidity;
    if (!validity) {
      return privacyNotice;
    }

    privacyNotice.contentHu = this.filterContent(
      privacyNotice.contentHu,
      validity,
      now,
    );
    privacyNotice.contentEn = this.filterContent(
      privacyNotice.contentEn,
      validity,
      now,
    );
    return privacyNotice;
  }

  private filterContent(
    content: PrivacyNoticeContent,
    validity: PrivacyNoticeContentValidity,
    now: Date,
  ): PrivacyNoticeContent {
    return {
      ...content,
      introductions: content.introductions.filter((_, index) =>
        this.isPeriodActive(validity.introductions?.[index], now),
      ),
      sections: content.sections
        .map((section, sectionIndex) => ({
          ...section,
          rows: section.rows.filter((_, rowIndex) =>
            this.isPeriodActive(
              validity.sections?.[sectionIndex]?.rows?.[rowIndex],
              now,
            ),
          ),
        }))
        .filter((_, sectionIndex) =>
          this.isPeriodActive(validity.sections?.[sectionIndex], now),
        ),
      rights: content.rights.filter((_, index) =>
        this.isPeriodActive(validity.rights?.[index], now),
      ),
      closing: content.closing.filter((_, index) =>
        this.isPeriodActive(validity.closing?.[index], now),
      ),
    };
  }

  private isPeriodActive(
    period: PrivacyNoticeValidityPeriod | undefined,
    now: Date,
  ): boolean {
    if (!period) {
      return true;
    }

    return (
      new Date(period.validFrom) <= now &&
      (!period.validTo || new Date(period.validTo) > now)
    );
  }

  private validateContentValidity(
    validity: PrivacyNoticeContentValidity | undefined,
  ): void {
    if (!validity) {
      return;
    }

    const periods: PrivacyNoticeValidityPeriod[] = [
      ...(validity.introductions ?? []),
      ...(validity.rights ?? []),
      ...(validity.closing ?? []),
      ...(validity.sections ?? []),
      ...(validity.sections ?? []).flatMap((section) => section.rows ?? []),
    ];

    const hasInvalidPeriod = periods.some((period) => {
      const validFrom = new Date(period.validFrom);
      const validTo = period.validTo ? new Date(period.validTo) : null;

      return (
        Number.isNaN(validFrom.getTime()) ||
        (validTo !== null &&
          (Number.isNaN(validTo.getTime()) || validTo <= validFrom))
      );
    });

    if (hasInvalidPeriod) {
      throw new BadRequestException(
        'Minden pont érvényességi végének későbbinek kell lennie a kezdeténél.',
      );
    }
  }
}
