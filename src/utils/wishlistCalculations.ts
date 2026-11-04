import type {
  WishlistItem,
  WishlistStatus,
  WishlistPriority,
  ConvertWishlistToExpenseParams,
} from '../types';

export interface WishlistProgressResult {
  fundingPercentage: number;
  remainingMinor: number;
  isFullyFunded: boolean;
}

/**
 * Calculates savings progress percentage and remaining amount required.
 */
export function calculateWishlistProgress(
  estimatedPriceMinor: number,
  savedAmountMinor: number = 0
): WishlistProgressResult {
  if (estimatedPriceMinor <= 0) {
    return {
      fundingPercentage: 100,
      remainingMinor: 0,
      isFullyFunded: true,
    };
  }

  const fundingPercentage = Math.min(
    100,
    Math.max(0, Math.round((savedAmountMinor / estimatedPriceMinor) * 100))
  );
  const remainingMinor = Math.max(0, estimatedPriceMinor - savedAmountMinor);
  const isFullyFunded = savedAmountMinor >= estimatedPriceMinor;

  return {
    fundingPercentage,
    remainingMinor,
    isFullyFunded,
  };
}

/**
 * Calculates remaining days until target purchase date and human-readable label.
 */
export function calculateDaysRemaining(targetDate?: string): {
  days: number | null;
  statusText: string;
  isOverdue: boolean;
} {
  if (!targetDate) {
    return { days: null, statusText: 'No target date', isOverdue: false };
  }

  const target = new Date(targetDate);
  if (isNaN(target.getTime())) {
    return { days: null, statusText: 'Invalid date', isOverdue: false };
  }

  const now = new Date();
  // Normalize dates to midnight for fair day difference
  const targetMidnight = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  const nowMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffMs = targetMidnight.getTime() - nowMidnight.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) {
    return {
      days,
      statusText: `${Math.abs(days)}d overdue`,
      isOverdue: true,
    };
  } else if (days === 0) {
    return {
      days: 0,
      statusText: 'Due today',
      isOverdue: false,
    };
  } else if (days === 1) {
    return {
      days: 1,
      statusText: 'Due tomorrow',
      isOverdue: false,
    };
  } else {
    return {
      days,
      statusText: `in ${days} days`,
      isOverdue: false,
    };
  }
}

/**
 * Filters wishlist items by status, priority, and text search query.
 */
export function filterWishlistItems(
  items: WishlistItem[],
  status?: WishlistStatus,
  priority?: WishlistPriority,
  searchQuery?: string
): WishlistItem[] {
  const query = searchQuery?.trim().toLowerCase();

  return items.filter((item) => {
    if (status && item.status !== status) return false;
    if (priority && item.priority !== priority) return false;
    if (query && query.length > 0) {
      const matchName = item.name.toLowerCase().includes(query);
      const matchDesc = item.description?.toLowerCase().includes(query);
      const matchCategory = item.categoryName?.toLowerCase().includes(query);
      if (!matchName && !matchDesc && !matchCategory) return false;
    }
    return true;
  });
}

/**
 * Validates wishlist item fields before persistence.
 */
export function validateWishlistItem(data: {
  name: string;
  estimatedPriceMinor: number;
  savedAmountMinor?: number;
}): { isValid: boolean; error?: string } {
  if (!data.name || data.name.trim().length === 0) {
    return { isValid: false, error: 'Product name cannot be empty.' };
  }
  if (isNaN(data.estimatedPriceMinor) || data.estimatedPriceMinor <= 0) {
    return { isValid: false, error: 'Estimated price must be greater than zero.' };
  }
  if (data.savedAmountMinor !== undefined && (isNaN(data.savedAmountMinor) || data.savedAmountMinor < 0)) {
    return { isValid: false, error: 'Saved amount cannot be negative.' };
  }
  return { isValid: true };
}

/**
 * Validates wishlist to expense conversion params to prevent duplicates and bad financial entries.
 */
export function validateWishlistToExpenseConversion(
  params: ConvertWishlistToExpenseParams,
  item: WishlistItem
): { isValid: boolean; error?: string } {
  if (item.status === 'purchased' || item.expenseTransactionId) {
    return {
      isValid: false,
      error: 'This wishlist item has already been marked as purchased and converted to an expense.',
    };
  }

  if (!params.accountId || params.accountId.trim().length === 0) {
    return { isValid: false, error: 'Please select an account for the purchase.' };
  }

  if (!params.paymentMethodId || params.paymentMethodId.trim().length === 0) {
    return { isValid: false, error: 'Please select a payment method.' };
  }

  if (isNaN(params.actualPriceMinor) || params.actualPriceMinor <= 0) {
    return { isValid: false, error: 'Actual purchase price must be greater than zero.' };
  }

  return { isValid: true };
}
