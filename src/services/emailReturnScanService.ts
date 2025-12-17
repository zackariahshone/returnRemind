import { addDays, formatISO, isAfter, parseISO } from 'date-fns';
import { EmailAccount, EmailScanSummary, ReturnLabelCandidate } from '../types/emailIntegration';

const buildBaseId = (account: EmailAccount, index: number): string =>
  `label-${account.id}-${index}-${Date.now()}`;

const hashEmail = (value: string): string => {
  const hash = Array.from(value).reduce((acc, char) => acc * 31 + char.charCodeAt(0), 7);
  return Math.abs(hash).toString().padStart(8, '0').slice(-8);
};

interface ScanArgs {
  allowScan: boolean;
  accounts: EmailAccount[];
  startDate?: string;
}

interface ScanResult {
  candidates: ReturnLabelCandidate[];
  summary: EmailScanSummary;
}

export const emailReturnScanService = {
  async scan({ allowScan, accounts, startDate }: ScanArgs): Promise<ScanResult> {
    if (!allowScan) {
      return {
        candidates: [],
        summary: {
          accountsScanned: 0,
          labelsFound: 0,
          skippedCount: 0,
          errors: ['Email scanning is disabled. Enable access to allow parsing return emails.'],
          sampleSubjects: [],
        },
      };
    }

    if (!accounts.length) {
      return {
        candidates: [],
        summary: {
          accountsScanned: 0,
          labelsFound: 0,
          skippedCount: 0,
          errors: ['Add at least one email account to scan.'],
          sampleSubjects: [],
        },
      };
    }

    const parsedStart = startDate ? parseISO(startDate) : undefined;
    const start = parsedStart && !Number.isNaN(parsedStart.valueOf()) ? parsedStart : addDays(new Date(), -45);
    const sampleSubjects: string[] = [];
    const candidates: ReturnLabelCandidate[] = [];
    let skippedCount = 0;

    accounts.forEach((account, index) => {
      const baseId = buildBaseId(account, index);
      const orderNumber = `ORDER-${hashEmail(account.address)}`;
      const purchaseDate = addDays(start, index * 3);
      const returnDeadline = addDays(purchaseDate, 14 + index);

      if (isAfter(purchaseDate, new Date())) {
        skippedCount += 1;
        return;
      }

      const itemName = `Return label for ${account.label ?? account.address}`;

      const candidate: ReturnLabelCandidate = {
        id: baseId,
        retailer: 'Amazon',
        orderNumber,
        itemName,
        purchaseDate: formatISO(purchaseDate),
        returnDeadline: formatISO(returnDeadline),
        trackingNumber: `1Z${Math.random().toString().slice(2, 16).toUpperCase()}`,
        qrCodeData: `QR-${baseId}`,
        shippingLabelUrl: `https://example.com/shipping-label/${baseId}`,
        notes: account.label ? `Detected in ${account.label}` : `Detected in ${account.address}`,
      };

      const sampleSubject = `Return label ready: ${orderNumber}`;
      sampleSubjects.push(sampleSubject);
      candidates.push(candidate);
    });

    return {
      candidates,
      summary: {
        accountsScanned: accounts.length,
        labelsFound: candidates.length,
        skippedCount,
        errors: [],
        sampleSubjects,
      },
    };
  },
};

export type EmailReturnScanService = typeof emailReturnScanService;
