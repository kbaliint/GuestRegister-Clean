import { IsDateString, IsObject, IsOptional } from 'class-validator';

import type {
  PrivacyNoticeContent,
  PrivacyNoticeContentValidity,
} from '../entities/privacy-notice.entity';

export class UpdatePrivacyNoticeDto {
  @IsObject()
  contentHu: PrivacyNoticeContent;

  @IsObject()
  contentEn: PrivacyNoticeContent;

  @IsOptional()
  @IsObject()
  contentValidity?: PrivacyNoticeContentValidity;

  @IsOptional()
  @IsDateString()
  validFrom?: string;

  @IsOptional()
  @IsDateString()
  validTo?: string | null;
}
