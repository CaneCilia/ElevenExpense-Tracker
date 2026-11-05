import { create } from 'zustand';
import {
  RecurringExpense,
  CreateRecurringInput,
  UpdateRecurringInput,
  RecurringStatus,
  RecurringSummary,
  RecurringReminder,
  DetectedRecurringPattern,
  Transaction,
} from '@/types';
import { recurringRepository } from '@/db/repositories/recurringRepository';
import { transactionRepository } from '@/db/repositories/transactionRepository';
import {
  calculateNextDueDate,
  calculateRecurringSummary,
  evaluateRecurringReminder,
  projectPaymentCalendar,
  detectRecurringTransactions,
} from '@/utils';

interface RecurringState {
  items: RecurringExpense[];
  activeTab: 'active' | 'paused' | 'cancelled' | 'all';
  detectedPatterns: DetectedRecurringPattern[];
  isLoading: boolean;
  error: string | null;

  fetchRecurring: () => Promise<void>;
  createRecurring: (input: CreateRecurringInput) => Promise<RecurringExpense>;
  updateRecurring: (id: string, input: UpdateRecurringInput) => Promise<RecurringExpense | null>;
  deleteRecurring: (id: string) => Promise<void>;
  setStatus: (id: string, status: RecurringStatus) => Promise<void>;
  recordPayment: (
    recurringId: string,
    options?: {
      accountId?: string;
      paymentMethodId?: string;
      note?: string;
      paidDate?: string;
      actualAmountMinor?: number;
    }
  ) => Promise<string>;
  scanForRecurringPatterns: (transactions: Transaction[]) => void;
  dismissDetectedPattern: (merchant: string) => void;
  setActiveTab: (tab: 'active' | 'paused' | 'cancelled' | 'all') => void;

  // Selectors / Evaluators
  getSummary: (referenceDate?: string) => RecurringSummary;
  getReminders: (referenceDate?: string) => RecurringReminder[];
  getProjectedCalendar: (daysAhead?: number, referenceDate?: string) => Array<{ date: string; items: RecurringExpense[]; totalMinor: number }>;
}

export const useRecurringStore = create<RecurringState>((set, get) => ({
  items: [],
  activeTab: 'active',
  detectedPatterns: [],
  isLoading: false,
  error: null,

  fetchRecurring: async () => {
    set({ isLoading: true, error: null });
    try {
      const items = await recurringRepository.getAll();
      set({ items, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || 'Failed to fetch recurring items', isLoading: false });
    }
  },

  createRecurring: async (input: CreateRecurringInput) => {
    set({ isLoading: true, error: null });
    try {
      const created = await recurringRepository.create(input);
      const items = await recurringRepository.getAll();
      set({ items, isLoading: false });
      return created;
    } catch (err: any) {
      set({ error: err.message || 'Failed to create recurring item', isLoading: false });
      throw err;
    }
  },

  updateRecurring: async (id: string, input: UpdateRecurringInput) => {
    set({ isLoading: true, error: null });
    try {
      const updated = await recurringRepository.update(id, input);
      const items = await recurringRepository.getAll();
      set({ items, isLoading: false });
      return updated;
    } catch (err: any) {
      set({ error: err.message || 'Failed to update recurring item', isLoading: false });
      throw err;
    }
  },

  deleteRecurring: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      await recurringRepository.delete(id);
      const items = await recurringRepository.getAll();
      set({ items, isLoading: false });
    } catch (err: any) {
      set({ error: err.message || 'Failed to delete recurring item', isLoading: false });
      throw err;
    }
  },

  setStatus: async (id: string, status: RecurringStatus) => {
    try {
      await recurringRepository.setStatus(id, status);
      const items = await recurringRepository.getAll();
      set({ items });
    } catch (err: any) {
      set({ error: err.message || 'Failed to update status' });
      throw err;
    }
  },

  recordPayment: async (recurringId: string, options) => {
    const item = get().items.find((i) => i.id === recurringId);
    if (!item) throw new Error('Recurring expense not found');

    const paidDate = options?.paidDate || new Date().toISOString().split('T')[0];
    const amountMinor = options?.actualAmountMinor ?? item.amountMinor;
    const accountId = options?.accountId || item.accountId;
    const paymentMethodId = options?.paymentMethodId || item.paymentMethodId;

    if (!accountId) {
      throw new Error('Please select an account to record payment');
    }
    if (!paymentMethodId) {
      throw new Error('Please select a payment method to record payment');
    }

    // 1. Create real transaction in transactions table
    const txId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const transaction = await transactionRepository.create({
      id: txId,
      type: 'expense',
      amountMinor,
      currencyCode: item.currencyCode,
      categoryId: item.categoryId || 'cat_other_exp',
      accountId,
      paymentMethodId,
      occurredAt: `${paidDate}T12:00:00Z`,
      merchant: item.name,
      isOnline: item.isSubscription ? true : false,
      note: options?.note || (item.isSubscription ? `Subscription: ${item.name}` : `Recurring: ${item.name}`),
    });

    // 2. Compute subsequent next due date
    const nextDueDate = calculateNextDueDate(
      item.nextDueDate,
      item.frequency,
      item.intervalCount,
      item.intervalUnit
    );

    // 3. Log the payment and advance nextDueDate
    await recurringRepository.recordPayment(recurringId, {
      transactionId: transaction.id,
      dueDate: item.nextDueDate,
      amountMinor,
      currencyCode: item.currencyCode,
      nextDueDate,
    });

    // 4. Refresh store
    const items = await recurringRepository.getAll();
    set({ items });

    return transaction.id;
  },

  scanForRecurringPatterns: (transactions: Transaction[]) => {
    const existingNames = new Set(get().items.map((i) => i.name.toLowerCase().trim()));
    const patterns = detectRecurringTransactions(transactions);
    // Filter out already tracked items
    const untracked = patterns.filter((p) => !existingNames.has(p.merchant.toLowerCase().trim()));
    set({ detectedPatterns: untracked });
  },

  dismissDetectedPattern: (merchant: string) => {
    set((state) => ({
      detectedPatterns: state.detectedPatterns.filter(
        (p) => p.merchant.toLowerCase() !== merchant.toLowerCase()
      ),
    }));
  },

  setActiveTab: (tab) => set({ activeTab: tab }),

  getSummary: (referenceDate) => {
    return calculateRecurringSummary(get().items, referenceDate);
  },

  getReminders: (referenceDate) => {
    const activeItems = get().items.filter((i) => i.status === 'active');
    return activeItems
      .map((it) => evaluateRecurringReminder(it, referenceDate))
      .sort((a, b) => a.daysDifference - b.daysDifference);
  },

  getProjectedCalendar: (daysAhead = 60, referenceDate) => {
    return projectPaymentCalendar(get().items, daysAhead, referenceDate);
  },
}));
