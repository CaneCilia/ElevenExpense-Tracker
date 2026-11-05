import { create } from 'zustand';
import {
  Budget,
  BudgetPeriod,
  BudgetEvaluation,
  PurchaseBudgetImpact,
  BudgetNotification,
  Transaction,
} from '@/types';
import { budgetRepository } from '@/db/repositories/budgetRepository';
import {
  getBudgetPeriodBounds,
  evaluateBudget,
  evaluatePurchaseBudgetImpact,
} from '@/utils';

interface BudgetState {
  budgets: Budget[];
  notifications: BudgetNotification[];
  isLoading: boolean;
  error: string | null;

  fetchBudgets: () => Promise<void>;
  fetchNotifications: () => Promise<void>;
  setOverallMonthlyBudget: (limitMinor: number, startDate: string, endDate: string) => Promise<void>;
  setCategoryBudget: (categoryId: string, limitMinor: number, startDate: string, endDate: string) => Promise<void>;
  setBudgetForPeriod: (
    period: BudgetPeriod,
    limitMinor: number,
    categoryId?: string,
    name?: string,
    customStart?: string,
    customEnd?: string,
    alertThresholds?: number[]
  ) => Promise<void>;
  upsertBudget: (budget: Budget) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
  acknowledgeNotification: (id: string) => Promise<void>;

  // Synchronous evaluators
  getBudgetsForPeriod: (period: BudgetPeriod) => Budget[];
  getCategoryBudget: (categoryId: string, period?: BudgetPeriod) => Budget | undefined;
  evaluateAllBudgets: (transactions: Transaction[], period?: BudgetPeriod) => BudgetEvaluation[];
  evaluatePurchaseImpact: (
    categoryId: string | undefined,
    listEstimatedMinor: number,
    transactions: Transaction[],
    categoryName?: string
  ) => PurchaseBudgetImpact;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
  notifications: [],
  isLoading: false,
  error: null,

  fetchBudgets: async () => {
    set({ isLoading: true, error: null });
    try {
      const list = await budgetRepository.getAll();
      set({ budgets: list, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to load budgets', isLoading: false });
    }
  },

  fetchNotifications: async () => {
    try {
      const alerts = await budgetRepository.getAlerts();
      set({ notifications: alerts });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to load budget notifications' });
    }
  },

  setOverallMonthlyBudget: async (limitMinor: number, startDate: string, endDate: string) => {
    const id = 'budget_monthly_overall';
    const budget: Budget = {
      id,
      name: 'Overall Monthly Budget',
      period: 'monthly',
      limitMinor,
      startDate,
      endDate,
      alertThresholds: [50, 75, 90, 100],
      isActive: true,
    };
    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  setCategoryBudget: async (categoryId: string, limitMinor: number, startDate: string, endDate: string) => {
    const id = `budget_cat_${categoryId}_monthly`;
    const budget: Budget = {
      id,
      categoryId,
      period: 'monthly',
      limitMinor,
      startDate,
      endDate,
      alertThresholds: [50, 75, 90, 100],
      isActive: true,
    };
    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  setBudgetForPeriod: async (
    period: BudgetPeriod,
    limitMinor: number,
    categoryId?: string,
    name?: string,
    customStart?: string,
    customEnd?: string,
    alertThresholds?: number[]
  ) => {
    const bounds = getBudgetPeriodBounds(period, customStart, customEnd);
    const id = categoryId
      ? `budget_cat_${categoryId}_${period}`
      : `budget_${period}_overall`;

    const budget: Budget = {
      id,
      name: name || (categoryId ? `Category Budget (${period})` : `Overall ${period} Budget`),
      categoryId,
      period,
      limitMinor,
      startDate: bounds.start,
      endDate: bounds.end,
      alertThresholds: alertThresholds || [50, 75, 90, 100],
      isActive: true,
    };

    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  upsertBudget: async (budget: Budget) => {
    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  deleteBudget: async (id: string) => {
    await budgetRepository.delete(id);
    await get().fetchBudgets();
  },

  acknowledgeNotification: async (id: string) => {
    await budgetRepository.acknowledgeAlert(id);
    await get().fetchNotifications();
  },

  getBudgetsForPeriod: (period: BudgetPeriod) => {
    return get().budgets.filter((b) => b.period === period);
  },

  getCategoryBudget: (categoryId: string, period: BudgetPeriod = 'monthly') => {
    return get().budgets.find(
      (b) => b.categoryId === categoryId && b.period === period
    );
  },

  evaluateAllBudgets: (transactions: Transaction[], period?: BudgetPeriod) => {
    const activeBudgets = period
      ? get().budgets.filter((b) => b.period === period)
      : get().budgets;

    return activeBudgets.map((b) => evaluateBudget(b, transactions));
  },

  evaluatePurchaseImpact: (
    categoryId: string | undefined,
    listEstimatedMinor: number,
    transactions: Transaction[],
    categoryName?: string
  ) => {
    const budget = categoryId ? get().getCategoryBudget(categoryId, 'monthly') : undefined;
    return evaluatePurchaseBudgetImpact(budget, listEstimatedMinor, transactions, categoryName);
  },
}));
