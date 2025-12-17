import * as SecureStore from 'expo-secure-store';
import { EmailAccountSecrets } from '../types/emailIntegration';

const STORAGE_PREFIX = 'return-remind:email-auth:';

const buildKey = (accountId: string): string => `${STORAGE_PREFIX}${accountId}`;

let secureStoreAvailable: boolean | undefined;

const ensureSecureStoreAvailable = async (): Promise<boolean> => {
  if (secureStoreAvailable === undefined) {
    try {
      secureStoreAvailable = await SecureStore.isAvailableAsync();
    } catch (error) {
      secureStoreAvailable = false;
    }
  }
  return secureStoreAvailable;
};

export const emailAccountSecretsService = {
  async save(accountId: string, secrets?: EmailAccountSecrets): Promise<void> {
    if (!secrets) {
      return;
    }

    if (!(await ensureSecureStoreAvailable())) {
      throw new Error('Secure storage is not available on this platform.');
    }

    await SecureStore.setItemAsync(buildKey(accountId), JSON.stringify(secrets));
  },

  async get(accountId: string): Promise<EmailAccountSecrets | undefined> {
    if (!(await ensureSecureStoreAvailable())) {
      return undefined;
    }

    const stored = await SecureStore.getItemAsync(buildKey(accountId));
    if (!stored) {
      return undefined;
    }

    try {
      return JSON.parse(stored) as EmailAccountSecrets;
    } catch (error) {
      await SecureStore.deleteItemAsync(buildKey(accountId));
      return undefined;
    }
  },

  async remove(accountId: string): Promise<void> {
    if (!(await ensureSecureStoreAvailable())) {
      return;
    }

    await SecureStore.deleteItemAsync(buildKey(accountId));
  },
};

export type EmailAccountSecretsService = typeof emailAccountSecretsService;
