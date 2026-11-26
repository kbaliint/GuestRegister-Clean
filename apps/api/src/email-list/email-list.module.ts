import {
  Body,
  Controller,
  Delete,
  Get,
  Module,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PdfAccessGuard, PdfRoles } from '../guest-pdfs/pdf-access.guard';
import { EmailAddressDto, EditEmailAddressDto } from './email-list.dto';
import { EmailRecipientList } from './email-list.entity';
import { EmailListService } from './email-list.service';

@Controller('email-list')
@UseGuards(PdfAccessGuard)
@PdfRoles('admin', 'superadmin')
class EmailListController {
  constructor(private readonly service: EmailListService) {}
  @Get()
  get() {
    return this.service.get();
  }
  @Post()
  add(@Body() dto: EmailAddressDto) {
    return this.service.change('add', dto.email);
  }
  @Patch()
  edit(@Body() dto: EditEmailAddressDto) {
    return this.service.change('edit', dto.email, dto.previousEmail);
  }
  @Delete()
  remove(@Body() dto: EmailAddressDto) {
    return this.service.change('remove', dto.email);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([EmailRecipientList])],
  controllers: [EmailListController],
  providers: [EmailListService, PdfAccessGuard],
})
export class EmailListModule {}
