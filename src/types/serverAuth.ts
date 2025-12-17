export type ServerProviderId = 'gmail' | 'outlook' | 'yahoo';

export interface ServerProviderMetadata {
  id: ServerProviderId;
  name: string;
  defaultScopes: string[];
  supportsPkce: boolean;
  supportsRefresh: boolean;
  supportsRevoke: boolean;
  defaultRedirectUri?: string;
}

export interface ServerAuthorizationRequest {
  provider: ServerProviderId;
  redirectUri?: string;
  scopes?: string[];
  state?: string;
  usePkce?: boolean;
}

export interface ServerAuthorizationResponse {
  authorizationUrl: string;
  state?: string;
  codeVerifier?: string;
  expiresAt: string;
}

export interface ServerTokenExchangeRequest {
  provider: ServerProviderId;
  code: string;
  redirectUri?: string;
  codeVerifier?: string;
}

export interface ServerTokenResponse {
  provider: ServerProviderId;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
  tokenType?: string;
  scope?: string;
  raw: Record<string, unknown>;
}

export interface ServerRefreshRequest {
  provider: ServerProviderId;
  refreshToken: string;
}

export interface ServerRevokeRequest {
  provider: ServerProviderId;
  token: string;
  tokenType?: 'access_token' | 'refresh_token';
}
