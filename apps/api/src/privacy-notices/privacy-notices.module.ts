import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { PrivacyNotice } from './entities/privacy-notice.entity';
import { PrivacyNoticesController } from './privacy-notices.controller';
import { PrivacyNoticesService } from './privacy-notices.service';

@Module({
  imports: [TypeOrmModule.forFeature([PrivacyNotice])],
  controllers: [PrivacyNoticesController],
  providers: [PrivacyNoticesService],
  exports: [PrivacyNoticesService],
})
export class PrivacyNoticesModule {}
