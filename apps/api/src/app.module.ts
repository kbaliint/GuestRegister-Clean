import { DemoModule } from './demo/demo.module';
import { WeeklyReportModule } from './weekly-report/weekly-report.module';
import { EmailListModule } from './email-list/email-list.module';
import { Module } from '@nestjs/common';
import { SysApiModule } from './sys-api/sys-api.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { GuestVisitsModule } from './guest-visits/guest-visits.module';
import { VisitPurposesModule } from './visit-purposes/visit-purposes.module';
import { HostDepartmentsModule } from './host-departments/host-departments.module';
import { DeclarationPointsModule } from './declaration-points/declaration-points.module';
import { GuestVisitDeclarationsModule } from './guest-visit-declarations/guest-visit-declarations.module';
import { PrivacyNoticesModule } from './privacy-notices/privacy-notices.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        url: configService.getOrThrow<string>('DATABASE_URL'),
        autoLoadEntities: true,
        synchronize: false,
      }),
    }),
    DemoModule,
    ...(process.env.DEMO_MODE === 'true' ? [] : [WeeklyReportModule, EmailListModule]),
    SysApiModule,
    GuestVisitsModule,
    VisitPurposesModule,
    HostDepartmentsModule,
    DeclarationPointsModule,
    GuestVisitDeclarationsModule,
    PrivacyNoticesModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
