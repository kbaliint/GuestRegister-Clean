import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { GuestPdf } from './guest-pdf.entity';
import { GuestPdfsController } from './guest-pdfs.controller';
import { GuestPdfsService } from './guest-pdfs.service';
import { PdfAccessGuard } from './pdf-access.guard';
@Module({
  imports: [TypeOrmModule.forFeature([GuestPdf, GuestVisit])],
  controllers: [GuestPdfsController],
  providers: [GuestPdfsService, PdfAccessGuard],
  exports: [PdfAccessGuard],
})
export class GuestPdfsModule {}
