import { ConfigContext, ExpoConfig } from 'expo/config';

const DEFAULT_SERVER_BASE_URL = 'http://localhost:4000';
const DEFAULT_REDIRECT_SCHEME = 'returnremind';

export default ({ config }: ConfigContext): ExpoConfig => {
  const serverBaseUrl = process.env.EXPO_PUBLIC_SERVER_BASE_URL ?? DEFAULT_SERVER_BASE_URL;
  const yahooClientId = process.env.EXPO_PUBLIC_YAHOO_CLIENT_ID ?? '';
  const yahooRedirectScheme = process.env.EXPO_PUBLIC_YAHOO_REDIRECT_SCHEME ?? DEFAULT_REDIRECT_SCHEME;
  const authRedirectScheme = process.env.EXPO_PUBLIC_AUTH_REDIRECT_SCHEME ?? yahooRedirectScheme;

  return {
    ...config,
    name: 'returnRemind',
    slug: 'returnRemind',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'light',
    newArchEnabled: true,
    scheme: authRedirectScheme,
    splash: {
      image: './assets/splash-icon.png',
      resizeMode: 'contain',
      backgroundColor: '#ffffff',
    },
    ios: {
      supportsTablet: true,
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#ffffff',
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: ['expo-web-browser', 'expo-secure-store'],
    extra: {
      ...config.extra,
      yahooClientId,
      yahooRedirectScheme,
      authRedirectScheme,
      serverBaseUrl,
    },
  };
};
