import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SysApiController } from './sys-api.controller';
import { SysApiService } from './sys-api.service';

import { DemoService } from '../demo/demo.service';
import { DemoSysApiService } from '../demo/demo-sys-api.service';

@Module({
  imports: [ConfigModule],
  controllers: [SysApiController],
  providers: [{
    provide: SysApiService,
    inject: [ConfigService, DemoService],
    useFactory: (config: ConfigService, demo: DemoService) => demo.enabled
      ? new DemoSysApiService(config, demo) : new SysApiService(config),
  }],
  exports: [SysApiService],
})
export class SysApiModule {}
