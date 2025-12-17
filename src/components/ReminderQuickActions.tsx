import React, { useCallback } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { ReturnReminder } from '../types/returnReminder';
import { colors } from '../theme/colors';
import { useReturnRemindersContext } from '../context/ReturnRemindersContext';

interface ReminderQuickActionsProps {
  reminder: ReturnReminder;
  onPressDetails?: () => void;
}

export const ReminderQuickActions: React.FC<ReminderQuickActionsProps> = ({ reminder, onPressDetails }) => {
  const { updateStatus, deleteReminder } = useReturnRemindersContext();

  const handleConfirmDelete = useCallback(() => {
    Alert.alert('Delete reminder', `Remove ${reminder.itemName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteReminder(reminder.id),
      },
    ]);
  }, [deleteReminder, reminder.id, reminder.itemName]);

  return (
    <View style={styles.container}>
      <View style={styles.primaryButtons}>
        {reminder.status !== 'shipped' && reminder.status !== 'completed' ? (
          <Pressable style={[styles.button, styles.primaryButton]} onPress={() => updateStatus(reminder.id, 'shipped')}>
            <Text style={styles.primaryText}>Mark Shipped</Text>
          </Pressable>
        ) : null}
        {reminder.status !== 'completed' ? (
          <Pressable style={[styles.button, styles.successButton]} onPress={() => updateStatus(reminder.id, 'completed')}>
            <Text style={styles.primaryText}>Mark Completed</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.secondaryButtons}>
        <Pressable style={styles.secondaryButton} onPress={onPressDetails}>
          <Text style={styles.secondaryText}>Details</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={handleConfirmDelete}>
          <Text style={styles.dangerText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  primaryButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  button: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: colors.primaryDark,
  },
  successButton: {
    backgroundColor: colors.success,
  },
  primaryText: {
    color: colors.background,
    fontWeight: '600',
    fontSize: 14,
  },
  secondaryButton: {
    paddingVertical: 6,
  },
  secondaryText: {
    color: colors.textSecondary,
    fontSize: 14,
  },
  dangerText: {
    color: colors.danger,
    fontSize: 14,
  },
});
