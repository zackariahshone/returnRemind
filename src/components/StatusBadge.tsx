import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { differenceInCalendarDays, isBefore, parseISO } from 'date-fns';
import { ReturnStatus } from '../types/returnReminder';
import { colors } from '../theme/colors';

interface StatusBadgeProps {
  status: ReturnStatus;
  deadline: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, deadline }) => {
  const deadlineDate = parseISO(deadline);
  const today = new Date();
  const overdue = status !== 'completed' && isBefore(deadlineDate, today);
  const dueSoon = status !== 'completed' && !overdue && differenceInCalendarDays(deadlineDate, today) <= 3;

  let badgeColor = colors.surfaceAlt;
  let text: string = status;

  if (status === 'completed') {
    badgeColor = colors.success;
    text = 'Completed';
  } else if (status === 'shipped') {
    badgeColor = colors.primary;
    text = 'Shipped';
  } else if (overdue) {
    badgeColor = colors.danger;
    text = 'Overdue';
  } else if (dueSoon) {
    badgeColor = colors.warning;
    text = 'Due Soon';
  } else {
    text = 'Pending';
  }

  return (
    <View style={[styles.badge, { backgroundColor: badgeColor }]}> 
      <Text style={styles.text}>{text.toUpperCase()}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  text: {
    color: colors.background,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
