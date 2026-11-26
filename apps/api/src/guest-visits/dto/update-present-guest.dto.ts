import { IntersectionType, PickType } from '@nestjs/mapped-types';
import { UpdateGuestIdentityDto } from './update-guest-identity.dto';
import { UpdateSignatureDto } from './update-signature.dto';

export class UpdatePresentGuestDto extends IntersectionType(
  UpdateGuestIdentityDto,
  PickType(UpdateSignatureDto, ['cardNumber'] as const),
) {}
