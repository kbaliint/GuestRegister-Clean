import {
  IsBoolean,
  IsEnum,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

import { DeclarationPointSection } from '../enums/declaration-point-section.enum';
import { DeclarationPointUsage } from '../enums/declaration-point-usage.enum';

export class CreateDeclarationPointDto {
  @IsString()
  @IsNotEmpty()
  textHu: string;

  @IsString()
  @IsNotEmpty()
  textEn: string;

  @IsEnum(DeclarationPointUsage)
  usage: DeclarationPointUsage;

  @IsEnum(DeclarationPointSection)
  section: DeclarationPointSection;

  @IsInt()
  @Min(0)
  sortOrder: number;

  @IsBoolean()
  isRequired: boolean;

  @IsBoolean()
  isActive: boolean;

  @IsOptional()
  @IsBoolean()
  isExternalWorkerDirection?: boolean;

  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @IsOptional()
  @IsDateString()
  validTo?: string | null;
}
