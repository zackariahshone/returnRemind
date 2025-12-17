import AsyncStorage from '@react-native-async-storage/async-storage';
import { EmailAccount, EmailAccountDraft, EmailIntegrationState } from '../types/emailIntegration';
import { emailAccountSecretsService } from './emailAccountSecretsService';

const STORAGE_KEY = 'return-reminders:email-integrations:v1';

const defaultState = (): EmailIntegrationState => ({
  allowAutoScan: false,
  accounts: [],
  scanStartDate: undefined,
  updatedAt: new Date(0).toISOString(),
});

const normaliseEmail = (address: string): string => address.trim().toLowerCase();

const saveState = async (state: EmailIntegrationState): Promise<EmailIntegrationState> => {
  const nextState = { ...state, updatedAt: new Date().toISOString() };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  return nextState;
};

const loadState = async (): Promise<EmailIntegrationState> => {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  if (!stored) {
    return defaultState();
  }

  try {
    const parsed = JSON.parse(stored) as EmailIntegrationState;
    if (!Array.isArray(parsed.accounts)) {
      return defaultState();
    }
    return parsed;
  } catch (err) {
    return defaultState();
  }
};

const createAccount = (draft: EmailAccountDraft): EmailAccount => ({
  id: `email-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  address: draft.address.trim(),
  provider: draft.provider,
  label: draft.label?.trim() || undefined,
  connectedAt: new Date().toISOString(),
  auth: draft.authMeta,
});

export const emailIntegrationService = {
  async getState(): Promise<EmailIntegrationState> {
    return loadState();
  },

  async setConsent(allowAutoScan: boolean): Promise<EmailIntegrationState> {
    const current = await loadState();
    const next: EmailIntegrationState = {
      ...current,
      allowAutoScan,
    };
    return saveState(next);
  },

  async setScanStartDate(dateIso?: string): Promise<EmailIntegrationState> {
    const current = await loadState();
    const next: EmailIntegrationState = {
      ...current,
      scanStartDate: dateIso,
    };
    return saveState(next);
  },

  async addAccount(draft: EmailAccountDraft): Promise<EmailIntegrationState> {
    const trimmedAddress = draft.address.trim();
    if (!trimmedAddress) {
      throw new Error('Provide an email address.');
    }

    const current = await loadState();
    const exists = current.accounts.some((account) => normaliseEmail(account.address) === normaliseEmail(trimmedAddress));
    if (exists) {
      throw new Error('This email address is already connected.');
    }

    const account = createAccount({ ...draft, address: trimmedAddress });

    try {
      await emailAccountSecretsService.save(account.id, draft.authSecrets);
    } catch (err) {
      throw new Error('Unable to store provider credentials securely. Please try again.');
    }

    const next: EmailIntegrationState = {
      ...current,
      accounts: [account, ...current.accounts],
    };

    return saveState(next);
  },

  async removeAccount(id: string): Promise<EmailIntegrationState> {
    const current = await loadState();
    const next: EmailIntegrationState = {
      ...current,
      accounts: current.accounts.filter((account) => account.id !== id),
    };

    await emailAccountSecretsService.remove(id);

    return saveState(next);
  },
};

export type EmailIntegrationService = typeof emailIntegrationService;
