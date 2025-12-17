import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';
import { ReminderList } from '../components/ReminderList';
import { SectionHeader } from '../components/SectionHeader';
import { useReminderMetrics, isReminderDueSoon, isReminderOverdue } from '../hooks/useReminderMetrics';
import { MetricCard } from '../components/MetricCard';
import { colors } from '../theme/colors';
import { EmptyState } from '../components/EmptyState';
import { AppStackScreenProps } from '../navigation/types';

export const DashboardScreen: React.FC = () => {
  const navigation = useNavigation<AppStackScreenProps<'Dashboard'>['navigation']>();
  const { reminders, isLoading } = useReturnRemindersContext();
  const metrics = useReminderMetrics(reminders);

  const { overdue, dueSoon, pending, completed } = useMemo(() => {
    return reminders.reduce(
      (
        acc,
        reminder,
      ) => {
        if (reminder.status === 'completed') {
          acc.completed.push(reminder);
        } else if (isReminderOverdue(reminder)) {
          acc.overdue.push(reminder);
        } else if (isReminderDueSoon(reminder)) {
          acc.dueSoon.push(reminder);
        } else {
          acc.pending.push(reminder);
        }
        return acc;
      },
      { overdue: [] as typeof reminders, dueSoon: [] as typeof reminders, pending: [] as typeof reminders, completed: [] as typeof reminders },
    );
  }, [reminders]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Return Remind</Text>
        <Text style={styles.subtitle}>Track deadlines across Amazon, Shop App, Target, and more.</Text>

        <View style={styles.metricsRow}>
          <MetricCard label="Total" value={metrics.total} />
          <MetricCard label="Due Soon" value={metrics.dueSoon} color={colors.warning} />
          <MetricCard label="Overdue" value={metrics.overdue} color={colors.danger} />
        </View>

        <View style={styles.importCard}>
          <View style={styles.importCopy}>
            <Text style={styles.importTitle}>Import Amazon orders</Text>
            <Text style={styles.importSubtitle}>Upload an order history CSV to create reminders automatically.</Text>
          </View>
          <Pressable style={styles.importButton} onPress={() => navigation.navigate('AmazonImport')}>
            <Text style={styles.importButtonText}>Import CSV</Text>
          </Pressable>
        </View>

        <View style={styles.importCard}>
          <View style={styles.importCopy}>
            <Text style={styles.importTitle}>Connect email inboxes</Text>
            <Text style={styles.importSubtitle}>Allow ReturnRemind to scan selected emails for return labels.</Text>
          </View>
          <Pressable style={styles.importButton} onPress={() => navigation.navigate('EmailIntegration')}>
            <Text style={styles.importButtonText}>Manage</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <SectionHeader
            title="Upcoming Returns"
            actionLabel="Add Reminder"
            onPressAction={() => navigation.navigate('ReminderForm', { mode: 'create' })}
          />
          {isLoading ? (
            <EmptyState title="Loading reminders" subtitle="Fetching your return plan" />
          ) : pending.length === 0 && dueSoon.length === 0 && overdue.length === 0 ? (
            <EmptyState title="No pending returns" subtitle="Add a reminder to stay ahead of deadlines." />
          ) : (
            <View style={styles.listSpace}>
              {[...dueSoon, ...overdue, ...pending].length ? (
                <ReminderList
                  reminders={[...dueSoon, ...overdue, ...pending]}
                  onSelectReminder={(reminder) => navigation.navigate('ReminderDetail', { reminderId: reminder.id })}
                />
              ) : null}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <SectionHeader title="Completed Returns" />
          {completed.length ? (
            <ReminderList
              reminders={completed}
              onSelectReminder={(reminder) => navigation.navigate('ReminderDetail', { reminderId: reminder.id })}
            />
          ) : (
            <EmptyState title="No completed returns" subtitle="Mark returns completed to see them here." />
          )}
        </View>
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
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  importCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 16,
  },
  importCopy: {
    flex: 1,
    gap: 4,
  },
  importTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  importSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  importButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  importButtonText: {
    color: colors.background,
    fontWeight: '700',
    fontSize: 14,
  },
  section: {
    gap: 16,
  },
  listSpace: {
    gap: 16,
  },
});
