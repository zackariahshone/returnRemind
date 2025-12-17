export type ReturnPlatform = 'Amazon' | 'ShopApp' | 'Target' | 'BestBuy' | 'Other';

export type ReturnStatus = 'pending' | 'shipped' | 'completed';

export interface ReturnReminder {
  id: string;
  retailer: ReturnPlatform | string;
  orderNumber?: string;
  itemName: string;
  purchaseDate: string;
  returnDeadline: string;
  status: ReturnStatus;
  trackingNumber?: string;
  qrCodeData?: string;
  shippingLabelUrl?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnReminderDraft {
  id?: string;
  retailer: ReturnPlatform | string;
  orderNumber?: string;
  itemName: string;
  purchaseDate: string;
  returnDeadline: string;
  status?: ReturnStatus;
  trackingNumber?: string;
  qrCodeData?: string;
  shippingLabelUrl?: string;
  notes?: string;
}
