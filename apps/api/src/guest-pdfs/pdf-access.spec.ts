import { DemoService } from '../demo/demo.service';
import { DemoAccessGuard } from '../demo/demo-access.guard';
import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { createServer, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { raw } from 'express';
import { PdfAccessGuard } from './pdf-access.guard';
import { GuestPdfsController } from './guest-pdfs.controller';
import { GuestPdfsService } from './guest-pdfs.service';

// Exercise the real guard and HTTP endpoints using signed JWTs and a local JWKS server.
describe('PDF route authorization', () => {
  let app: INestApplication;
  let jwksServer: Server;
  let jose: typeof import('jose');
  let keys: Awaited<ReturnType<(typeof import('jose'))['generateKeyPair']>>;
  let issuer: string;
  const pdf = Buffer.from('%PDF-1.4\ntest\n%%EOF');
  const service = {
    info: jest.fn().mockResolvedValue({ savedAt: null }),
    get: jest.fn().mockResolvedValue(pdf),
    save: jest.fn().mockResolvedValue(pdf),
  };

  beforeAll(async () => {
    jose = await import('jose');
    keys = await jose.generateKeyPair('RS256');
    const jwk = {
      ...(await jose.exportJWK(keys.publicKey)),
      kid: 'test',
      alg: 'RS256',
      use: 'sig',
    };
    jwksServer = createServer((_req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ keys: [jwk] }));
    });
    await new Promise<void>((resolve) =>
      jwksServer.listen(0, '127.0.0.1', resolve),
    );
    issuer = `http://127.0.0.1:${(jwksServer.address() as AddressInfo).port}/realms/test`;
    const module = await Test.createTestingModule({
      controllers: [GuestPdfsController],
      providers: [
        PdfAccessGuard,
        {
          provide: ConfigService,
          useValue: new ConfigService({
            AUTH_ISSUER: issuer,
            AUTH_CLIENT: 'visitors',
          }),
        },
        { provide: GuestPdfsService, useValue: service },
      ],
    }).compile();
    app = module.createNestApplication();
    app.use(
      '/guest-visits/:id/pdf',
      raw({ type: 'application/pdf', limit: '10mb' }),
    );
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
    await new Promise<void>((resolve) => jwksServer?.close(() => resolve()));
  });
  beforeEach(() => jest.clearAllMocks());

  async function token(role: string, overrides = {}, expired = false) {
    return new jose.SignJWT({
      typ: 'Bearer',
      azp: 'visitors',
      resource_access: { visitors: { roles: [role] } },
      ...overrides,
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'test' })
      .setIssuer(issuer)
      .setSubject('operator-1')
      .setIssuedAt()
      .setExpirationTime(expired ? '0s' : '5m')
      .sign(keys.privateKey);
  }
  it('protects demo data with real signed tokens and disables passwordless sessions', async () => {
    const config = new ConfigService({ DEMO_MODE: 'true', AUTH_MODE: 'keycloak', AUTH_ISSUER: issuer, AUTH_CLIENT: 'visitors', AUTH_AUDIENCE: 'visitors' });
    const demo = new DemoService(config);
    expect(() => demo.session('admin')).toThrow();
    expect(() => demo.authenticate('anything')).toThrow();
    const guard = new DemoAccessGuard(demo, config);
    const ctx = (value: string, path = '/guest-visits') => ({ switchToHttp: () => ({ getRequest: () => ({ method: 'GET', path, headers: { authorization: 'Bearer ' + value } }) }) }) as any;
    await expect(guard.canActivate(ctx(await token('porta', { aud: 'visitors' })))).resolves.toBe(true);
    await expect(guard.canActivate(ctx(await token('porta', { aud: 'visitors' }), '/declaration-points/admin'))).rejects.toThrow();
    await expect(guard.canActivate(ctx(await token('admin', { aud: 'visitors' }), '/declaration-points/admin'))).resolves.toBe(true);
    await expect(guard.canActivate(ctx(await token('admin', { aud: 'other' })))).rejects.toThrow();
    await expect(guard.canActivate(ctx(await token('admin', { aud: 'visitors' }, true)))).rejects.toThrow();
    await expect(guard.canActivate(ctx(await token('user', { aud: 'visitors' })))).rejects.toThrow();
    await expect(guard.canActivate(ctx('forged.token.value'))).rejects.toThrow();
  });
  it.each(['get', 'put'] as const)('rejects anonymous %s', async (method) => {
    await request(app.getHttpServer())
      [method]('/guest-visits/1/pdf')
      .expect(401);
    expect(service.get).not.toHaveBeenCalled();
    expect(service.save).not.toHaveBeenCalled();
  });
  it('rejects forged tokens', async () => {
    await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth('fake.token.signature', { type: 'bearer' })
      .expect(401);
  });
  it('rejects expired tokens', async () => {
    await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth(await token('admin', {}, true), { type: 'bearer' })
      .expect(401);
  });
  it('rejects another client', async () => {
    await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth(await token('admin', { azp: 'other' }), { type: 'bearer' })
      .expect(401);
  });
  it('rejects ID tokens', async () => {
    await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth(await token('admin', { typ: 'ID' }), { type: 'bearer' })
      .expect(401);
  });
  it('rejects ordinary users', async () => {
    await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth(await token('user'), { type: 'bearer' })
      .expect(403);
  });
  it.each(['pdf', 'pdf-info'])(
    'denies porta archive access to %s',
    async (endpoint) => {
      await request(app.getHttpServer())
        .get(`/guest-visits/1/${endpoint}`)
        .auth(await token('porta'), { type: 'bearer' })
        .expect(403);
      expect(service.get).not.toHaveBeenCalled();
      expect(service.info).not.toHaveBeenCalled();
    },
  );
  it('allows porta to upload and receive their saved PDF', async () => {
    await request(app.getHttpServer())
      .put('/guest-visits/1/pdf')
      .auth(await token('porta'), { type: 'bearer' })
      .set('Content-Type', 'application/pdf')
      .send(pdf)
      .expect(200);
    expect(service.save).toHaveBeenCalledWith(1, pdf, 'operator-1');
  });
  it.each(['admin', 'superadmin'])('allows %s download', async (role) => {
    const response = await request(app.getHttpServer())
      .get('/guest-visits/1/pdf')
      .auth(await token(role), { type: 'bearer' })
      .expect(200);
    expect(response.headers['content-type']).toContain('application/pdf');
    expect(response.headers['cache-control']).toBe('private, no-store');
    expect(service.get).toHaveBeenCalledWith(1);
  });
});
