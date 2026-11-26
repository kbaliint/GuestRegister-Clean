import { Controller, Get, Module, UseGuards } from '@nestjs/common';
import { PdfAccessGuard, PdfRoles } from '../guest-pdfs/pdf-access.guard';
import { WeeklyReportService } from './weekly-report.service';

@Controller('email-list/weekly-report')
@UseGuards(PdfAccessGuard)
@PdfRoles('admin', 'superadmin')
class WeeklyReportController {
  constructor(private readonly reports: WeeklyReportService) {}
  @Get('preview')
  preview() {
    return this.reports.preview();
  }
}

@Module({
  controllers: [WeeklyReportController],
  providers: [WeeklyReportService, PdfAccessGuard],
})
export class WeeklyReportModule {}
