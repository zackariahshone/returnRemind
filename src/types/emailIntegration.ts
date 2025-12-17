export type EmailProvider = 'gmail' | 'outlook' | 'yahoo' | 'icloud' | 'hotmail' | 'other';

export type EmailAccountAuthType = 'oauth';

export interface EmailAccountAuthMeta {
  provider: EmailProvider;
  type: EmailAccountAuthType;
  expiresAt?: string;
  scopes?: string[];
  lastRefreshedAt?: string;
}

export interface EmailAccountSecrets {
  provider: EmailProvider;
  accessToken: string;
  refreshToken?: string;
  tokenType?: string;
  scope?: string;
}

export interface EmailAccount {
  id: string;
  address: string;
  provider: EmailProvider;
  label?: string;
  connectedAt: string;
  auth?: EmailAccountAuthMeta;
}

export interface EmailAccountDraft {
  address: string;
  provider: EmailProvider;
  label?: string;
  authMeta?: EmailAccountAuthMeta;
  authSecrets?: EmailAccountSecrets;
}

export interface EmailIntegrationState {
  allowAutoScan: boolean;
  accounts: EmailAccount[];
  scanStartDate?: string;
  updatedAt: string;
}

export interface ReturnLabelCandidate {
  id: string;
  retailer: string;
  orderNumber?: string;
  itemName: string;
  purchaseDate: string;
  returnDeadline: string;
  trackingNumber?: string;
  qrCodeData?: string;
  shippingLabelUrl?: string;
  notes?: string;
}

export interface EmailScanSummary {
  accountsScanned: number;
  labelsFound: number;
  skippedCount: number;
  errors: string[];
  sampleSubjects: string[];
}
