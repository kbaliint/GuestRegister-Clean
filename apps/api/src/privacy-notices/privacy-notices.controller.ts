import { Body, Controller, Get, Patch } from '@nestjs/common';

import { UpdatePrivacyNoticeDto } from './dto/update-privacy-notice.dto';
import { PrivacyNotice } from './entities/privacy-notice.entity';
import { PrivacyNoticesService } from './privacy-notices.service';

@Controller('privacy-notices')
export class PrivacyNoticesController {
  constructor(private readonly privacyNoticesService: PrivacyNoticesService) {}

  @Get('active')
  findActive(): Promise<PrivacyNotice> {
    return this.privacyNoticesService.findActive();
  }

  @Get('admin')
  findForAdmin(): Promise<PrivacyNotice> {
    return this.privacyNoticesService.findForAdmin();
  }

  @Patch('active')
  update(@Body() dto: UpdatePrivacyNoticeDto): Promise<PrivacyNotice> {
    return this.privacyNoticesService.update(dto);
  }
}
