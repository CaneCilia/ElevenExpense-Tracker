export type WishlistPriority = 'essential' | 'important' | 'optional' | 'low';

export type WishlistStatus = 'active' | 'purchased' | 'archived';

export interface WishlistItem {
  id: string;
  name: string;
  description?: string;
  estimatedPriceMinor: number;
  savedAmountMinor: number; // Allocated savings towards target
  priority: WishlistPriority;
  targetDate?: string; // Target purchase date (ISO 8601 or YYYY-MM-DD)
  categoryId?: string;
  categoryName?: string;
  productUrl?: string;
  status: WishlistStatus;
  purchasedAt?: string;
  actualPriceMinor?: number;
  expenseTransactionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WishlistInsights {
  totalItems: number;
  activeItems: number;
  purchasedItems: number;
  totalWishlistValueMinor: number;
  totalSavedAmountMinor: number;
  overallFundingPercentage: number;
  essentialItemsCount: number;
  upcomingPurchasesCount: number; // Target date within 30 days
  monthlySavingsRequiredMinor: number;
}

export interface ConvertWishlistToExpenseParams {
  itemId: string;
  actualPriceMinor: number;
  accountId: string;
  paymentMethodId: string;
  categoryId?: string;
  date?: string;
  note?: string;
}
