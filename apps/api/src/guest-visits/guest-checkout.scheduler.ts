import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { GuestVisitsService } from './guest-visits.service';

@Injectable()
export class GuestCheckoutScheduler implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(GuestCheckoutScheduler.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(private readonly visits: GuestVisitsService) {}

  onApplicationBootstrap() {
    // Catch up after downtime, then check once per minute without overlapping runs.
    void this.run();
    this.timer = setInterval(() => void this.run(), 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async run() {
    if (this.running) return;
    this.running = true;
    try {
      const count = await this.visits.checkOutOverdue();
      if (count) this.logger.log(`Automatically checked out ${count} overdue visit(s).`);
    } catch (error) {
      // Log only the database error code, never query parameters or credentials.
      const code = (error as { driverError?: { code?: unknown } } | null)?.driverError?.code;
      const detail = typeof code === 'string' && /^[A-Z0-9]{5}$/.test(code)
        ? ' Database error code: ' + code + '.' : '';
      this.logger.error('Automatic checkout failed; retrying at the next scheduled check.' + detail);
    } finally {
      this.running = false;
    }
  }
}
