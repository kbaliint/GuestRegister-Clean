import { BadRequestException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';

export const projectRoot = resolve(__dirname, '../../../..');

@Injectable()
export class DemoService {
  readonly enabled: boolean;
  get mockAuth(): boolean { return this.enabled && this.config.get('AUTH_MODE') !== 'keycloak'; }
  private readonly sessions = new Map<string, any>();
  get client(): string { return this.sessionData?.client; }
  private sessionData: any;

  constructor(private readonly config: ConfigService) {
    this.enabled = config.get('DEMO_MODE') === 'true';
    if (!this.enabled) return;
    const settings = this.read<any>('keycloak-demo-settings.json');
    const profile = this.read<any>('keycloak-profile.json');
    const user = this.read<any>('keycloak-app-user.json');
    const payload = this.read<any>('keycloak-token-payload.json');
    const client = settings.backend.AUTH_CLIENT;
    if (client !== settings.frontend.VITE_AUTH_CLIENT || profile.id !== user.id || payload.sub !== user.id ||
        JSON.stringify(payload.resource_access?.[client]?.roles) !== JSON.stringify(user.roles) ||
        !user.roles?.every((role: string) => settings.clientRoles.includes(role))) {
      throw new Error('Inconsistent demo identity fixtures.');
    }
    this.sessionData = { client, profile, user, payload };
  }

  read<T>(name: string): T {
    if (!this.enabled) throw new NotFoundException();
    return JSON.parse(readFileSync(resolve(this.config.get<string>('DEMO_DATA_DIR') ?? resolve(projectRoot, 'guestregister-demo-data'), name), 'utf8'));
  }

  session(role: 'admin' | 'porta' = 'admin') {
    if (!this.mockAuth) throw new NotFoundException();
    if (!['admin', 'porta'].includes(role)) throw new BadRequestException('Invalid demo role');
    const settings = this.read<any>('keycloak-demo-settings.json');
    const roles = settings.exampleRoleAssignments['demo.' + role];
    if (!Array.isArray(roles) || roles.length !== 1 || roles[0] !== role) throw new Error('Invalid demo role settings');
    const now = Math.floor(Date.now() / 1000);
    for (const [key, value] of this.sessions) if (value.payload.exp <= now) this.sessions.delete(key);
    const user = { ...this.sessionData.user, roles, username: 'demo.' + role,
      ...(role === 'porta' ? { id: '00000000-0000-4000-8000-000000000003', firstName: 'Elek', lastName: 'Teszt', name: 'Elek Teszt', monogram: 'ET', email: 'demo.porta@example.test' } : {}) };
    const accessToken = randomBytes(32).toString('hex');
    const session = { client: this.client, user, profile: { ...this.sessionData.profile, ...user }, accessToken,
      payload: { ...this.sessionData.payload, sub: user.id, preferred_username: user.username,
        given_name: user.firstName, family_name: user.lastName, name: user.name, email: user.email,
        resource_access: { [this.client]: { roles } }, iat: now, exp: now + 3600 } };
    this.sessions.set(accessToken, session);
    return structuredClone(session);
  }

  authenticate(token: string) {
    if (!this.mockAuth) throw new NotFoundException();
    const session = this.sessions.get(token);
    if (!session || session.payload.exp <= Date.now() / 1000) {
      this.sessions.delete(token);
      throw new UnauthorizedException();
    }
    return structuredClone(session);
  }

  logout(token: string) {
    this.authenticate(token);
    this.sessions.delete(token);
  }
}
