import type {
  PurchaseListItem,
  PurchasePriority,
  CompletePurchaseParams,
  PurchaseListWithStats,
} from '../types';

export interface PurchaseStatsResult {
  totalItems: number;
  completedItems: number;
  pendingItems: number;
  progressPercentage: number;
  estimatedTotalMinor: number;
  actualTotalMinor: number;
  remainingBudgetMinor: number;
  isOverBudget: boolean;
}

/**
 * Calculates progress, item totals, and budget variance for a purchase checklist.
 */
export function calculateListStats(
  items: PurchaseListItem[],
  budgetMinor: number = 0,
  isCompletedList: boolean = false
): PurchaseStatsResult {
  const totalItems = items.length;
  let completedItems = 0;
  let estimatedTotalMinor = 0;
  let actualTotalMinor = 0;

  for (const item of items) {
    if (item.isCompleted) {
      completedItems++;
    }
    estimatedTotalMinor += item.estimatedPriceMinor || 0;
    if (item.actualPriceMinor !== undefined && item.actualPriceMinor !== null) {
      actualTotalMinor += item.actualPriceMinor;
    }
  }

  const pendingItems = totalItems - completedItems;
  const progressPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  // If the list is already completed, compare budget against actual spent; otherwise compare with estimated.
  const referenceSpend = isCompletedList && actualTotalMinor > 0 ? actualTotalMinor : estimatedTotalMinor;
  const remainingBudgetMinor = budgetMinor > 0 ? budgetMinor - referenceSpend : 0;
  const isOverBudget = budgetMinor > 0 && referenceSpend > budgetMinor;

  return {
    totalItems,
    completedItems,
    pendingItems,
    progressPercentage,
    estimatedTotalMinor,
    actualTotalMinor,
    remainingBudgetMinor,
    isOverBudget,
  };
}

/**
 * Filters items by completion state and optional priority level.
 */
export function filterListItems(
  items: PurchaseListItem[],
  filter: 'all' | 'pending' | 'completed' = 'all',
  priority?: PurchasePriority
): PurchaseListItem[] {
  return items.filter((item) => {
    if (filter === 'pending' && item.isCompleted) return false;
    if (filter === 'completed' && !item.isCompleted) return false;
    if (priority && item.priority !== priority) return false;
    return true;
  });
}

/**
 * Validates checklist item input before saving.
 */
export function validatePurchaseItem(data: {
  name: string;
  quantity?: number;
  unit?: string;
  estimatedPriceMinor?: number;
}): { isValid: boolean; error?: string } {
  if (!data.name || data.name.trim().length === 0) {
    return { isValid: false, error: 'Item name cannot be empty.' };
  }
  if (data.quantity !== undefined && (isNaN(data.quantity) || data.quantity <= 0)) {
    return { isValid: false, error: 'Quantity must be greater than zero.' };
  }
  if (data.estimatedPriceMinor !== undefined && (isNaN(data.estimatedPriceMinor) || data.estimatedPriceMinor < 0)) {
    return { isValid: false, error: 'Estimated price cannot be negative.' };
  }
  return { isValid: true };
}

/**
 * Validates the purchase conversion parameters before creating expenses.
 */
export function validatePurchaseConversion(
  params: CompletePurchaseParams,
  list: PurchaseListWithStats,
  items: PurchaseListItem[]
): { isValid: boolean; error?: string; calculatedTotalMinor: number } {
  if (list.status === 'completed' || list.expenseTransactionId) {
    return {
      isValid: false,
      error: 'This purchase list has already been converted to expenses.',
      calculatedTotalMinor: 0,
    };
  }

  if (!params.accountId || params.accountId.trim().length === 0) {
    return { isValid: false, error: 'Please select an account for the purchase.', calculatedTotalMinor: 0 };
  }

  if (!params.paymentMethodId || params.paymentMethodId.trim().length === 0) {
    return { isValid: false, error: 'Please select a payment method for the purchase.', calculatedTotalMinor: 0 };
  }

  const priceMap = new Map(params.itemPrices.map((p) => [p.itemId, p]));
  let calculatedTotalMinor = 0;
  let includedCount = 0;

  for (const item of items) {
    const entry = priceMap.get(item.id);
    const isIncluded = entry ? entry.isIncluded : item.isCompleted;
    if (isIncluded) {
      const price = entry ? entry.actualPriceMinor : (item.actualPriceMinor || item.estimatedPriceMinor || 0);
      if (price < 0) {
        return { isValid: false, error: `Price for "${item.name}" cannot be negative.`, calculatedTotalMinor: 0 };
      }
      calculatedTotalMinor += price;
      includedCount++;
    }
  }

  if (includedCount === 0) {
    return {
      isValid: false,
      error: 'Please select at least one item to convert to expenses.',
      calculatedTotalMinor: 0,
    };
  }

  if (calculatedTotalMinor <= 0) {
    return {
      isValid: false,
      error: 'Total actual purchase cost must be greater than zero.',
      calculatedTotalMinor: 0,
    };
  }

  return { isValid: true, calculatedTotalMinor };
}
