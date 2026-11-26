import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, IsNull, LessThanOrEqual, MoreThan, Repository } from 'typeorm';

import { CreateDeclarationPointDto } from './dto/create-declaration-point.dto';
import { UpdateDeclarationPointDto } from './dto/update-declaration-point.dto';
import { DeclarationPoint } from './entities/declaration-point.entity';
import { DeclarationPointUsage } from './enums/declaration-point-usage.enum';

@Injectable()
export class DeclarationPointsService {
  constructor(
    @InjectRepository(DeclarationPoint)
    private readonly declarationPointsRepository: Repository<DeclarationPoint>,
  ) {}

  findAll(
    usage: DeclarationPointUsage = DeclarationPointUsage.Declaration,
  ): Promise<DeclarationPoint[]> {
    const usages =
      usage === DeclarationPointUsage.Declaration
        ? [DeclarationPointUsage.Declaration, DeclarationPointUsage.Both]
        : usage === DeclarationPointUsage.Pdf
          ? [DeclarationPointUsage.Pdf, DeclarationPointUsage.Both]
          : usage === DeclarationPointUsage.Nda
            ? [DeclarationPointUsage.Nda]
            : [DeclarationPointUsage.Both];

    const now = new Date();
    const common = {
      usage: In(usages),
      isActive: true,
      validFrom: LessThanOrEqual(now),
    };

    return this.declarationPointsRepository.find({
      where: [
        { ...common, validTo: IsNull() },
        { ...common, validTo: MoreThan(now) },
      ],
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  findAllForAdmin(): Promise<DeclarationPoint[]> {
    return this.declarationPointsRepository.find({
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  create(dto: CreateDeclarationPointDto): Promise<DeclarationPoint> {
    this.validateValidity(dto.validFrom, dto.validTo);
    return this.declarationPointsRepository.save(
      this.declarationPointsRepository.create(dto),
    );
  }

  async update(
    id: number,
    dto: UpdateDeclarationPointDto,
  ): Promise<DeclarationPoint> {
    const point = await this.findOne(id);
    this.validateValidity(
      dto.validFrom ?? point.validFrom,
      dto.validTo === undefined ? point.validTo : dto.validTo,
    );
    Object.assign(point, dto);
    return this.declarationPointsRepository.save(point);
  }

  private validateValidity(
    validFrom?: string | Date,
    validTo?: string | Date | null,
  ): void {
    if (validTo && validFrom && new Date(validTo) <= new Date(validFrom)) {
      throw new BadRequestException(
        'Az érvényesség végének későbbinek kell lennie a kezdeténél.',
      );
    }
  }

  async remove(id: number): Promise<void> {
    const point = await this.findOne(id);
    await this.declarationPointsRepository.softRemove(point);
  }

  private async findOne(id: number): Promise<DeclarationPoint> {
    const point = await this.declarationPointsRepository.findOneBy({ id });

    if (!point) {
      throw new NotFoundException(
        `A(z) ${id} azonosítójú nyilatkozati pont nem található.`,
      );
    }

    return point;
  }
}
