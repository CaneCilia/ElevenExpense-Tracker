import type {
  Budget,
  BudgetPeriod,
  BudgetEvaluation,
  BudgetTierLevel,
  PurchaseBudgetImpact,
  Transaction,
} from '../types';

/**
 * Returns ISO date boundaries for a given budget period.
 */
export function getBudgetPeriodBounds(
  period: BudgetPeriod,
  customStart?: string,
  customEnd?: string
): { start: string; end: string } {
  const now = new Date();

  if (period === 'daily') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start: start.toISOString(), end: end.toISOString() };
  }

  if (period === 'weekly') {
    const day = now.getDay();
    // In standard ISO, Monday is day 1, Sunday is day 7
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMonday, 0, 0, 0, 0);
    const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 23, 59, 59, 999);
    return { start: monday.toISOString(), end: sunday.toISOString() };
  }

  if (period === 'monthly') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    return { start: start.toISOString(), end: end.toISOString() };
  }

  // Custom period
  if (customStart && customEnd) {
    return { start: customStart, end: customEnd };
  }

  // Fallback to month
  const start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { start: start.toISOString(), end: end.toISOString() };
}

/**
 * Evaluates budget spending, percentage utilisation, and multi-tier alert status.
 */
export function evaluateBudget(
  budget: Budget,
  transactions: Transaction[]
): BudgetEvaluation {
  const startDate = new Date(budget.startDate).getTime();
  const endDate = new Date(budget.endDate).getTime();

  let spentMinor = 0;

  for (const tx of transactions) {
    if (tx.type !== 'expense') continue;

    const txDate = new Date(tx.occurredAt).getTime();
    if (txDate < startDate || txDate > endDate) continue;

    if (budget.categoryId && tx.categoryId !== budget.categoryId) continue;

    spentMinor += tx.amountMinor;
  }

  const limitMinor = budget.limitMinor;
  const remainingMinor = Math.max(0, limitMinor - spentMinor);
  const percentageUsed = limitMinor > 0 ? Math.round((spentMinor / limitMinor) * 100) : 0;
  const isExceeded = spentMinor >= limitMinor;

  let tier: BudgetTierLevel = 'safe';
  if (percentageUsed >= 100) {
    tier = 'exceeded';
  } else if (percentageUsed >= 75) {
    tier = 'warning';
  } else if (percentageUsed >= 50) {
    tier = 'caution';
  }

  // Check configured alert thresholds
  const thresholds = budget.alertThresholds || [50, 75, 90, 100];
  let triggeredThreshold: number | undefined;

  // Find the highest threshold triggered
  for (const t of thresholds.slice().sort((a, b) => b - a)) {
    if (percentageUsed >= t) {
      triggeredThreshold = t;
      break;
    }
  }

  return {
    budget,
    spentMinor,
    remainingMinor,
    percentageUsed,
    tier,
    isExceeded,
    triggeredThreshold,
  };
}

/**
 * Evaluates pre-shopping impact:
 * Connects purchase list estimated cost with category budget.
 */
export function evaluatePurchaseBudgetImpact(
  categoryBudget: Budget | undefined,
  listEstimatedMinor: number,
  transactions: Transaction[],
  categoryName: string = 'General'
): PurchaseBudgetImpact {
  if (!categoryBudget) {
    return {
      categoryId: undefined,
      categoryName,
      categoryLimitMinor: 0,
      currentSpentMinor: 0,
      availableBeforePurchaseMinor: 0,
      estimatedPurchaseMinor: listEstimatedMinor,
      projectedRemainingMinor: 0,
      willOverrun: false,
      projectedOverrunMinor: 0,
    };
  }

  const evaluation = evaluateBudget(categoryBudget, transactions);
  const availableBeforePurchaseMinor = categoryBudget.limitMinor - evaluation.spentMinor;
  const projectedRemainingMinor = availableBeforePurchaseMinor - listEstimatedMinor;
  const willOverrun = projectedRemainingMinor < 0;
  const projectedOverrunMinor = willOverrun ? Math.abs(projectedRemainingMinor) : 0;

  return {
    categoryId: categoryBudget.categoryId,
    categoryName,
    categoryLimitMinor: categoryBudget.limitMinor,
    currentSpentMinor: evaluation.spentMinor,
    availableBeforePurchaseMinor,
    estimatedPurchaseMinor: listEstimatedMinor,
    projectedRemainingMinor,
    willOverrun,
    projectedOverrunMinor,
  };
}
