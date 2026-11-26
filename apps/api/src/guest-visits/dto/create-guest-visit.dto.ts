import {
  IsBoolean,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPhoneNumber,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class CreateGuestVisitDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  companyName: string;

  @IsDateString()
  arrivalAt: string;

  @IsOptional()
  @IsDateString()
  departureAt?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  hostPersonName?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  hostPersonId?: number;

  @IsOptional()
  @ValidateIf((_object, value: unknown) => value !== '')
  @IsPhoneNumber()
  phoneNumber?: string;

  @IsInt()
  visitPurposeId: number;

  @IsInt()
  hostDepartmentId: number;

  @IsBoolean()
  requiresWorkwear: boolean;

  @IsBoolean()
  requiresParking: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  licensePlate?: string;

  @IsOptional()
  @IsBoolean()
  isExternalMaintenance?: boolean;

  @IsBoolean()
  requiresPlantAccess: boolean;

  @IsBoolean()
  requiresVisitorCorridor: boolean;
}
