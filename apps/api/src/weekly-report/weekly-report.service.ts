import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { createTransport } from 'nodemailer';
import { isEmail } from 'class-validator';
import { GuestVisit } from '../guest-visits/entities/guest-visit.entity';
import { EmailRecipientList } from '../email-list/email-list.entity';
import { reportWindow, renderReport } from './report';

@Injectable()
export class WeeklyReportService
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(WeeklyReportService.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap() {
    if (this.config.get('DEMO_MODE') === 'true') return;
    if (this.config.get<string>('WEEKLY_REPORT_ENABLED') !== 'true') return;
    this.logger.log('Daily report scheduler enabled: every day 06:30 Europe/Budapest.');
    this.timer = setInterval(() => void this.tick(), 30_000);
    this.timer.unref();
    void this.tick();
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async preview(now = new Date()) {
    const { start, end } = reportWindow(now);
    const guests = await this.dataSource
      .getRepository(GuestVisit)
      .createQueryBuilder('visit')
      .leftJoinAndSelect('visit.visitPurpose', 'purpose')
      .leftJoinAndSelect('visit.hostDepartment', 'department')
      .where('visit.registrationStatus = :status', { status: 'DRAFT' })
      .andWhere('(visit.requiresPlantAccess = true OR visit.requiresVisitorCorridor = true)')
      .orderBy('visit.arrivalAt', 'ASC')
      .addOrderBy('visit.id', 'ASC')
      .getMany();
    return {
      start,
      endExclusive: end,
      count: guests.length,
      ...renderReport(start, end, guests),
    };
  }

  async tick(now = new Date()) {
    if (
      this.config.get('DEMO_MODE') === 'true' ||
      this.running ||
      this.config.get<string>('WEEKLY_REPORT_ENABLED') !== 'true' ||
      !reportWindow(now).due
    )
      return;
    this.running = true;
    let claimed = false;
    const { start } = reportWindow(now);
    try {
      const host = this.config.get<string>('SMTP_HOST');
      const from = this.config.get<string>('SMTP_FROM');
      const port = Number(this.config.get<string>('SMTP_PORT') ?? '587');
      const user = this.config.get<string>('SMTP_USER');
      const pass = this.config.get<string>('SMTP_PASSWORD');
      if (
        !host ||
        !from ||
        !isEmail(from) ||
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535 ||
        Boolean(user) !== Boolean(pass)
      )
        throw new Error('SMTP_CONFIGURATION');
      const list = await this.dataSource
        .getRepository(EmailRecipientList)
        .findOneByOrFail({ id: 1 });
      const recipients = [
        ...new Set(
          list.addresses
            .split(';')
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ];
      if (!recipients.length) {
        this.logger.warn('Daily report skipped: recipient list is empty.');
        return;
      }
      if (!recipients.every((value) => isEmail(value)))
        throw new Error('INVALID_RECIPIENTS');
      const report = await this.preview(now);
      const rows: { week_start: string }[] = await this.dataSource.query(
        "INSERT INTO weekly_report_runs (week_start, status) VALUES ($1, 'sending') ON CONFLICT DO NOTHING RETURNING week_start",
        [start],
      );
      if (!rows.length) return;
      claimed = true;
      const transport = createTransport({
        host,
        port,
        // The internal SMTP relay uses no STARTTLS.
        ignoreTLS: true,
        secure: this.config.get<string>('SMTP_SECURE') === 'true',
        requireTLS: this.config.get<string>('SMTP_REQUIRE_TLS') !== 'false',
        ...(user ? { auth: { user, pass } } : {}),
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 60_000,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      try {
        const result = await transport.sendMail({
          from,
          bcc: recipients,
          subject: report.subject,
          text: report.text,
          html: report.html,
        });
        const status = result.rejected.length ? 'partial' : 'sent';
        await this.dataSource.query(
          'UPDATE weekly_report_runs SET status = $2, finished_at = now() WHERE week_start = $1',
          [start, status],
        );
        this.logger.log(
          `Daily report ${start}: ${status}; ${report.count} guests.`,
        );
      } finally {
        transport.close();
      }
    } catch {
      // SMTP errors can contain credentials or recipient data; do not log the raw exception.
      if (claimed) {
        try {
          await this.dataSource.query(
            "UPDATE weekly_report_runs SET status = 'failed', finished_at = now() WHERE week_start = $1",
            [start],
          );
        } catch {
          this.logger.error('Daily report run status could not be persisted.');
        }
      }
      this.logger.error(
        'Daily report failed. Check SMTP configuration, database and mail-server logs. No automatic resend after an SMTP attempt.',
      );
    } finally {
      this.running = false;
    }
  }
}
