import { ConfigService } from '@nestjs/config';
import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { DemoService } from './demo.service';
import { DemoAccessGuard } from './demo-access.guard';

describe('demo account sessions', () => {
  const config = new ConfigService({ DEMO_MODE: 'true' });
  let demo: DemoService;
  beforeEach(() => { demo = new DemoService(config); });
  it('separates identities, preserves roles on restore and revokes only the logged-out session', () => {
    const admin = demo.session('admin'); const porta = demo.session('porta');
    expect(porta.user.roles).toEqual(['porta']);
    expect(porta.payload.resource_access[porta.client].roles).toEqual(['porta']);
    expect(porta.user.id).not.toBe(admin.user.id);
    expect(demo.authenticate(porta.accessToken).user.username).toBe('demo.porta');
    demo.logout(porta.accessToken);
    expect(() => demo.authenticate(porta.accessToken)).toThrow(UnauthorizedException);
    expect(demo.authenticate(admin.accessToken).user.roles).toEqual(['admin']);
    expect(() => demo.session('superadmin' as any)).toThrow();
  });
  it('rejects expired sessions', () => {
    const session = demo.session('porta');
    const now = jest.spyOn(Date, 'now').mockReturnValue((session.payload.exp + 1) * 1000);
    try { expect(() => demo.authenticate(session.accessToken)).toThrow(UnauthorizedException); }
    finally { now.mockRestore(); }
  });
  it('allows the gatehouse workflow but rejects admin pages, new registrations and document edits', () => {
    const guard = new DemoAccessGuard(demo);
    const porta = demo.session('porta'); const admin = demo.session('admin');
    const context = (method: string, path: string, token = porta.accessToken) => ({ switchToHttp: () => ({ getRequest: () => ({method, path, headers: {authorization: 'Bearer ' + token}}) }) }) as any;
    for (const [method,path] of [['GET','/guest-visits'],['GET','/visit-purposes'],['GET','/host-departments'],['GET','/privacy-notices/active'],['POST','/guest-visits/1/declarations'],['PATCH','/guest-visits/1/signature'],['PATCH','/guest-visits/1/check-out'],['PUT','/guest-visits/1/pdf']]) expect(guard.canActivate(context(method,path))).toBe(true);
    for (const [method,path] of [['GET','/declaration-points/admin'],['GET','/guest-visits/admin/list'],['POST','/guest-visits/bulk'],['PATCH','/privacy-notices/active'],['GET','/guest-visits/1/pdf']]) {
      expect(() => guard.canActivate(context(method,path))).toThrow(ForbiddenException);
      expect(guard.canActivate(context(method,path,admin.accessToken))).toBe(true);
    }
    expect(() => guard.canActivate(context('GET','/guest-visits','forged'))).toThrow(UnauthorizedException);
    expect(new DemoAccessGuard(new DemoService(new ConfigService({ DEMO_MODE:'false' }))).canActivate(context('POST','/guest-visits',''))).toBe(true);
  });
});
