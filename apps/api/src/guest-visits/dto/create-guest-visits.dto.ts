import { OmitType } from '@nestjs/mapped-types';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

import { CreateGuestVisitDto } from './create-guest-visit.dto';

export class CreateGuestVisitsDto extends OmitType(CreateGuestVisitDto, [
  'lastName',
  'firstName',
] as const) {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(100)
  @ArrayUnique((name: string) => name.trim().toLocaleLowerCase('hu'))
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(200, { each: true })
  names: string[];
}
