import Constants from 'expo-constants';

interface ExpoExtraConfig {
  yahooClientId?: string;
  yahooRedirectScheme?: string;
  authRedirectScheme?: string;
  serverBaseUrl?: string;
}

const extra = (Constants.expoConfig?.extra ?? {}) as ExpoExtraConfig;

const authRedirectScheme = extra.authRedirectScheme ?? extra.yahooRedirectScheme ?? 'returnremind';

export const env = {
  yahooClientId: extra.yahooClientId ?? '',
  authRedirectScheme,
  yahooRedirectScheme: extra.yahooRedirectScheme ?? authRedirectScheme,
  serverBaseUrl: extra.serverBaseUrl ?? '',
};
