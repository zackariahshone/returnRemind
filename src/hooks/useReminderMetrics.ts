import { differenceInCalendarDays, isAfter, isBefore, parseISO } from 'date-fns';
import { useMemo } from 'react';
import { ReturnReminder } from '../types/returnReminder';

export interface ReminderMetrics {
  total: number;
  overdue: number;
  dueSoon: number;
  completed: number;
}

export const useReminderMetrics = (reminders: ReturnReminder[]): ReminderMetrics => {
  return useMemo(() => {
    const today = new Date();

    return reminders.reduce<ReminderMetrics>(
      (acc, reminder) => {
        acc.total += 1;

        const deadline = parseISO(reminder.returnDeadline);

        if (reminder.status === 'completed') {
          acc.completed += 1;
          return acc;
        }

        if (isBefore(deadline, today)) {
          acc.overdue += 1;
        } else if (differenceInCalendarDays(deadline, today) <= 3) {
          acc.dueSoon += 1;
        }

        return acc;
      },
      { total: 0, overdue: 0, dueSoon: 0, completed: 0 },
    );
  }, [reminders]);
};

export const isReminderOverdue = (reminder: ReturnReminder): boolean => {
  return reminder.status !== 'completed' && isBefore(parseISO(reminder.returnDeadline), new Date());
};

export const isReminderDueSoon = (reminder: ReturnReminder): boolean => {
  if (reminder.status === 'completed') {
    return false;
  }

  const today = new Date();
  const deadline = parseISO(reminder.returnDeadline);

  return isAfter(deadline, today) && differenceInCalendarDays(deadline, today) <= 3;
};
