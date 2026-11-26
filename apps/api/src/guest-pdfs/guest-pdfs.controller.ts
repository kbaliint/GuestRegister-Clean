import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseIntPipe,
  Put,
  Req,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { PdfAccessGuard, PdfRoles } from './pdf-access.guard';
import { GuestPdfsService } from './guest-pdfs.service';
@Controller('guest-visits')
@UseGuards(PdfAccessGuard)
export class GuestPdfsController {
  constructor(private readonly pdfs: GuestPdfsService) {}
  @Get(':id/pdf-info')
  @PdfRoles('admin', 'superadmin')
  @Header('Cache-Control', 'private, no-store')
  info(@Param('id', ParseIntPipe) id: number) {
    return this.pdfs.info(id);
  }
  @Get(':id/pdf')
  @PdfRoles('admin', 'superadmin')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async get(@Param('id', ParseIntPipe) id: number) {
    return this.file(id, await this.pdfs.get(id));
  }
  @Put(':id/pdf')
  @PdfRoles('porta', 'admin', 'superadmin')
  @Header('Cache-Control', 'private, no-store')
  @Header('X-Content-Type-Options', 'nosniff')
  async save(
    @Param('id', ParseIntPipe) id: number,
    @Body() content: Buffer,
    @Req() request: Request & { pdfUserId: string },
  ) {
    return this.file(id, await this.pdfs.save(id, content, request.pdfUserId));
  }
  private file(id: number, content: Buffer) {
    return new StreamableFile(content, {
      type: 'application/pdf',
      disposition: `attachment; filename="nissin-${id}.pdf"`,
    });
  }
}
