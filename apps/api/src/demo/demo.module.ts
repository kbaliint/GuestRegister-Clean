import { Body, Controller, Delete, Get, Global, Header, Headers, HttpCode, Module, Post, UnauthorizedException } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { IsIn } from 'class-validator';
import { DemoService } from './demo.service';
import { DemoAccessGuard } from './demo-access.guard';
class DemoLoginDto { @IsIn(['admin', 'porta']) role: 'admin' | 'porta'; }
function bearer(value?: string) {
  if (!value || !/^Bearer \S+$/i.test(value)) throw new UnauthorizedException();
  return value.split(' ')[1];
}
@Controller('demo')
export class DemoController {
  constructor(private readonly demo: DemoService) {}
  @Post('session')
  @Header('Cache-Control', 'no-store')
  login(@Body() body: DemoLoginDto) { return this.demo.session(body.role); }
  @Get('session')
  @Header('Cache-Control', 'no-store')
  session(@Headers('authorization') authorization?: string) { return this.demo.authenticate(bearer(authorization)); }
  @Delete('session')
  @HttpCode(204)
  logout(@Headers('authorization') authorization?: string) { this.demo.logout(bearer(authorization)); }
}
@Global()
@Module({ controllers: [DemoController], providers: [DemoService, { provide: APP_GUARD, useClass: DemoAccessGuard }], exports: [DemoService] })
export class DemoModule {}
