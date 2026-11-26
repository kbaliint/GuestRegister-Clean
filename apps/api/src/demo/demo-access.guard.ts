import { CanActivate, ExecutionContext, ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { PdfAccessGuard } from '../guest-pdfs/pdf-access.guard';
import { DemoService } from './demo.service';

@Injectable()
export class DemoAccessGuard implements CanActivate {
  private readonly keycloak: PdfAccessGuard;
  constructor(private readonly demo: DemoService, @Optional() config?: ConfigService) {
    this.keycloak = new PdfAccessGuard(config ?? new ConfigService(), new Reflector());
  }
  canActivate(context: ExecutionContext) {
    if (!this.demo.enabled) return true;
    const request = context.switchToHttp().getRequest();
    const path = request.path.replace(/\/$/, '');
    if (path === '/demo/session' || path === '/health') return true;
    if (!this.demo.mockAuth) return this.authorizeKeycloak(request, path);
    const session = this.demo.authenticate(request.headers.authorization?.replace(/^Bearer /i, '') ?? '');
    return this.authorize(request, path, session.user.roles);
  }
  private async authorizeKeycloak(request: any, path: string) {
    const { payload, client } = await this.keycloak.verifyToken(request.headers.authorization);
    const roles = payload.resource_access?.[client]?.roles ?? [];
    return this.authorize(request, path, roles);
  }
  private authorize(request: any, path: string, roles: string[]) {
    if (!Array.isArray(roles)) throw new ForbiddenException();
    if (roles.some(role => ['admin', 'superadmin'].includes(role))) return true;
    if (!roles.includes('porta')) throw new ForbiddenException();
    const allowed = request.method === 'GET'
      ? /^\/(?:sysapi\/(?:persons|departments)|visit-purposes|host-departments|declaration-points|privacy-notices\/active|guest-visits(?:\/\d+(?:\/(?:pdf-data|declarations))?)?)$/.test(path)
      : request.method === 'POST' ? /^\/guest-visits\/\d+\/declarations$/.test(path)
      : request.method === 'PATCH' ? /^\/guest-visits\/\d+(?:\/(?:signature|check-out|cancel|present))?$/.test(path)
      : request.method === 'PUT' && /^\/guest-visits\/\d+\/pdf$/.test(path);
    if (!allowed) throw new ForbiddenException();
    return true;
  }
}
