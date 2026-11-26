import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import axios from 'axios';
import { createTransport } from 'nodemailer';
import { WeeklyReportService } from '../weekly-report/weekly-report.service';
import { DemoService } from './demo.service';
import { DemoSysApiService } from './demo-sys-api.service';
import { PdfAccessGuard } from '../guest-pdfs/pdf-access.guard';
import type { CreateSisVisitor } from '../sys-api/sys-api.types';

jest.mock('axios');
jest.mock('nodemailer');
describe('isolated demo integrations', () => {
  let config: ConfigService;
  let demo: DemoService;
  beforeEach(() => {
    config = new ConfigService({ DEMO_MODE: 'true' });
    demo = new DemoService(config);
    jest.clearAllMocks();
  });

  it('keeps fixture roles and identity but never uses the example token as a bearer credential', () => {
    const session = demo.session();
    expect(session.user.id).toBe(session.profile.id);
    expect(session.payload.sub).toBe(session.user.id);
    expect(session.payload.resource_access[session.client].roles).toEqual(session.user.roles);
    expect(session.payload.iat).toBeLessThanOrEqual(Date.now() / 1000);
    expect(session.accessToken).toMatch(/^[a-f0-9]{64}$/);
    expect(() => demo.authenticate(JSON.stringify(session.payload))).toThrow(UnauthorizedException);
    expect(() => new DemoService(new ConfigService()).session()).toThrow(NotFoundException);
  });

  it('serves only host directory data and rejects card/visitor operations without HTTP', async () => {
    const sys = new DemoSysApiService(config, demo);
    const persons = await sys.get<{ PersonList: Array<{ Phone: string }> }>('/persons');
    expect(persons.PersonList.length).toBeGreaterThan(0);
    expect(persons.PersonList.every(person => person.Phone === '')).toBe(true);
    expect(await sys.get('/departments')).toEqual(demo.read('departments.json'));
    await expect(sys.getCardIdByNumber(1)).rejects.toBeInstanceOf(NotFoundException);
    await expect(sys.createVisitor({} as CreateSisVisitor)).rejects.toBeInstanceOf(NotFoundException);
    await expect(sys.deleteVisitor(1)).rejects.toBeInstanceOf(NotFoundException);
    await expect(sys.get('https://external.example/persons')).rejects.toBeInstanceOf(NotFoundException);
    expect(axios.request).not.toHaveBeenCalled();
    expect(axios.post).not.toHaveBeenCalled();
  });

  it('never sends scheduled mail in demo mode even with the normal mail flag enabled', async () => {
    const mailConfig = new ConfigService({ DEMO_MODE: 'true', WEEKLY_REPORT_ENABLED: 'true' });
    const query = jest.fn();
    const reports = new WeeklyReportService({ query } as any, mailConfig);
    reports.onApplicationBootstrap();
    await reports.tick(new Date('2026-09-21T04:30:00Z'));
    reports.onModuleDestroy();
    expect(query).not.toHaveBeenCalled();
    expect(createTransport).not.toHaveBeenCalled();
  });

  it('retains backend role checks and PDF owner identity in demo mode', async () => {
    const reflector = new Reflector();
    const roles = jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['admin']);
    const guard = new PdfAccessGuard(config, reflector, demo);
    const request = { headers: { authorization: 'Bearer ' + demo.session().accessToken }, pdfUserId: undefined };
    const context = { switchToHttp: () => ({ getRequest: () => request }), getHandler: () => ({}), getClass: () => ({}) } as any;
    expect(await guard.canActivate(context)).toBe(true);
    expect(request.pdfUserId).toBe(demo.session().user.id);
    const normalGuard = new PdfAccessGuard(new ConfigService({ DEMO_MODE: 'false', AUTH_ISSUER: 'http://127.0.0.1:9/realms/test', AUTH_CLIENT: 'guestregister-demo' }), reflector, demo);
    await expect(normalGuard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    roles.mockReturnValue(['superadmin']);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
    request.headers.authorization = 'Bearer forged';
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
    request.headers.authorization = '';
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
