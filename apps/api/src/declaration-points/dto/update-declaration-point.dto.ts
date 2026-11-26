import { PartialType } from '@nestjs/mapped-types';

import { CreateDeclarationPointDto } from './create-declaration-point.dto';

export class UpdateDeclarationPointDto extends PartialType(
  CreateDeclarationPointDto,
) {}
