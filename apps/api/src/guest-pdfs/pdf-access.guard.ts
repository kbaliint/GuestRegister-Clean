import { DemoService } from '../demo/demo.service';
import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  Optional,
  ServiceUnavailableException,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { createRemoteJWKSet } from 'jose';

export const PdfRoles = (...roles: string[]) => SetMetadata('pdfRoles', roles);

@Injectable()
export class PdfAccessGuard implements CanActivate {
  private jwks?: ReturnType<typeof createRemoteJWKSet>;
  constructor(
    private readonly config: ConfigService,
    private readonly reflector: Reflector,
    @Optional() private readonly demo?: DemoService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const { payload, client } = await this.verifyToken(request.headers.authorization);
    const allowed = this.reflector.getAllAndOverride<string[]>('pdfRoles', [
      context.getHandler(), context.getClass(),
    ]) ?? ['admin', 'superadmin'];
    const roles = payload.resource_access?.[client]?.roles;
    if (!Array.isArray(roles) || !roles.some(role => typeof role === 'string' && allowed.includes(role.toLowerCase())))
      throw new ForbiddenException();
    request.pdfUserId = payload.sub;
    return true;
  }

  async verifyToken(authorization?: string) {
    if (
      typeof authorization !== 'string' ||
      !/^Bearer \S+$/i.test(authorization)
    )
      throw new UnauthorizedException();
    const issuer = this.config.get<string>('AUTH_ISSUER')?.replace(/\/$/, '');
    const isDemo = this.config.get('DEMO_MODE') === 'true' && this.config.get('AUTH_MODE') !== 'keycloak';
    const client = isDemo ? this.demo?.client : this.config.get<string>('AUTH_CLIENT');
    if ((!isDemo && !issuer) || !client)
      throw new ServiceUnavailableException(
        'PDF authentication is not configured.',
      );
    let payload;
    if (isDemo) {
      payload = this.demo!.authenticate(authorization.split(' ')[1]).payload;
    } else {
      try {
        const { createRemoteJWKSet, jwtVerify } = await import('jose');
        this.jwks ??= createRemoteJWKSet(
          new URL(`${issuer}/protocol/openid-connect/certs`),
          { timeoutDuration: 5000 },
        );
        ({ payload } = await jwtVerify(authorization.split(' ')[1], this.jwks, {
          issuer,
          algorithms: ['RS256'],
          requiredClaims: ['exp', 'iat', 'sub', 'azp'],
          ...(this.config.get<string>('AUTH_AUDIENCE')
            ? { audience: this.config.get<string>('AUTH_AUDIENCE') }
            : {}),
        }));
        if (payload.azp !== client || payload.typ !== 'Bearer')
          throw new Error('Invalid access token');
      } catch {
        throw new UnauthorizedException();
      }
    }
    return { payload, client };
  }
}
