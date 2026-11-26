import { PartialType, PickType } from '@nestjs/mapped-types';
import { CreateGuestVisitDto } from './create-guest-visit.dto';

export class UpdateGuestIdentityDto extends PartialType(
  PickType(CreateGuestVisitDto, ['lastName', 'firstName', 'companyName', 'licensePlate'] as const),
) {}
