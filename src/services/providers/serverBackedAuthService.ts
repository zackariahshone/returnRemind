import * as AuthSession from 'expo-auth-session';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { env } from '../../config/env';
import { EmailAccountAuthMeta, EmailAccountSecrets } from '../../types/emailIntegration';
import { ServerProviderId } from '../../types/serverAuth';
import { serverAuthService } from '../serverAuthService';

const SUPPORTED_PROVIDERS: ServerProviderId[] = ['gmail', 'outlook'];

const randomState = (): string => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);

const getRedirectUri = (provider: ServerProviderId): string =>
  AuthSession.makeRedirectUri({
    scheme: env.authRedirectScheme,
    path: `auth/${provider}`,
  });

interface ProviderAuthResult {
  meta: EmailAccountAuthMeta;
  secrets: EmailAccountSecrets;
}

WebBrowser.maybeCompleteAuthSession();

export const serverBackedAuthService = {
  async authorize(provider: ServerProviderId): Promise<ProviderAuthResult | undefined> {
    if (!SUPPORTED_PROVIDERS.includes(provider)) {
      throw new Error(`Provider ${provider} is not supported by the server-backed auth flow.`);
    }

    const redirectUri = getRedirectUri(provider);
    const requestedState = randomState();

    const authInit = await serverAuthService.createAuthorizationUrl({
      provider,
      redirectUri,
      state: requestedState,
      usePkce: true,
    });

    const result = await WebBrowser.openAuthSessionAsync(authInit.authorizationUrl, redirectUri);

    if (result.type !== 'success' || !result.url) {
      return undefined;
    }

    const { queryParams = {} } = Linking.parse(result.url);
    const params = queryParams as Record<string, string | undefined>;

    if (params.error) {
      throw new Error(params.error_description ?? params.error);
    }

    const code = params.code;
    const returnedState = params.state;
    const expectedState = authInit.state ?? requestedState;

    if (!code) {
      throw new Error('Authentication flow did not return an authorization code.');
    }

    if (expectedState && returnedState && expectedState !== returnedState) {
      throw new Error('Authentication response state mismatch.');
    }

    const token = await serverAuthService.exchangeCode({
      provider,
      code,
      redirectUri,
      codeVerifier: authInit.codeVerifier,
    });

    const scopes = token.scope ? token.scope.split(' ') : undefined;

    const meta: EmailAccountAuthMeta = {
      provider,
      type: 'oauth',
      expiresAt: token.expiresAt,
      scopes,
      lastRefreshedAt: new Date().toISOString(),
    };

    const secrets: EmailAccountSecrets = {
      provider,
      accessToken: token.accessToken,
      refreshToken: token.refreshToken,
      tokenType: token.tokenType,
      scope: token.scope,
    };

    return { meta, secrets };
  },
};

export type ServerBackedAuthService = typeof serverBackedAuthService;
