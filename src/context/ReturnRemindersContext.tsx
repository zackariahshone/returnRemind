import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { formatISO } from 'date-fns';
import { returnReminderService } from '../services/returnReminderService';
import { amazonCsvImportService, AmazonImportSummary } from '../services/amazonCsvImportService';
import { emailIntegrationService } from '../services/emailIntegrationService';
import { emailReturnScanService } from '../services/emailReturnScanService';
import { ReturnReminder, ReturnReminderDraft, ReturnStatus } from '../types/returnReminder';
import {
  EmailAccount,
  EmailAccountDraft,
  EmailScanSummary,
  ReturnLabelCandidate,
} from '../types/emailIntegration';

interface ReturnRemindersContextValue {
  reminders: ReturnReminder[];
  isLoading: boolean;
  error?: string;
  refresh: () => Promise<void>;
  createReminder: (draft: ReturnReminderDraft) => Promise<void>;
  updateReminder: (draft: ReturnReminderDraft) => Promise<void>;
  updateStatus: (id: string, status: ReturnStatus) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  importAmazonOrders: (csvContent: string) => Promise<AmazonImportSummary>;
  emailAccounts: EmailAccount[];
  emailScanEnabled: boolean;
  emailScanStartDate?: string;
  setEmailScanEnabled: (enabled: boolean) => Promise<void>;
  setEmailScanStartDate: (isoDate?: string) => Promise<void>;
  addEmailAccount: (draft: EmailAccountDraft) => Promise<void>;
  removeEmailAccount: (id: string) => Promise<void>;
  scanEmailAccounts: () => Promise<{ candidates: ReturnLabelCandidate[]; summary: EmailScanSummary }>;
  saveEmailScanResults: (candidates: ReturnLabelCandidate[]) => Promise<void>;
}

const ReturnRemindersContext = createContext<ReturnRemindersContextValue | undefined>(undefined);

export const ReturnRemindersProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [reminders, setReminders] = useState<ReturnReminder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | undefined>();
  const [emailAccounts, setEmailAccounts] = useState<EmailAccount[]>([]);
  const [emailScanEnabled, setEmailScanEnabledState] = useState(false);
  const [emailScanStartDate, setEmailScanStartDateState] = useState<string | undefined>(undefined);

  const loadReminders = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await returnReminderService.bootstrap();
      setReminders(result);
      setError(undefined);
    } catch (err) {
      setError('Unable to load reminders');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadEmailState = useCallback(async () => {
    try {
      const state = await emailIntegrationService.getState();
      setEmailAccounts(state.accounts);
      setEmailScanEnabledState(state.allowAutoScan);
      setEmailScanStartDateState(state.scanStartDate);
    } catch (err) {
      setError('Unable to load email integrations');
    }
  }, []);

  useEffect(() => {
    loadReminders();
    loadEmailState();
  }, [loadReminders, loadEmailState]);

  const refresh = useCallback(async () => {
    try {
      const result = await returnReminderService.list();
      setReminders(result);
      setError(undefined);
    } catch (err) {
      setError('Unable to refresh reminders');
    }
  }, []);

  const createReminder = useCallback(async (draft: ReturnReminderDraft) => {
    try {
      setIsLoading(true);
      const updated = await returnReminderService.upsert(draft);
      setReminders(updated);
    } catch (err) {
      setError('Unable to create reminder');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateReminder = useCallback(async (draft: ReturnReminderDraft) => {
    if (!draft.id) {
      return;
    }

    try {
      setIsLoading(true);
      const updated = await returnReminderService.upsert(draft);
      setReminders(updated);
    } catch (err) {
      setError('Unable to update reminder');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateStatus = useCallback(async (id: string, status: ReturnStatus) => {
    try {
      setIsLoading(true);
      const updated = await returnReminderService.updateStatus(id, status);
      setReminders(updated);
    } catch (err) {
      setError('Unable to update status');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const deleteReminder = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      const updated = await returnReminderService.remove(id);
      setReminders(updated);
    } catch (err) {
      setError('Unable to delete reminder');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const importAmazonOrders = useCallback(async (csvContent: string): Promise<AmazonImportSummary> => {
    try {
      setIsLoading(true);
      const current = await returnReminderService.list();
      const { reminders: merged, summary } = amazonCsvImportService.ingest(csvContent, current);
      await returnReminderService.save(merged);
      setReminders(merged);
      setError(undefined);
      return summary;
    } catch (err) {
      setError('Unable to import Amazon orders');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setEmailScanEnabled = useCallback(async (enabled: boolean) => {
    try {
      setIsLoading(true);
      const state = await emailIntegrationService.setConsent(enabled);
      setEmailAccounts(state.accounts);
      setEmailScanEnabledState(state.allowAutoScan);
      setEmailScanStartDateState(state.scanStartDate);
      setError(undefined);
    } catch (err) {
      setError('Unable to update email permissions');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const addEmailAccount = useCallback(async (draft: EmailAccountDraft) => {
    try {
      setIsLoading(true);
      const state = await emailIntegrationService.addAccount(draft);
      setEmailAccounts(state.accounts);
      setEmailScanEnabledState(state.allowAutoScan);
      setEmailScanStartDateState(state.scanStartDate);
      setError(undefined);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to add email account';
      setError(message);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const removeEmailAccount = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      const state = await emailIntegrationService.removeAccount(id);
      setEmailAccounts(state.accounts);
      setEmailScanEnabledState(state.allowAutoScan);
      setEmailScanStartDateState(state.scanStartDate);
      setError(undefined);
    } catch (err) {
      setError('Unable to remove email account');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const setEmailScanStartDate = useCallback(async (isoDate?: string) => {
    try {
      setIsLoading(true);
      const state = await emailIntegrationService.setScanStartDate(isoDate);
      setEmailAccounts(state.accounts);
      setEmailScanEnabledState(state.allowAutoScan);
      setEmailScanStartDateState(state.scanStartDate);
      setError(undefined);
    } catch (err) {
      setError('Unable to update scan start date');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const scanEmailAccounts = useCallback(async (): Promise<{ candidates: ReturnLabelCandidate[]; summary: EmailScanSummary }> => {
    try {
      setIsLoading(true);
      const { candidates, summary } = await emailReturnScanService.scan({
        allowScan: emailScanEnabled,
        accounts: emailAccounts,
        startDate: emailScanStartDate,
      });
      setError(undefined);
      return { candidates, summary };
    } catch (err) {
      setError('Unable to scan email accounts');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [emailAccounts, emailScanEnabled, emailScanStartDate]);

  const saveEmailScanResults = useCallback(async (candidates: ReturnLabelCandidate[]) => {
    if (!candidates.length) {
      return;
    }

    try {
      setIsLoading(true);
      const existing = await returnReminderService.list();
      const existingKeys = new Set(existing.map((reminder) => `${reminder.orderNumber ?? ''}-${reminder.itemName}-${reminder.purchaseDate}`.toLowerCase()));

      const additions: ReturnReminder[] = candidates
        .filter((candidate) => !!candidate.itemName.trim())
        .map((candidate) => ({
          id: `email-reminder-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          retailer: candidate.retailer,
          orderNumber: candidate.orderNumber,
          itemName: candidate.itemName.trim(),
          purchaseDate: candidate.purchaseDate,
          returnDeadline: candidate.returnDeadline,
          status: 'pending' as ReturnStatus,
          trackingNumber: candidate.trackingNumber,
          qrCodeData: candidate.qrCodeData,
          shippingLabelUrl: candidate.shippingLabelUrl,
          notes: candidate.notes,
          createdAt: formatISO(new Date()),
          updatedAt: formatISO(new Date()),
        }))
        .filter((reminder) => {
          const key = `${reminder.orderNumber ?? ''}-${reminder.itemName}-${reminder.purchaseDate}`.toLowerCase();
          if (existingKeys.has(key)) {
            return false;
          }
          existingKeys.add(key);
          return true;
        });

      if (!additions.length) {
        setError(undefined);
        return;
      }

      const updated = [...additions, ...existing];
      await returnReminderService.save(updated);
      setReminders(updated);
      setError(undefined);
    } catch (err) {
      setError('Unable to save scanned return labels');
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      reminders,
      isLoading,
      error,
      refresh,
      createReminder,
      updateReminder,
      updateStatus,
      deleteReminder,
      importAmazonOrders,
      emailAccounts,
      emailScanEnabled,
      emailScanStartDate,
      setEmailScanEnabled,
      setEmailScanStartDate,
      addEmailAccount,
      removeEmailAccount,
      scanEmailAccounts,
      saveEmailScanResults,
    }),
    [
      reminders,
      isLoading,
      error,
      refresh,
      createReminder,
      updateReminder,
      updateStatus,
      deleteReminder,
      importAmazonOrders,
      emailAccounts,
      emailScanEnabled,
      emailScanStartDate,
      setEmailScanEnabled,
      setEmailScanStartDate,
      addEmailAccount,
      removeEmailAccount,
      scanEmailAccounts,
      saveEmailScanResults,
    ],
  );

  return <ReturnRemindersContext.Provider value={value}>{children}</ReturnRemindersContext.Provider>;
};

export const useReturnRemindersContext = (): ReturnRemindersContextValue => {
  const context = useContext(ReturnRemindersContext);
  if (!context) {
    throw new Error('useReturnRemindersContext must be used within a ReturnRemindersProvider');
  }

  return context;
};
