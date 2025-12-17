import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { format, parseISO } from 'date-fns';
import { AppStackScreenProps } from '../navigation/types';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';
import { colors } from '../theme/colors';
import { ReminderQuickActions } from '../components/ReminderQuickActions';

export const ReminderDetailScreen: React.FC<AppStackScreenProps<'ReminderDetail'>> = ({ route }) => {
  const { reminderId } = route.params;
  const { reminders } = useReturnRemindersContext();

  const reminder = useMemo(() => reminders.find((item) => item.id === reminderId), [reminders, reminderId]);

  if (!reminder) {
    return (
      <View style={styles.centered}>
        <Text style={styles.missing}>Reminder not found.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.section}>
        <Text style={styles.title}>{reminder.itemName}</Text>
        <Text style={styles.retailer}>{reminder.retailer}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Key Dates</Text>
        <Row label="Purchased" value={format(parseISO(reminder.purchaseDate), 'PPP')} />
        <Row label="Return Deadline" value={format(parseISO(reminder.returnDeadline), 'PPP')} />
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Order Details</Text>
        <Row label="Order Number" value={reminder.orderNumber ?? 'Not provided'} />
        <Row label="Tracking" value={reminder.trackingNumber ?? 'No tracking yet'} />
        {reminder.qrCodeData ? <Row label="QR Code" value={reminder.qrCodeData} /> : null}
        {reminder.shippingLabelUrl ? <Row label="Label URL" value={reminder.shippingLabelUrl} /> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Notes</Text>
        <Text style={styles.body}>{reminder.notes ?? 'Add notes to keep important details handy.'}</Text>
      </View>

      <ReminderQuickActions reminder={reminder} />
    </ScrollView>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 24,
    backgroundColor: colors.background,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  missing: {
    color: colors.textSecondary,
    fontSize: 16,
  },
  section: {
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
  },
  retailer: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  heading: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  label: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  value: {
    color: colors.text,
    fontSize: 14,
    flexShrink: 1,
    textAlign: 'right',
  },
  body: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 20,
  },
});
