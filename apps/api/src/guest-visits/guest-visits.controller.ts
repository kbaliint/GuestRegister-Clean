import {
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import { PdfAccessGuard, PdfRoles } from '../guest-pdfs/pdf-access.guard';
import { CreateGuestVisitDto } from './dto/create-guest-visit.dto';
import { CreateGuestVisitsDto } from './dto/create-guest-visits.dto';
import { GuestVisit } from './entities/guest-visit.entity';
import { GuestVisitsService } from './guest-visits.service';
import { UpdateGuestVisitDto } from './dto/update-guest-visit.dto';
import { UpdateGuestIdentityDto } from './dto/update-guest-identity.dto';
import { UpdatePresentGuestDto } from './dto/update-present-guest.dto';
import { UpdateSignatureDto } from './dto/update-signature.dto';

@Controller('guest-visits')
export class GuestVisitsController {
  constructor(private readonly guestVisitsService: GuestVisitsService) {}

  @Post()
  create(@Body() dto: CreateGuestVisitDto): Promise<GuestVisit> {
    return this.guestVisitsService.create(dto);
  }

  @Post('bulk')
  createMany(@Body() dto: CreateGuestVisitsDto) {
    return this.guestVisitsService.createMany(dto);
  }

  @Get()
  findAll(): Promise<GuestVisit[]> {
    return this.guestVisitsService.findAll();
  }

  @Get('admin/list')
  findAdminPage(
    @Query('offset', new DefaultValuePipe(0), ParseIntPipe) offset: number,
    @Query('limit', new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
    @Query('companyName') companyName?: string,
    @Query('guestName') guestName?: string,
    @Query('visitPurpose') visitPurpose?: string,
    @Query('hostDepartment') hostDepartment?: string,
    @Query('departed') departed?: string,
  ) {
    return this.guestVisitsService.findAdminPage({
      offset,
      limit,
      search,
      status,
      sortField,
      sortOrder,
      companyName,
      guestName,
      visitPurpose,
      hostDepartment,
      departed: departed === 'true',
    });
  }

  @Get(':id/pdf-data')
  @UseGuards(PdfAccessGuard)
  @PdfRoles('porta', 'admin', 'superadmin')
  getPdfData(@Param('id', ParseIntPipe) id: number) {
    return this.guestVisitsService.getPdfData(id);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number): Promise<GuestVisit> {
    return this.guestVisitsService.findOne(id);
  }
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGuestIdentityDto,
  ): Promise<GuestVisit> {
    return this.guestVisitsService.update(id, dto);
  }

  @Patch(':id/present')
  @UseGuards(PdfAccessGuard)
  @PdfRoles('porta', 'admin', 'superadmin')
  updatePresent(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePresentGuestDto,
  ): Promise<GuestVisit> {
    return this.guestVisitsService.updatePresent(id, dto);
  }

  @Patch('admin/:id')
  @UseGuards(PdfAccessGuard)
  @PdfRoles('admin', 'superadmin')
  updateAdmin(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGuestVisitDto,
  ): Promise<GuestVisit> {
    return this.guestVisitsService.update(id, dto, true);
  }

  @Patch(':id/signature')
  @UseGuards(PdfAccessGuard)
  @PdfRoles('porta', 'admin', 'superadmin')
  updateSignature(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateSignatureDto,
  ): Promise<GuestVisit> {
    return this.guestVisitsService.updateSignature(id, dto);
  }

  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number): Promise<GuestVisit> {
    return this.guestVisitsService.cancel(id);
  }

  @Patch(':id/check-out')
  @UseGuards(PdfAccessGuard)
  @PdfRoles('porta', 'admin', 'superadmin')
  checkOut(@Param('id', ParseIntPipe) id: number): Promise<GuestVisit> {
    return this.guestVisitsService.checkOut(id);
  }
}
