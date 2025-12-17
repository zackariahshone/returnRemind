import AsyncStorage from '@react-native-async-storage/async-storage';
import { addDays, formatISO } from 'date-fns';
import { ReturnReminder, ReturnReminderDraft, ReturnStatus } from '../types/returnReminder';

const STORAGE_KEY = 'return-reminders:v1';

const seedReminders: ReturnReminder[] = [
  {
    id: 'seed-1',
    retailer: 'Amazon',
    orderNumber: '113-9988776-445566',
    itemName: 'Noise Cancelling Headphones',
    purchaseDate: formatISO(addDays(new Date(), -10)),
    returnDeadline: formatISO(addDays(new Date(), 20)),
    status: 'pending',
    trackingNumber: undefined,
    notes: 'Needs drop-off at UPS Store',
    createdAt: formatISO(new Date()),
    updatedAt: formatISO(new Date()),
  },
  {
    id: 'seed-2',
    retailer: 'ShopApp',
    orderNumber: 'SHOP-55421',
    itemName: 'Vintage Denim Jacket',
    purchaseDate: formatISO(addDays(new Date(), -18)),
    returnDeadline: formatISO(addDays(new Date(), 5)),
    status: 'pending',
    trackingNumber: undefined,
    notes: 'Return label in email',
    createdAt: formatISO(new Date()),
    updatedAt: formatISO(new Date()),
  },
  {
    id: 'seed-3',
    retailer: 'BestBuy',
    orderNumber: 'BBY01-771223769668',
    itemName: '4K Streaming Stick',
    purchaseDate: formatISO(addDays(new Date(), -30)),
    returnDeadline: formatISO(addDays(new Date(), -1)),
    status: 'pending',
    trackingNumber: undefined,
    notes: 'Return by mail to avoid restocking fee',
    createdAt: formatISO(new Date()),
    updatedAt: formatISO(new Date()),
  },
];

export const returnReminderService = {
  async bootstrap(): Promise<ReturnReminder[]> {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);

    if (!stored) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedReminders));
      return seedReminders;
    }

    return JSON.parse(stored) as ReturnReminder[];
  },

  async list(): Promise<ReturnReminder[]> {
    const stored = await AsyncStorage.getItem(STORAGE_KEY);
    if (!stored) {
      return this.bootstrap();
    }

    return JSON.parse(stored) as ReturnReminder[];
  },

  async save(reminders: ReturnReminder[]): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(reminders));
  },

  async upsert(draft: ReturnReminderDraft): Promise<ReturnReminder[]> {
    const reminders = await this.list();

    if (draft.id) {
      const updatedReminders = reminders.map((reminder) =>
        reminder.id === draft.id
          ? {
              ...reminder,
              ...draft,
              status: draft.status ?? reminder.status,
              updatedAt: formatISO(new Date()),
            }
          : reminder,
      );

      await this.save(updatedReminders);
      return updatedReminders;
    }

    const newReminder: ReturnReminder = {
      id: `reminder-${Date.now()}`,
      retailer: draft.retailer,
      orderNumber: draft.orderNumber,
      itemName: draft.itemName,
      purchaseDate: draft.purchaseDate,
      returnDeadline: draft.returnDeadline,
      status: draft.status ?? 'pending',
      trackingNumber: draft.trackingNumber,
      qrCodeData: draft.qrCodeData,
      shippingLabelUrl: draft.shippingLabelUrl,
      notes: draft.notes,
      createdAt: formatISO(new Date()),
      updatedAt: formatISO(new Date()),
    };

    const updatedReminders = [newReminder, ...reminders];
    await this.save(updatedReminders);
    return updatedReminders;
  },

  async updateStatus(id: string, status: ReturnStatus): Promise<ReturnReminder[]> {
    const reminders = await this.list();
    const updatedReminders = reminders.map((reminder) =>
      reminder.id === id
        ? {
            ...reminder,
            status,
            updatedAt: formatISO(new Date()),
          }
        : reminder,
    );

    await this.save(updatedReminders);
    return updatedReminders;
  },

  async remove(id: string): Promise<ReturnReminder[]> {
    const reminders = await this.list();
    const updatedReminders = reminders.filter((reminder) => reminder.id !== id);
    await this.save(updatedReminders);
    return updatedReminders;
  },
};
