import React from 'react';
import { StyleSheet, View } from 'react-native';
import { ReturnReminder } from '../types/returnReminder';
import { ReminderCard } from './ReminderCard';

type ReminderListProps = {
  reminders: ReturnReminder[];
  onSelectReminder?: (reminder: ReturnReminder) => void;
};

export const ReminderList: React.FC<ReminderListProps> = ({ reminders, onSelectReminder }) => {
  return (
    <View style={styles.container}>
      {reminders.map((reminder) => (
        <ReminderCard key={reminder.id} reminder={reminder} onPress={() => onSelectReminder?.(reminder)} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
});
