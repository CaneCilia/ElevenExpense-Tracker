import { create } from 'zustand';
import { Budget } from '@/types';
import { budgetRepository } from '@/db/repositories/budgetRepository';

interface BudgetState {
  budgets: Budget[];
  isLoading: boolean;
  error: string | null;

  fetchBudgets: () => Promise<void>;
  setOverallMonthlyBudget: (limitMinor: number, startDate: string, endDate: string) => Promise<void>;
  setCategoryBudget: (categoryId: string, limitMinor: number, startDate: string, endDate: string) => Promise<void>;
  deleteBudget: (id: string) => Promise<void>;
}

export const useBudgetStore = create<BudgetState>((set, get) => ({
  budgets: [],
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

  setOverallMonthlyBudget: async (limitMinor: number, startDate: string, endDate: string) => {
    const id = 'budget_monthly_overall';
    const budget: Budget = {
      id,
      period: 'monthly',
      limitMinor,
      startDate,
      endDate,
    };
    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  setCategoryBudget: async (categoryId: string, limitMinor: number, startDate: string, endDate: string) => {
    const id = `budget_cat_${categoryId}`;
    const budget: Budget = {
      id,
      categoryId,
      period: 'monthly',
      limitMinor,
      startDate,
      endDate,
    };
    await budgetRepository.upsert(budget);
    await get().fetchBudgets();
  },

  deleteBudget: async (id: string) => {
    await budgetRepository.delete(id);
    await get().fetchBudgets();
  },
}));
