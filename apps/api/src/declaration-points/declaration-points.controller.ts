import {
  Body,
  Controller,
  DefaultValuePipe,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { CreateDeclarationPointDto } from './dto/create-declaration-point.dto';
import { UpdateDeclarationPointDto } from './dto/update-declaration-point.dto';
import { DeclarationPoint } from './entities/declaration-point.entity';
import { DeclarationPointUsage } from './enums/declaration-point-usage.enum';
import { DeclarationPointsService } from './declaration-points.service';

@Controller('declaration-points')
export class DeclarationPointsController {
  constructor(
    private readonly declarationPointsService: DeclarationPointsService,
  ) {}

  @Get('admin')
  findAllForAdmin(): Promise<DeclarationPoint[]> {
    return this.declarationPointsService.findAllForAdmin();
  }

  @Get()
  findAll(
    @Query(
      'usage',
      new DefaultValuePipe(DeclarationPointUsage.Declaration),
      new ParseEnumPipe(DeclarationPointUsage),
    )
    usage: DeclarationPointUsage,
  ): Promise<DeclarationPoint[]> {
    return this.declarationPointsService.findAll(usage);
  }

  @Post()
  create(@Body() dto: CreateDeclarationPointDto): Promise<DeclarationPoint> {
    return this.declarationPointsService.create(dto);
  }

  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDeclarationPointDto,
  ): Promise<DeclarationPoint> {
    return this.declarationPointsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number): Promise<void> {
    return this.declarationPointsService.remove(id);
  }
}
