import { BadGatewayException, BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosHeaders } from 'axios';
import type { AxiosRequestConfig } from 'axios';
import * as https from 'node:https';
import type { CreateSisVisitor, CredentialsResponse } from './sys-api.types';

export type SysApiRequestOptions = Pick<
  AxiosRequestConfig,
  'method' | 'params' | 'data' | 'signal'
> & { headers?: Record<string, string> };

export class SisCredentialUnavailableException extends ConflictException {
  constructor() {
    super('A SIS szerint ez a kártya már érvényes, ezért nem adható ki újra. Ellenőriztesse a kártya állapotát a SIS kezelőjével, vagy válasszon kiadható vendégkártyát.');
  }
}

export class SisHostUnavailableException extends BadRequestException {
  constructor() {
    super('A kiválasztott fogadó személynek nincs fogadói jogosultsága a SIS-ben. Válasszon másik fogadó személyt, vagy kérje a jogosultság beállítását a SIS kezelőjétől.');
  }
}

export class SisEntitlementUnavailableException extends BadRequestException {
  constructor() {
    super('A látogatás céljához beállított belépési jogosultság nem vendég típusú a SIS-ben. A SIS kezelőjével ellenőriztetni kell a jogosultság beállítását.');
  }
}

export class SisCredentialStockUnavailableException extends BadRequestException {
  constructor() {
    super('Ez a kártya nem vendégkártya-készlethez tartozik a SIS-ben, ezért vendégnek nem adható ki. Válasszon a SIS kezelője által megadott vendégkártyát.');
  }
}

@Injectable()
export class SysApiService {
  private readonly httpsAgent = new https.Agent({ rejectUnauthorized: false });

  constructor(private readonly config: ConfigService) {}

  async get<T = unknown>(
    path: string,
    options: Omit<SysApiRequestOptions, 'method' | 'data'> = {},
  ): Promise<T> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  async createVisitor(data: CreateSisVisitor): Promise<number> {
    const result = await this.request<unknown>('/visitors', { method: 'POST', data });
    const id = result !== null && typeof result === 'object' && !Array.isArray(result)
      ? (result as { ID?: unknown }).ID
      : result;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) {
      throw new BadGatewayException(`SysApi: invalid visitor ID (expected number, received ${id === null ? 'null' : typeof id})`);
    }
    return id;
  }

  async deleteVisitor(id: number): Promise<void> {
    await this.request('/visitors', { method: 'DELETE', data: { ID: id } });
  }

  async getCardIdByNumber(cardNumber: number): Promise<number | undefined> {
    if (!Number.isSafeInteger(cardNumber) || cardNumber < 0) {
      throw new BadRequestException('A kártyaszám nemnegatív egész szám legyen.');
    }
    const response = await this.get<CredentialsResponse>('/credentials');
    if (!response || !Array.isArray(response.CredentialList)) {
      throw new BadGatewayException('SysApi: invalid credentials response');
    }
    const card = response.CredentialList.find((card) => card?.Number === cardNumber);
    if (card && !Number.isSafeInteger(card.ID)) {
      throw new BadGatewayException('SysApi: invalid credential ID');
    }
    return card?.ID;
  }

  async request<T = unknown>(
    path: string,
    options: SysApiRequestOptions = {},
  ): Promise<T> {
    const baseURL = this.config
      .getOrThrow<string>('SYS_API_URL')
      .replace(/\/+$/, '');
    // Only relative paths are accepted so credentials stay on the configured API.
    if (
      /^[a-z][a-z\d+.-]*:/i.test(path) ||
      /^[\\/]{2}/.test(path) ||
      path.includes('\\')
    ) {
      throw new Error('SysApi: expected a relative endpoint path');
    }
    const url = new URL(`${baseURL}/${path.replace(/^\/+/, '')}`);
    if (url.origin !== new URL(baseURL).origin) {
      throw new Error('SysApi: endpoint must use the configured API origin');
    }
    const apiKey = await this.loginSysApiUser(baseURL);
    const headers = new AxiosHeaders(options.headers);
    headers.set('apikey', apiKey);

    try {
      const response = await axios.request<T>({
        ...options,
        url: url.toString(),
        headers,
        httpsAgent: this.httpsAgent,
        timeout: 30_000,
        maxRedirects: 0,
      });
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const status = error.response?.status;
        const body = error.response?.data;
        // Only this explicit rejection allows retry; other outcomes stay uncertain.
        // Never expose arbitrary upstream messages.
        if (options.method === 'POST' && path === '/visitors' && status === 400 &&
            body?.ErrorCode === 5 && body?.ErrorMessage === "Credential is valid, can't be issued.") {
          throw new SisCredentialUnavailableException();
        }
        if (options.method === 'POST' && path === '/visitors' && status === 400 &&
            body?.ErrorCode === 5 && body?.ErrorMessage === 'HostPersonID is person but does not have a host category.') {
          throw new SisHostUnavailableException();
        }
        if (options.method === 'POST' && path === '/visitors' && status === 400 &&
            body?.ErrorCode === 5 && body?.ErrorMessage === 'The type of entitlement is not a guest type!') {
          throw new SisEntitlementUnavailableException();
        }
        if (options.method === 'POST' && path === '/visitors' && status === 400 &&
            body?.ErrorCode === 5 && body?.ErrorMessage === 'The stock of the credential is not of guest type.') {
          throw new SisCredentialStockUnavailableException();
        }
        throw new BadGatewayException(status
          ? `SysApi: ${options.method ?? 'GET'} ${path} failed (HTTP ${status})`
          : 'SysApi: request failed (connection or timeout)');
      }
      throw new BadGatewayException('SysApi: request failed');
    }
  }

  private async loginSysApiUser(baseURL: string): Promise<string> {
    const param = {
      UserName: this.config.getOrThrow<string>('SYS_API_USERNAME'),
      Password: this.config.getOrThrow<string>('SYS_API_PASSWORD'),
      VID: this.config.getOrThrow<string>('SYS_API_VID'),
    };
    try {
      const response = await axios.post<unknown>(`${baseURL}/login`, param, {
        httpsAgent: this.httpsAgent,
        timeout: 30_000,
        maxRedirects: 0,
      });
      if (typeof response.data !== 'string' || !response.data.trim()) {
        throw new Error('Invalid API key');
      }
      return response.data;
    } catch {
      throw new BadGatewayException('SysApi: authentication failed');
    }
  }
}
