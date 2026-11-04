export type PurchasePriority = 'essential' | 'important' | 'optional' | 'low';

export type PurchaseListStatus = 'active' | 'completed' | 'archived';

export type ExpenseGenerationMode = 'single' | 'itemized';

export interface PurchaseList {
  id: string;
  name: string;
  categoryId?: string;
  budgetMinor: number; // Planned budget ceiling (in minor units)
  status: PurchaseListStatus;
  completedAt?: string;
  expenseTransactionId?: string; // Single transaction link if recorded as one expense
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseListItem {
  id: string;
  listId: string;
  name: string;
  quantity: number;
  unit: string; // e.g. 'kg', 'litres', 'pack', 'pcs'
  estimatedPriceMinor: number;
  actualPriceMinor?: number;
  priority: PurchasePriority;
  categoryId?: string;
  notes?: string;
  isCompleted: boolean;
  expenseTransactionId?: string; // Item-level transaction link if recorded individually
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseListWithStats extends PurchaseList {
  totalItems: number;
  completedItems: number;
  estimatedTotalMinor: number;
  actualTotalMinor: number;
  progressPercentage: number;
  categoryName?: string;
}

export interface CompletePurchaseItemPrice {
  itemId: string;
  actualPriceMinor: number;
  isIncluded: boolean;
}

export interface CompletePurchaseParams {
  listId: string;
  accountId: string;
  paymentMethodId: string;
  mode: ExpenseGenerationMode;
  itemPrices: CompletePurchaseItemPrice[];
  date?: string;
  note?: string;
}
