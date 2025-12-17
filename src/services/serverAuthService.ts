import { env } from '../config/env';
import {
  ServerAuthorizationRequest,
  ServerAuthorizationResponse,
  ServerProviderId,
  ServerProviderMetadata,
  ServerRefreshRequest,
  ServerRevokeRequest,
  ServerTokenExchangeRequest,
  ServerTokenResponse,
} from '../types/serverAuth';

interface HttpErrorPayload {
  error?: string;
  details?: unknown;
  status?: number;
}

const normaliseBaseUrl = (value: string): string => {
  if (!value) {
    throw new Error('Server base URL is not configured. Set expo.extra.serverBaseUrl in app.json.');
  }
  return value.endsWith('/') ? value.slice(0, -1) : value;
};

const resolveBaseUrl = (): string => {
  return normaliseBaseUrl(env.serverBaseUrl);
};

const handleResponse = async <T>(response: Response): Promise<T> => {
  const text = await response.text();
  const parsed = text ? JSON.parse(text) : undefined;

  if (!response.ok) {
    const payload = parsed as HttpErrorPayload | undefined;
    const message = payload?.error || `Server returned ${response.status}`;
    const error = new Error(message);
    (error as Error & { details?: unknown; status?: number }).details = payload?.details;
    (error as Error & { details?: unknown; status?: number }).status = payload?.status ?? response.status;
    throw error;
  }

  return parsed as T;
};

const get = async <T>(path: string): Promise<T> => {
  const response = await fetch(`${resolveBaseUrl()}${path}`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });
  return handleResponse<T>(response);
};

const post = async <T>(path: string, body: unknown): Promise<T> => {
  const response = await fetch(`${resolveBaseUrl()}${path}`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });
  return handleResponse<T>(response);
};

export const serverAuthService = {
  async listProviders(): Promise<ServerProviderMetadata[]> {
    const data = await get<{ providers: ServerProviderMetadata[] }>('/auth/providers');
    return data.providers;
  },

  async createAuthorizationUrl(request: ServerAuthorizationRequest): Promise<ServerAuthorizationResponse> {
    return post<ServerAuthorizationResponse>(`/auth/${request.provider}/authorize`, {
      redirectUri: request.redirectUri,
      scopes: request.scopes,
      state: request.state,
      usePkce: request.usePkce,
    });
  },

  async exchangeCode(request: ServerTokenExchangeRequest): Promise<ServerTokenResponse> {
    return post<ServerTokenResponse>(`/auth/${request.provider}/token`, {
      code: request.code,
      redirectUri: request.redirectUri,
      codeVerifier: request.codeVerifier,
    });
  },

  async refreshToken(request: ServerRefreshRequest): Promise<ServerTokenResponse> {
    return post<ServerTokenResponse>(`/auth/${request.provider}/refresh`, {
      refreshToken: request.refreshToken,
    });
  },

  async revokeToken(request: ServerRevokeRequest): Promise<void> {
    await post<void>(`/auth/${request.provider}/revoke`, {
      token: request.token,
      tokenType: request.tokenType,
    });
  },
};

export type ServerAuthService = typeof serverAuthService;
