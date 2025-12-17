import Papa, { ParseError } from 'papaparse';
import { addDays, formatISO, isValid, parse } from 'date-fns';
import { ReturnReminder } from '../types/returnReminder';

export interface AmazonImportSummary {
  createdCount: number;
  skippedCount: number;
  errors: string[];
}

interface AmazonImportResult {
  reminders: ReturnReminder[];
  summary: AmazonImportSummary;
}

const ORDER_ID_KEYS = ['Order ID', 'Order Number'];
const ORDER_DATE_KEYS = ['Order Date', 'Purchase Date'];
const ITEM_NAME_KEYS = ['Title', 'Item Name', 'Product Name'];
const RETURN_WINDOW_KEYS = [
  'Return Deadline',
  'Return Window End Date',
  'Return Window',
  'Return by Date',
  'Return Window Closing Date',
];
const SELLER_KEYS = ['Seller', 'Sold By'];
const CONDITION_KEYS = ['Condition'];
const QUANTITY_KEYS = ['Quantity'];
const DEFAULT_RETURN_WINDOW_DAYS = 30;

const DATE_FORMATS = ['MM/dd/yyyy', 'MM/dd/yy', 'M/d/yyyy', 'M/d/yy', 'yyyy-MM-dd'];

const normaliseKey = (value: string | undefined): string | undefined => {
  if (!value) {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
};

const findValue = (row: Record<string, string>, keys: string[]): string | undefined => {
  for (const key of keys) {
    const value = normaliseKey(row[key]);
    if (value) {
      return value;
    }
  }
  return undefined;
};

const parseDate = (raw?: string): Date | undefined => {
  if (!raw) {
    return undefined;
  }

  const direct = new Date(raw);
  if (isValid(direct)) {
    return direct;
  }

  for (const format of DATE_FORMATS) {
    const parsed = parse(raw, format, new Date());
    if (isValid(parsed)) {
      return parsed;
    }
  }

  return undefined;
};

const buildNotes = (row: Record<string, string>): string | undefined => {
  const seller = findValue(row, SELLER_KEYS);
  const condition = findValue(row, CONDITION_KEYS);
  const quantity = findValue(row, QUANTITY_KEYS);

  const notes: string[] = [];

  if (seller) {
    notes.push(`Sold by: ${seller}`);
  }
  if (condition) {
    notes.push(`Condition: ${condition}`);
  }
  if (quantity) {
    notes.push(`Quantity: ${quantity}`);
  }

  return notes.length ? notes.join('\n') : undefined;
};

const computeReturnDeadline = (row: Record<string, string>, purchaseDate?: Date): Date => {
  const rawDeadline = findValue(row, RETURN_WINDOW_KEYS);
  const parsedDeadline = rawDeadline ? parseDate(rawDeadline) : undefined;

  if (parsedDeadline) {
    return parsedDeadline;
  }

  const baseDate = purchaseDate ?? new Date();
  return addDays(baseDate, DEFAULT_RETURN_WINDOW_DAYS);
};

const buildUniqueKey = (orderNumber: string | undefined, itemName: string, isoPurchaseDate: string): string => {
  return (orderNumber ?? `${itemName}::${isoPurchaseDate}`).toLowerCase();
};

export const amazonCsvImportService = {
  ingest(csvContent: string, existingReminders: ReturnReminder[]): AmazonImportResult {
    const parseResult = Papa.parse<Record<string, string>>(csvContent, {
      header: true,
      skipEmptyLines: true,
    });

    const errors = parseResult.errors.map((error: ParseError) => `Row ${error.row ?? 'unknown'}: ${error.message}`);

    const existingKeys = new Set(
      existingReminders.map((reminder) => buildUniqueKey(reminder.orderNumber, reminder.itemName, reminder.purchaseDate)),
    );

    const createdReminders: ReturnReminder[] = [];
    let skippedCount = 0;

    parseResult.data.forEach((row: Record<string, string>, index: number) => {
      const orderNumber = findValue(row, ORDER_ID_KEYS);
      const rawPurchaseDate = findValue(row, ORDER_DATE_KEYS);
      const itemName = findValue(row, ITEM_NAME_KEYS) ?? 'Amazon Purchase';

      const purchaseDate = parseDate(rawPurchaseDate) ?? new Date();
      const purchaseDateIso = formatISO(purchaseDate);

      const uniqueKey = buildUniqueKey(orderNumber, itemName, purchaseDateIso);
      if (existingKeys.has(uniqueKey)) {
        skippedCount += 1;
        return;
      }

      const deadlineDate = computeReturnDeadline(row, purchaseDate);
      const notes = buildNotes(row);

      const reminder: ReturnReminder = {
        id: `reminder-${Date.now()}-${index}`,
        retailer: 'Amazon',
        orderNumber: orderNumber,
        itemName,
        purchaseDate: purchaseDateIso,
        returnDeadline: formatISO(deadlineDate),
        status: 'pending',
        trackingNumber: undefined,
        notes,
        createdAt: formatISO(new Date()),
        updatedAt: formatISO(new Date()),
      };

      createdReminders.push(reminder);
      existingKeys.add(uniqueKey);
    });

    const reminders = [...createdReminders, ...existingReminders].sort((a, b) =>
      a.returnDeadline.localeCompare(b.returnDeadline),
    );

    return {
      reminders,
      summary: {
        createdCount: createdReminders.length,
        skippedCount,
        errors,
      },
    };
  },
};

export type AmazonCsvImportService = typeof amazonCsvImportService;
