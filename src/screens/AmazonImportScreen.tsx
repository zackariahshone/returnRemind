import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { colors } from '../theme/colors';
import { AppStackScreenProps } from '../navigation/types';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';
import { AmazonImportSummary } from '../services/amazonCsvImportService';

export const AmazonImportScreen: React.FC<AppStackScreenProps<'AmazonImport'>> = () => {
  const { importAmazonOrders } = useReturnRemindersContext();
  const [isImporting, setIsImporting] = useState(false);
  const [summary, setSummary] = useState<AmazonImportSummary | undefined>();
  const [error, setError] = useState<string | undefined>();

  const handleImport = async () => {
    setError(undefined);
    setSummary(undefined);

    const result = await DocumentPicker.getDocumentAsync({ type: 'text/csv', multiple: false });
    if (result.canceled || !result.assets?.length) {
      return;
    }

    setIsImporting(true);
    try {
      const asset = result.assets[0];
      const content = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: 'utf8',
      });

      const outcome = await importAmazonOrders(content);
      setSummary(outcome);
    } catch (err) {
      setError('Unable to import CSV. Please try again.');
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.introCard}>
        <Text style={styles.title}>Import Amazon Orders</Text>
        <Text style={styles.subtitle}>
          Download your order history CSV from Amazon, then use the button below to import and create return reminders
          automatically. We estimate a 30-day return window when Amazon does not provide one.
        </Text>
        <Text style={styles.step}>1. Amazon &gt; Accounts &amp; Lists &gt; Account &gt; Order History Reports</Text>
        <Text style={styles.step}>2. Generate a report covering the purchases you want to track</Text>
        <Text style={styles.step}>3. Tap “Select CSV” and choose the downloaded file</Text>
      </View>

      <Pressable style={styles.button} onPress={handleImport} disabled={isImporting}>
        {isImporting ? <ActivityIndicator color={colors.background} /> : <Text style={styles.buttonText}>Select CSV</Text>}
      </Pressable>

      {summary ? (
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>Import complete</Text>
          <Text style={styles.summaryLine}>Created reminders: {summary.createdCount}</Text>
          <Text style={styles.summaryLine}>Skipped (already tracked): {summary.skippedCount}</Text>
          {summary.errors.length ? (
            <View style={styles.errorBlock}>
              <Text style={styles.errorTitle}>Rows we could not import:</Text>
              {summary.errors.map((message) => (
                <Text key={message} style={styles.errorLine}>
                  • {message}
                </Text>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 24,
    backgroundColor: colors.background,
  },
  introCard: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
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
  step: {
    color: colors.text,
    fontSize: 14,
  },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
  },
  buttonText: {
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
  errorBlock: {
    marginTop: 12,
    gap: 6,
  },
  errorTitle: {
    color: colors.warning,
    fontSize: 14,
    fontWeight: '600',
  },
  errorLine: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  errorCard: {
    backgroundColor: colors.surface,
    borderColor: colors.danger,
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  errorText: {
    color: colors.danger,
    fontSize: 14,
  },
});
