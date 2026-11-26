import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';

import { AcceptDeclarationsDto } from './dto/accept-declarations.dto';
import { GuestVisitDeclaration } from './entities/guest-visit-declaration.entity';
import { GuestVisitDeclarationsService } from './guest-visit-declarations.service';

@Controller('guest-visits/:guestVisitId/declarations')
export class GuestVisitDeclarationsController {
  constructor(
    private readonly guestVisitDeclarationsService: GuestVisitDeclarationsService,
  ) {}

  @Get()
  findAccepted(
    @Param('guestVisitId', ParseIntPipe) guestVisitId: number,
  ): Promise<GuestVisitDeclaration[]> {
    return this.guestVisitDeclarationsService.findAccepted(guestVisitId);
  }

  @Post()
  accept(
    @Param('guestVisitId', ParseIntPipe) guestVisitId: number,
    @Body() dto: AcceptDeclarationsDto,
  ): Promise<GuestVisitDeclaration[]> {
    return this.guestVisitDeclarationsService.accept(guestVisitId, dto);
  }
}
