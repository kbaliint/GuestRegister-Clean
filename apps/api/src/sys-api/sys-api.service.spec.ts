import { ConfigService } from '@nestjs/config';
import axios, { AxiosHeaders } from 'axios';
import { SisCredentialUnavailableException, SisHostUnavailableException, SisEntitlementUnavailableException, SisCredentialStockUnavailableException, SysApiService } from './sys-api.service';

const post = jest.spyOn(axios, 'post');
const request = jest.spyOn(axios, 'request');

describe('SysApiService', () => {
  let service: SysApiService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new SysApiService(
      new ConfigService({
        SYS_API_URL: 'https://sys.example/api/',
        SYS_API_USERNAME: 'user',
        SYS_API_PASSWORD: 'password',
        SYS_API_VID: 'vid',
      }),
    );
  });

  it('logs in before every request and uses each fresh API key', async () => {
    post
      .mockResolvedValueOnce({ data: 'first' })
      .mockResolvedValueOnce({ data: 'second' });
    request.mockResolvedValue({ data: ['result'] });
    expect(await service.get('/items', { params: { page: 1 } })).toEqual([
      'result',
    ]);
    await service.request('/items', { method: 'POST', data: { name: 'item' } });
    expect(post).toHaveBeenCalledTimes(2);
    expect(post).toHaveBeenCalledWith(
      'https://sys.example/api/login',
      {
        UserName: 'user',
        Password: 'password',
        VID: 'vid',
      },
      expect.objectContaining({ maxRedirects: 0 }),
    );
    expect(
      new AxiosHeaders(
        request.mock.calls[0][0].headers as InstanceType<typeof AxiosHeaders>,
      ).get('apikey'),
    ).toBe('first');
    expect(
      new AxiosHeaders(
        request.mock.calls[1][0].headers as InstanceType<typeof AxiosHeaders>,
      ).get('apikey'),
    ).toBe('second');
    expect(request.mock.calls[0][0].url).toBe('https://sys.example/api/items');
    expect(request.mock.calls[0][0].params).toEqual({ page: 1 });
    expect(request.mock.calls[1][0].data).toEqual({ name: 'item' });
    expect(post.mock.invocationCallOrder[0]).toBeLessThan(
      request.mock.invocationCallOrder[0],
    );
    expect(post.mock.invocationCallOrder[1]).toBeLessThan(
      request.mock.invocationCallOrder[1],
    );
  });

  it.each([null, '', {}, 123])(
    'stops on an invalid login result: %p',
    async (data) => {
      post.mockResolvedValue({ data });
      await expect(service.get('/items')).rejects.toThrow(
        'SysApi: authentication failed',
      );
      expect(request).not.toHaveBeenCalled();
    },
  );

  it('stops on failed login without exposing credentials', async () => {
    post.mockRejectedValue(new Error('password'));
    await expect(service.get('/items')).rejects.toThrow(
      'SysApi: authentication failed',
    );
    expect(request).not.toHaveBeenCalled();
  });

  it('reports downstream failures without exposing the API key', async () => {
    post.mockResolvedValue({ data: 'secret' });
    request.mockRejectedValue(new Error('secret'));
    await expect(service.get('/items')).rejects.toThrow(
      'SysApi: request failed',
    );
  });

  it('rejects external URLs before sending credentials', async () => {
    await expect(service.get('https://other.example/items')).rejects.toThrow(
      'relative endpoint',
    );
    expect(post).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });
  it('looks up the credential ID by Number through an authenticated GET', async () => {
    post.mockResolvedValue({ data: 'test-key' });
    request.mockResolvedValue({ data: { CredentialList: [
      { ID: 9, Number: 7 }, { ID: 1010, Number: 1 },
    ] } });
    await expect(service.getCardIdByNumber(1)).resolves.toBe(1010);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({
      url: 'https://sys.example/api/credentials', method: 'GET',
    }));
    expect(post).toHaveBeenCalledTimes(1);
  });

  it.each([{ CredentialList: [] }, { CredentialList: [{ ID: 1010, Number: 2 }] }])('returns undefined when the card is missing', async ({ CredentialList }) => {
    post.mockResolvedValue({ data: 'test-key' });
    request.mockResolvedValue({ data: { CredentialList } });
    await expect(service.getCardIdByNumber(1)).resolves.toBeUndefined();
  });

  it.each([null, {}, { CredentialList: null }])('rejects a malformed credential list', async data => {
    post.mockResolvedValue({ data: 'test-key' });
    request.mockResolvedValue({ data });
    await expect(service.getCardIdByNumber(1)).rejects.toThrow('invalid credentials response');
  });

  it.each([-1, 1.5, NaN, Infinity])('rejects an invalid card number %s without calling the API', async number => {
    await expect(service.getCardIdByNumber(number)).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
  });

  it('creates a visitor with POST and returns its numeric ID', async () => {
    post.mockResolvedValue({ data: 'key' });
    request.mockResolvedValue({ data: 123 });
    await expect(service.createVisitor({ Name: 'Teszt Elek' } as any)).resolves.toBe(123);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'POST', url: 'https://sys.example/api/visitors', data: { Name: 'Teszt Elek' } }));
  });
  it('sends DELETE with the saved visitor ID in the body', async () => {
    post.mockResolvedValue({ data: 'key' }); request.mockResolvedValue({ data: null });
    await service.deleteVisitor(123);
    expect(request).toHaveBeenCalledWith(expect.objectContaining({ method: 'DELETE', url: 'https://sys.example/api/visitors', data: { ID: 123 } }));
  });
  it.each([null, {}, '123', 0, -1, { ID: null }, { ID: '123' }, { ID: 0 }, { ID: -1 }, { ID: 1.5 }, { ID: Number.MAX_SAFE_INTEGER + 1 }, [{ ID: 123 }]])('rejects an unexpected visitor creation response %s', async data => {
    post.mockResolvedValue({ data: 'key' }); request.mockResolvedValue({ data });
    await expect(service.createVisitor({} as any)).rejects.toThrow('invalid visitor ID');
  });

  it('reports the confirmed card rejection without exposing upstream data', async () => {
    post.mockResolvedValue({ data: 'secret' });
    request.mockRejectedValue({ isAxiosError: true, response: {
      status: 400, data: { ErrorCode: 5, ErrorMessage: "Credential is valid, can't be issued.", debug: 'secret' },
    } });
    await expect(service.createVisitor({} as any)).rejects.toBeInstanceOf(SisCredentialUnavailableException);
  });

  it.each([
    [400, { ErrorCode: 5, ErrorMessage: 'secret' }],
    [500, { ErrorCode: 5, ErrorMessage: "Credential is valid, can't be issued." }],
    [400, null],
  ])('keeps unknown upstream failures generic (%s)', async (status, data) => {
    post.mockResolvedValue({ data: 'secret' });
    request.mockRejectedValue({ isAxiosError: true, response: { status, data } });
    await expect(service.createVisitor({} as any)).rejects.toThrow('SysApi: POST /visitors failed (HTTP ' + status + ')');
  });

  it('reports a host without SIS host category', async () => {
    post.mockResolvedValue({ data: 'secret' });
    request.mockRejectedValue({ isAxiosError: true, response: {
      status: 400, data: { ErrorCode: 5, ErrorMessage: 'HostPersonID is person but does not have a host category.' },
    } });
    await expect(service.createVisitor({} as any)).rejects.toBeInstanceOf(SisHostUnavailableException);
  });

  it('extracts the visitor ID from an object response', async () => {
    post.mockResolvedValue({ data: 'key' });
    request.mockResolvedValue({ data: { ID: 627194 } });
    await expect(service.createVisitor({ Name: 'Teszt Elek' } as any)).resolves.toBe(627194);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('reports a non-guest entitlement rejection', async () => {
    post.mockResolvedValue({ data: 'key' });
    request.mockRejectedValue({ isAxiosError: true, response: {
      status: 400, data: { ErrorCode: 5, ErrorMessage: 'The type of entitlement is not a guest type!' },
    } });
    await expect(service.createVisitor({} as any)).rejects.toBeInstanceOf(SisEntitlementUnavailableException);
  });

  it('reports a card outside a guest stock', async () => {
    post.mockResolvedValue({ data: 'key' });
    request.mockRejectedValue({ isAxiosError: true, response: {
      status: 400, data: { ErrorCode: 5, ErrorMessage: 'The stock of the credential is not of guest type.' },
    } });
    await expect(service.createVisitor({} as any)).rejects.toBeInstanceOf(SisCredentialStockUnavailableException);
  });

});
