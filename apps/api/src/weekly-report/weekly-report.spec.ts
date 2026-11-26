import { ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { reportWindow, renderReport, ReportGuest } from './report';
import { WeeklyReportService } from './weekly-report.service';
import { createTransport } from 'nodemailer';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));

describe('Daily report', () => {
  it('runs daily at 06:30 Budapest time, including weekends and daylight saving changes', () => {
    for (const time of ['2026-01-05T05:30:00Z', '2026-07-07T04:30:00Z', '2026-07-11T04:30:00Z', '2026-03-29T04:30:00Z', '2026-10-25T05:30:00Z']) {
      expect(reportWindow(new Date(time)).due).toBe(true);
      expect(reportWindow(new Date(new Date(time).getTime() - 60_000)).due).toBe(false);
      expect(reportWindow(new Date(new Date(time).getTime() + 60_000)).due).toBe(false);
    }
  });
  it('renders the empty notification and escapes guest data', () => {
    expect(renderReport('2026-09-14', '2026-09-28', []).subject).toContain(
      'Nincs érkező vendég',
    );
    const guest: ReportGuest = {
      lastName: '<script>',
      firstName: '&',
      companyName: 'Company',
      requiresPlantAccess: true,
      requiresVisitorCorridor: false,
      arrivalAt: new Date('2026-09-14T04:30:00Z'),
      departureAt: null,
      hostPersonName: null,
      visitPurpose: { nameHu: 'Audit' },
      hostDepartment: { nameHu: 'QA' },
    };
    const result = renderReport('2026-09-14', '2026-09-28', [guest]);
    expect(result.html).toContain('&lt;script&gt;');
    expect(result.html).not.toContain('<script>');
    expect(result.subject).toContain('2026-09-14');
    expect(result.text).toContain('Gyártási terület');
    const corridor = renderReport('2026-09-14', '2026-09-15', [{ ...guest, requiresPlantAccess: false, requiresVisitorCorridor: true }]);
    expect(corridor.text).toContain('Látogatói folyosó');
    expect(corridor.html).toContain('Látogatói folyosó');
  });
  it('selects arriving DRAFT guests requiring plant or corridor access without a date restriction', async () => {
    const query: any = { getMany: jest.fn().mockResolvedValue([]) };
    for (const method of ['leftJoinAndSelect', 'where', 'andWhere', 'orderBy', 'addOrderBy']) query[method] = jest.fn().mockReturnValue(query);
    const source = { getRepository: () => ({ createQueryBuilder: () => query }) } as unknown as DataSource;
    const service = new WeeklyReportService(source, new ConfigService());
    const result = await service.preview(new Date('2026-09-16T04:30:00Z'));
    expect(query.where).toHaveBeenCalledWith('visit.registrationStatus = :status', { status: 'DRAFT' });
    expect(query.andWhere).toHaveBeenCalledTimes(1);
    expect(query.andWhere).toHaveBeenCalledWith('(visit.requiresPlantAccess = true OR visit.requiresVisitorCorridor = true)');
    expect(result.count).toBe(0);
    expect(result.start).toBe('2026-09-16');
  });
  function setup(enabled = true, claim = true) {
    const sendMail = jest.fn().mockResolvedValue({ rejected: [] });
    (createTransport as jest.Mock).mockReturnValue({
      sendMail,
      close: jest.fn(),
    });
    const query = jest
      .fn()
      .mockResolvedValue(claim ? [{ week_start: '2026-09-14' }] : []);
    const source = {
      query,
      getRepository: () => ({
        findOneByOrFail: () =>
          Promise.resolve({ addresses: 'recipient@example.com' }),
      }),
    } as unknown as DataSource;
    const config = new ConfigService({
      WEEKLY_REPORT_ENABLED: enabled ? 'true' : 'false',
      SMTP_HOST: 'smtp.example.com',
      SMTP_FROM: 'sender@example.com',
    });
    const service = new WeeklyReportService(source, config);
    jest.spyOn(service, 'preview').mockResolvedValue({
      start: '2026-09-14',
      endExclusive: '2026-09-28',
      count: 0,
      ...renderReport('2026-09-14', '2026-09-28', []),
    });
    return { service, sendMail, query };
  }
  it('never sends when disabled or when the day is already claimed', async () => {
    for (const [enabled, claim] of [
      [false, true],
      [true, false],
    ]) {
      const { service, sendMail } = setup(enabled, claim);
      await service.tick(new Date('2026-09-14T04:30:00Z'));
      expect(sendMail).not.toHaveBeenCalled();
    }
  });
  it('sends the empty report to the recipient list and records success', async () => {
    const { service, sendMail, query } = setup();
    await service.tick(new Date('2026-09-14T04:30:00Z'));
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        bcc: ['recipient@example.com'],
        subject: 'Nincs érkező vendég (2026-09-14)',
      }),
    );
    expect(query).toHaveBeenLastCalledWith(expect.any(String), [
      '2026-09-14',
      'sent',
    ]);
  });
  it('records partial delivery and does not call it successful', async () => {
    const { service, sendMail, query } = setup();
    sendMail.mockResolvedValue({ rejected: ['recipient@example.com'] });
    await service.tick(new Date('2026-09-14T04:30:00Z'));
    expect(query).toHaveBeenLastCalledWith(expect.any(String), [
      '2026-09-14',
      'partial',
    ]);
  });
  it('records failed delivery without leaking the SMTP exception', async () => {
    const { service, sendMail, query } = setup();
    sendMail.mockRejectedValue(new Error('private SMTP information'));
    await service.tick(new Date('2026-09-14T04:30:00Z'));
    expect(query).toHaveBeenLastCalledWith(
      expect.stringContaining("status = 'failed'"),
      ['2026-09-14'],
    );
  });
});
