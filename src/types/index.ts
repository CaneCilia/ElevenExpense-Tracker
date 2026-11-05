export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  type: TransactionType;
  amountMinor: number; // Integer minor units in base currency
  currencyCode: string; // Base currency: 'INR', 'EUR', etc.
  originalAmountMinor?: number; // Original transaction amount in original currency
  originalCurrency?: string; // Currency when recorded (e.g. 'EUR', 'USD')
  exchangeRate?: number; // Multiplier used at transaction time
  categoryId: string;
  accountId: string;
  paymentMethodId: string;
  occurredAt: string; // ISO 8601 string
  note?: string;
  merchant?: string; // Merchant name e.g. Amazon, Tesco, Swiggy
  isOnline?: boolean; // Online vs Offline transaction flag
  referenceNumber?: string; // Reference/UTR/Card Auth code
  receiptUri?: string; // Attached receipt image/document URI
  createdAt: string;
  updatedAt: string;
}

export type AccountType = 'cash' | 'bank' | 'wallet' | 'credit';

export interface Account {
  id: string;
  name: string;
  accountType: AccountType;
  currencyCode: string;
  openingBalanceMinor: number;
  isArchived: boolean;
}

export interface Category {
  id: string;
  name: string;
  transactionType: 'expense' | 'income' | 'both';
  iconKey: string;
  colorKey: string;
  isDefault: boolean;
  isArchived: boolean;
  sortOrder?: number;
}

export interface Budget {
  id: string;
  categoryId?: string; // Optional: null/undefined = overall monthly budget
  period: 'monthly';
  limitMinor: number;
  startDate: string;
  endDate: string;
}

export interface Transfer {
  id: string;
  sourceAccountId: string;
  destinationAccountId: string;
  amountMinor: number;
  occurredAt: string;
  note?: string;
}

export * from './purchase';
export * from './wishlist';
export * from './currency';
export * from './payment';
