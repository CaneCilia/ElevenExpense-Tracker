export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'custom';

export type BudgetTierLevel = 'safe' | 'caution' | 'warning' | 'exceeded';

export interface Budget {
  id: string;
  name?: string;
  categoryId?: string; // undefined/null = overall budget
  period: BudgetPeriod;
  limitMinor: number;
  startDate: string;
  endDate: string;
  alertThresholds?: number[]; // e.g. [50, 75, 90, 100]
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BudgetEvaluation {
  budget: Budget;
  spentMinor: number;
  remainingMinor: number;
  percentageUsed: number;
  tier: BudgetTierLevel;
  isExceeded: boolean;
  triggeredThreshold?: number; // 50, 75, 90, or 100
}

export interface PurchaseBudgetImpact {
  categoryId?: string;
  categoryName: string;
  categoryLimitMinor: number;
  currentSpentMinor: number;
  availableBeforePurchaseMinor: number;
  estimatedPurchaseMinor: number;
  projectedRemainingMinor: number;
  willOverrun: boolean;
  projectedOverrunMinor: number;
}

export interface BudgetNotification {
  id: string;
  budgetId: string;
  threshold: number;
  triggeredAt: string;
  isAcknowledged: boolean;
}
