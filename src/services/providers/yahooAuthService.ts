import * as AuthSession from 'expo-auth-session';

import { env } from '../../config/env';
import { EmailAccountAuthMeta, EmailAccountSecrets } from '../../types/emailIntegration';

const discovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: 'https://api.login.yahoo.com/oauth2/request_auth',
  tokenEndpoint: 'https://api.login.yahoo.com/oauth2/get_token',
  revocationEndpoint: 'https://api.login.yahoo.com/oauth2/revoke',
};

interface YahooUserInfoResponse {
  email?: string;
  preferred_username?: string;
  nickname?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
}

interface YahooAuthorizeSuccess {
  email: string;
  profile?: YahooUserInfoResponse;
  meta: EmailAccountAuthMeta;
  secrets: EmailAccountSecrets;
}

const SCOPES = ['openid', 'email', 'profile', 'mail-r'];

const computeExpiresAt = (expiresIn?: number): string | undefined => {
  if (!expiresIn) {
    return undefined;
  }
  return new Date(Date.now() + expiresIn * 1000).toISOString();
};

const resolveEmailFromProfile = (profile: YahooUserInfoResponse): string | undefined => {
  return profile.email ?? profile.preferred_username;
};

const getRedirectUri = (): string => {
  return AuthSession.makeRedirectUri({
    scheme: env.authRedirectScheme,
    path: 'auth/yahoo',
  });
};

export const yahooAuthService = {
  async authorize(): Promise<YahooAuthorizeSuccess | undefined> {
    if (!env.yahooClientId) {
      throw new Error('Yahoo OAuth client ID is not configured. Set EXPO_PUBLIC_YAHOO_CLIENT_ID before building.');
    }

    const redirectUri = getRedirectUri();
    const request = new AuthSession.AuthRequest({
      clientId: env.yahooClientId,
      responseType: AuthSession.ResponseType.Code,
      scopes: SCOPES,
      usePKCE: true,
      redirectUri,
      extraParams: {
        language: 'en-us',
      },
    });

    await request.makeAuthUrlAsync(discovery);

    const result = await request.promptAsync(discovery);

    if (result.type !== 'success' || !result.params.code) {
      return undefined;
    }

    const tokenResponse = await AuthSession.exchangeCodeAsync(
      {
        code: result.params.code,
        clientId: env.yahooClientId,
        redirectUri,
        extraParams: {
          code_verifier: request.codeVerifier ?? '',
        },
      },
      discovery,
    );

    if (!tokenResponse.accessToken) {
      throw new Error('Yahoo did not return an access token.');
    }

    const profileResponse = await fetch('https://api.login.yahoo.com/openid/v1/userinfo', {
      headers: {
        Authorization: `Bearer ${tokenResponse.accessToken}`,
      },
    });

    if (!profileResponse.ok) {
      throw new Error('Unable to retrieve Yahoo profile.');
    }

    const profile = (await profileResponse.json()) as YahooUserInfoResponse;
    const email = resolveEmailFromProfile(profile);

    if (!email) {
      throw new Error('Yahoo profile did not include an email address.');
    }

    const meta: EmailAccountAuthMeta = {
      provider: 'yahoo',
      type: 'oauth',
      expiresAt: computeExpiresAt(tokenResponse.expiresIn),
      scopes: tokenResponse.scope ? tokenResponse.scope.split(' ') : SCOPES,
      lastRefreshedAt: new Date().toISOString(),
    };

    const secrets: EmailAccountSecrets = {
      provider: 'yahoo',
      accessToken: tokenResponse.accessToken,
      refreshToken: tokenResponse.refreshToken ?? undefined,
      tokenType: tokenResponse.tokenType ?? 'bearer',
      scope: tokenResponse.scope,
    };

    return {
      email: email.toLowerCase(),
      profile,
      meta,
      secrets,
    };
  },
};

export type YahooAuthService = typeof yahooAuthService;
