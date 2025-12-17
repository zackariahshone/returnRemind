import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { ReturnReminder } from '../types/returnReminder';
import { colors } from '../theme/colors';
import { StatusBadge } from './StatusBadge';
import { ReminderQuickActions } from './ReminderQuickActions';

interface ReminderCardProps {
  reminder: ReturnReminder;
  onPress?: () => void;
}

export const ReminderCard: React.FC<ReminderCardProps> = ({ reminder, onPress }) => {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.itemName}>{reminder.itemName}</Text>
        <StatusBadge status={reminder.status} deadline={reminder.returnDeadline} />
      </View>
      <Text style={styles.retailer}>{reminder.retailer}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.metaLabel}>Return by</Text>
        <Text style={styles.metaValue}>{format(parseISO(reminder.returnDeadline), 'PPP')}</Text>
      </View>
      {reminder.orderNumber ? (
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Order #</Text>
          <Text style={styles.metaValue}>{reminder.orderNumber}</Text>
        </View>
      ) : null}
      {reminder.notes ? <Text style={styles.notes}>{reminder.notes}</Text> : null}
      <ReminderQuickActions reminder={reminder} onPressDetails={onPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
    marginRight: 12,
  },
  retailer: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaLabel: {
    color: colors.textSecondary,
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  metaValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  notes: {
    color: colors.textSecondary,
    fontSize: 14,
  },
});
