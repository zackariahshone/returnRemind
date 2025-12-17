import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme/colors';
import { AppStackScreenProps } from '../navigation/types';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';
import { env } from '../config/env';
import { serverBackedAuthService } from '../services/providers/serverBackedAuthService';
import { yahooAuthService } from '../services/providers/yahooAuthService';
import { serverAuthService } from '../services/serverAuthService';
import { EmailProvider, EmailScanSummary, ReturnLabelCandidate } from '../types/emailIntegration';
import { ServerProviderId } from '../types/serverAuth';

const providerOptions: { label: string; value: EmailProvider }[] = [
  { label: 'Gmail', value: 'gmail' },
  { label: 'Outlook', value: 'outlook' },
  { label: 'Yahoo', value: 'yahoo' },
  { label: 'iCloud (coming soon)', value: 'icloud' },
  { label: 'Other (coming soon)', value: 'other' },
];

const serverManagedProviders: ServerProviderId[] = ['gmail', 'outlook'];
const unsupportedProviders: EmailProvider[] = ['icloud', 'other'];

export const EmailIntegrationScreen: React.FC<AppStackScreenProps<'EmailIntegration'>> = () => {
  const {
    emailAccounts,
    emailScanEnabled,
    emailScanStartDate,
    setEmailScanEnabled,
    setEmailScanStartDate,
    addEmailAccount,
    removeEmailAccount,
    scanEmailAccounts,
    saveEmailScanResults,
    isLoading,
    error,
  } = useReturnRemindersContext();

  const [newEmail, setNewEmail] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [selectedProvider, setSelectedProvider] = useState<EmailProvider>('gmail');
  const [localError, setLocalError] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [summary, setSummary] = useState<EmailScanSummary | undefined>();
  const [startDateInput, setStartDateInput] = useState<string>(emailScanStartDate ?? '');
  const [isSavingStart, setIsSavingStart] = useState(false);
  const [candidates, setCandidates] = useState<Array<ReturnLabelCandidate & { include: boolean }>>([]);
  const [isSavingResults, setIsSavingResults] = useState(false);
  const [availableServerProviders, setAvailableServerProviders] = useState<ServerProviderId[]>([]);
  const [isLoadingAuthProviders, setIsLoadingAuthProviders] = useState(false);
  const isYahooProvider = selectedProvider === 'yahoo';
  const yahooConfigured = useMemo(() => !!env.yahooClientId, []);

  const hasAccounts = emailAccounts.length > 0;

  const requiresServerAuth = useMemo(
    () => serverManagedProviders.includes(selectedProvider as ServerProviderId),
    [selectedProvider],
  );

  const isServerProviderEnabled = useMemo(() => {
    if (!requiresServerAuth) {
      return true;
    }
    return availableServerProviders.includes(selectedProvider as ServerProviderId);
  }, [availableServerProviders, requiresServerAuth, selectedProvider]);

  const isUnsupportedProvider = useMemo(
    () => unsupportedProviders.includes(selectedProvider),
    [selectedProvider],
  );

  const combinedError = useMemo(() => localError ?? error, [localError, error]);

  const includedCount = candidates.filter((candidate) => candidate.include).length;

  useEffect(() => {
    setStartDateInput(emailScanStartDate ?? '');
  }, [emailScanStartDate]);

  useEffect(() => {
    let cancelled = false;

    const loadProviders = async () => {
      setIsLoadingAuthProviders(true);
      try {
        const providers = await serverAuthService.listProviders();
        if (!cancelled) {
          setAvailableServerProviders(providers.map((provider) => provider.id));
        }
      } catch (err) {
        if (!cancelled) {
          setAvailableServerProviders([]);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingAuthProviders(false);
        }
      }
    };

    loadProviders();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggle = async (value: boolean) => {
    setLocalError(undefined);
    try {
      await setEmailScanEnabled(value);
    } catch (err) {
      setLocalError('Unable to update email permissions.');
    }
  };

  const handleSaveStartDate = async () => {
    setLocalError(undefined);
    setIsSavingStart(true);
    try {
      const trimmed = startDateInput.trim();
      await setEmailScanStartDate(trimmed ? trimmed : undefined);
    } catch (err) {
      setLocalError('Unable to save start date. Use ISO format (YYYY-MM-DD).');
    } finally {
      setIsSavingStart(false);
    }
  };

  const handleAddEmail = async () => {
    setLocalError(undefined);

    const trimmedLabel = newLabel.trim() || undefined;
    const typedEmail = newEmail.trim();

    if (isUnsupportedProvider) {
      setLocalError('Authentication for this provider is not supported yet. Choose Gmail, Outlook, or Yahoo.');
      return;
    }

    if (isYahooProvider) {
      if (!yahooConfigured) {
        setLocalError('Yahoo OAuth is not configured. Set EXPO_PUBLIC_YAHOO_CLIENT_ID before building.');
        return;
      }
    } else {
      if (!typedEmail) {
        setLocalError('Enter an email address to connect.');
        return;
      }
    }

    if (requiresServerAuth) {
      if (isLoadingAuthProviders) {
        setLocalError('Checking provider availability. Try again in a moment.');
        return;
      }

      if (!isServerProviderEnabled) {
        setLocalError('This provider is not enabled on the authentication server.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      if (isYahooProvider) {
        const authResult = await yahooAuthService.authorize();

        if (!authResult) {
          setLocalError('Yahoo sign-in was cancelled.');
          return;
        }

        await addEmailAccount({
          address: authResult.email,
          provider: 'yahoo',
          label: trimmedLabel ?? authResult.profile?.nickname,
          authMeta: authResult.meta,
          authSecrets: authResult.secrets,
        });
      } else if (requiresServerAuth) {
        const serverProvider = selectedProvider as ServerProviderId;
        const authResult = await serverBackedAuthService.authorize(serverProvider);

        if (!authResult) {
          setLocalError('Sign-in was cancelled.');
          return;
        }

        await addEmailAccount({
          address: typedEmail,
          provider: selectedProvider,
          label: trimmedLabel,
          authMeta: authResult.meta,
          authSecrets: authResult.secrets,
        });
      } else {
        await addEmailAccount({
          address: typedEmail,
          provider: selectedProvider,
          label: trimmedLabel,
        });
      }

      setNewEmail('');
      setNewLabel('');
      setSummary(undefined);
    } catch (err) {
      if (err instanceof Error) {
        setLocalError(err.message);
      } else {
        setLocalError('Unable to add email account.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveEmail = async (id: string) => {
    setLocalError(undefined);
    setSummary(undefined);
    try {
      await removeEmailAccount(id);
    } catch (err) {
      setLocalError('Unable to disconnect this email.');
    }
  };

  const handleScan = async () => {
    setLocalError(undefined);
    setIsScanning(true);
    try {
      const result = await scanEmailAccounts();
      setSummary(result.summary);
      setCandidates(
        result.candidates.map((candidate) => ({
          ...candidate,
          include: true,
        })),
      );
      if (result.summary.errors.length) {
        setLocalError(result.summary.errors[0]);
      }
    } catch (err) {
      setLocalError('Unable to scan connected email accounts.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleToggleCandidate = (id: string) => {
    setCandidates((prev) => prev.map((candidate) => (candidate.id === id ? { ...candidate, include: !candidate.include } : candidate)));
  };

  const handleUpdateCandidate = (id: string, updates: Partial<ReturnLabelCandidate>) => {
    setCandidates((prev) =>
      prev.map((candidate) => (candidate.id === id ? { ...candidate, ...updates } : candidate)),
    );
  };

  const handleSaveResults = async () => {
    const selected = candidates.filter((candidate) => candidate.include);
    if (!selected.length) {
      setLocalError('Select at least one return label to add.');
      return;
    }

    setLocalError(undefined);
    setIsSavingResults(true);
    try {
      await saveEmailScanResults(selected.map(({ include, ...rest }) => rest));
      setCandidates([]);
      setSummary(undefined);
    } catch (err) {
      if (err instanceof Error) {
        setLocalError(err.message);
      } else {
        setLocalError('Unable to add return labels.');
      }
    } finally {
      setIsSavingResults(false);
    }
  };

  const showScanButton = emailScanEnabled && hasAccounts;
  const showResultsSection = candidates.length > 0;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.headerCard}>
          <Text style={styles.title}>Email Integrations</Text>
          <Text style={styles.subtitle}>
            Authorize ReturnRemind to scan specific inboxes for return labels and order confirmations. All parsing happens
            on-device and only stores reminders you approve.
          </Text>
          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Enable email scanning</Text>
            <Switch value={emailScanEnabled} onValueChange={handleToggle} disabled={isLoading || isSubmitting} />
          </View>
          <View style={styles.startRow}>
            <View style={styles.startCopy}>
              <Text style={styles.startLabel}>Start scanning from</Text>
              <Text style={styles.startHint}>ISO date (YYYY-MM-DD) to ignore older emails.</Text>
            </View>
            <TextInput
              style={styles.startInput}
              placeholder="2025-01-01"
              placeholderTextColor={colors.textSecondary}
              value={startDateInput}
              onChangeText={setStartDateInput}
              autoCapitalize="none"
            />
            <Pressable
              style={[styles.startButton, (isSavingStart || isLoading) && styles.disabledButton]}
              onPress={handleSaveStartDate}
              disabled={isSavingStart || isLoading}
            >
              {isSavingStart ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Text style={styles.startButtonText}>Save</Text>
              )}
            </Pressable>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>Connect email account</Text>
          <Text style={styles.sectionSubtitle}>
            Add individual inboxes used for online shopping. You can connect multiple addresses to cover shared accounts.
          </Text>
          <TextInput
            style={[styles.input, isYahooProvider && styles.disabledInput]}
            placeholder={isYahooProvider ? 'Sign in with Yahoo to continue' : 'name@example.com'}
            placeholderTextColor={colors.textSecondary}
            autoCapitalize="none"
            keyboardType="email-address"
            value={newEmail}
            onChangeText={setNewEmail}
            editable={!isYahooProvider}
          />
          <TextInput
            style={styles.input}
            placeholder="Label (optional)"
            placeholderTextColor={colors.textSecondary}
            value={newLabel}
            onChangeText={setNewLabel}
          />
          <View style={styles.providerRow}>
            {providerOptions.map((option) => {
              const isSelected = option.value === selectedProvider;
              return (
                <Pressable
                  key={option.value}
                  style={[styles.providerChip, isSelected ? styles.providerChipSelected : null]}
                  onPress={() => setSelectedProvider(option.value)}
                >
                  <Text style={styles.providerChipText}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>
          {isYahooProvider ? (
            <>
              <Text style={styles.oauthNote}>Yahoo accounts require a sign-in window. We will redirect you to yahoo.com to grant access.</Text>
              {!yahooConfigured ? (
                <Text style={styles.oauthWarning}>Set EXPO_PUBLIC_YAHOO_CLIENT_ID before connecting a Yahoo account.</Text>
              ) : null}
            </>
          ) : null}
          {requiresServerAuth ? (
            <>
              <Text style={styles.oauthNote}>
                {selectedProvider === 'gmail' ? 'Google' : 'Microsoft'} will open a secure browser window so you can grant ReturnRemind limited read access for return-label detection.
              </Text>
              {isLoadingAuthProviders ? (
                <Text style={styles.oauthNote}>Checking authentication server configuration…</Text>
              ) : null}
              {!isServerProviderEnabled ? (
                <Text style={styles.oauthWarning}>This provider is not currently enabled on the ReturnRemind auth server.</Text>
              ) : null}
            </>
          ) : null}
          {isUnsupportedProvider ? (
            <Text style={styles.oauthWarning}>Authentication for this provider will be added in a future update.</Text>
          ) : null}
          <Pressable
            style={[
              styles.addButton,
              (isSubmitting ||
                isLoading ||
                isUnsupportedProvider ||
                (isYahooProvider && !yahooConfigured) ||
                (requiresServerAuth && (!isServerProviderEnabled || isLoadingAuthProviders))) && styles.disabledButton,
            ]}
            onPress={handleAddEmail}
            disabled={
              isSubmitting ||
              isLoading ||
              isUnsupportedProvider ||
              (isYahooProvider && !yahooConfigured) ||
              (requiresServerAuth && (!isServerProviderEnabled || isLoadingAuthProviders))
            }
          >
            {isSubmitting ? <ActivityIndicator color={colors.background} /> : <Text style={styles.addButtonText}>Add email</Text>}
          </Pressable>
        </View>

        <View style={styles.listCard}>
          <View style={styles.listHeader}>
            <Text style={styles.sectionTitle}>Connected inboxes</Text>
            <Text style={styles.sectionSubtitle}>{emailAccounts.length} linked</Text>
          </View>
          {emailAccounts.length === 0 ? (
            <Text style={styles.emptyState}>No email accounts connected yet.</Text>
          ) : (
            emailAccounts.map((account) => (
              <View key={account.id} style={styles.accountRow}>
                <View style={styles.accountCopy}>
                  <Text style={styles.accountEmail}>{account.address}</Text>
                  <Text style={styles.accountMeta}>
                    {account.label ? `${account.label} • ` : ''}Provider: {account.provider}
                  </Text>
                </View>
                <Pressable style={styles.removeButton} onPress={() => handleRemoveEmail(account.id)}>
                  <Text style={styles.removeButtonText}>Remove</Text>
                </Pressable>
              </View>
            ))
          )}
        </View>

        {showScanButton ? (
          <Pressable
            style={[styles.scanButton, (isScanning || isLoading) && styles.disabledButton]}
            onPress={handleScan}
            disabled={isScanning || isLoading}
          >
            {isScanning ? (
              <ActivityIndicator color={colors.background} />
            ) : (
              <Text style={styles.scanButtonText}>Scan for return emails</Text>
            )}
          </Pressable>
        ) : null}

        {showResultsSection ? (
          <View style={styles.resultsCard}>
            <View style={styles.resultsHeader}>
              <Text style={styles.sectionTitle}>Detected return labels</Text>
              <Text style={styles.sectionSubtitle}>{includedCount} selected</Text>
            </View>
            {candidates.map((candidate) => (
              <View key={candidate.id} style={styles.candidateBlock}>
                <View style={styles.candidateHeader}>
                  <Text style={styles.candidateTitle}>{candidate.itemName}</Text>
                  <Pressable style={styles.includeChip} onPress={() => handleToggleCandidate(candidate.id)}>
                    <Text style={[styles.includeChipText, !candidate.include && styles.includeChipTextMuted]}>
                      {candidate.include ? 'Included' : 'Excluded'}
                    </Text>
                  </Pressable>
                </View>
                <Text style={styles.candidateMeta}>Order: {candidate.orderNumber ?? 'N/A'}</Text>
                <Text style={styles.candidateMeta}>Return by: {new Date(candidate.returnDeadline).toLocaleDateString()}</Text>
                <TextInput
                  style={styles.input}
                  value={candidate.itemName}
                  onChangeText={(value) => handleUpdateCandidate(candidate.id, { itemName: value })}
                />
                <TextInput
                  style={[styles.input, styles.notesInput]}
                  placeholder="Notes (optional)"
                  placeholderTextColor={colors.textSecondary}
                  value={candidate.notes ?? ''}
                  onChangeText={(value) => handleUpdateCandidate(candidate.id, { notes: value || undefined })}
                  multiline
                />
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tracking:</Text>
                  <Text style={styles.detailValue}>{candidate.trackingNumber ?? 'Not provided'}</Text>
                </View>
                {candidate.qrCodeData ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>QR Code:</Text>
                    <Text style={styles.detailValue}>{candidate.qrCodeData}</Text>
                  </View>
                ) : null}
                {candidate.shippingLabelUrl ? (
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Label URL:</Text>
                    <Text style={styles.detailLink}>{candidate.shippingLabelUrl}</Text>
                  </View>
                ) : null}
              </View>
            ))}
            <Pressable
              style={[styles.commitButton, (isSavingResults || isLoading) && styles.disabledButton]}
              onPress={handleSaveResults}
              disabled={isSavingResults || isLoading}
            >
              {isSavingResults ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <Text style={styles.commitButtonText}>Add selected reminders</Text>
              )}
            </Pressable>
          </View>
        ) : null}

        {summary ? (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Last scan summary</Text>
            <Text style={styles.summaryLine}>Accounts scanned: {summary.accountsScanned}</Text>
            <Text style={styles.summaryLine}>Labels detected: {summary.labelsFound}</Text>
            <Text style={styles.summaryLine}>Skipped (future/duplicates): {summary.skippedCount}</Text>
            {summary.sampleSubjects.length ? (
              <View style={styles.sampleBlock}>
                <Text style={styles.sampleTitle}>Sample email subjects</Text>
                {summary.sampleSubjects.map((subject) => (
                  <Text key={subject} style={styles.sampleLine}>
                    • {subject}
                  </Text>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {combinedError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{combinedError}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    padding: 20,
    gap: 24,
  },
  headerCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  startRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  startCopy: {
    flex: 1,
    gap: 4,
  },
  startLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  startHint: {
    color: colors.textSecondary,
    fontSize: 12,
  },
  startInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    minWidth: 120,
  },
  startButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  startButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 14,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  toggleLabel: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  sectionSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
  },
  disabledInput: {
    opacity: 0.6,
  },
  providerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  providerChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
  },
  providerChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  providerChipText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 12,
  },
  addButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  oauthNote: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  oauthWarning: {
    color: colors.danger,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 4,
  },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyState: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  accountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  accountCopy: {
    flex: 1,
    marginRight: 12,
  },
  accountEmail: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  accountMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  removeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  removeButtonText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
  },
  scanButton: {
    backgroundColor: colors.success,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  scanButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  resultsCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  resultsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  candidateBlock: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    backgroundColor: colors.surfaceAlt,
  },
  candidateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  candidateTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  includeChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  includeChipText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  includeChipTextMuted: {
    color: colors.textSecondary,
  },
  candidateMeta: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  notesInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  detailValue: {
    color: colors.text,
    fontSize: 13,
  },
  detailLink: {
    color: colors.primary,
    fontSize: 13,
  },
  commitButton: {
    backgroundColor: colors.success,
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 14,
  },
  commitButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 16,
  },
  summaryCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 8,
  },
  summaryTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  summaryLine: {
    color: colors.text,
    fontSize: 14,
  },
  sampleBlock: {
    marginTop: 12,
    gap: 6,
  },
  sampleTitle: {
    color: colors.textSecondary,
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sampleLine: {
    color: colors.text,
    fontSize: 13,
  },
  errorCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 16,
    padding: 16,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
});
