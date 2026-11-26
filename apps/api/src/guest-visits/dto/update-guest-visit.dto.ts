import { PartialType } from '@nestjs/mapped-types';

import { CreateGuestVisitDto } from './create-guest-visit.dto';

export class UpdateGuestVisitDto extends PartialType(CreateGuestVisitDto) {}
