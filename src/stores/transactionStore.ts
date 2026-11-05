import { create } from 'zustand';
import { Transaction, PaymentAnalytics, DuplicateCandidate } from '@/types';
import {
  transactionRepository,
  TransactionFilter,
  TransactionSummary,
} from '@/db/repositories/transactionRepository';
import { detectDuplicateTransactions, calculatePaymentAnalytics } from '@/utils';

interface TransactionState {
  transactions: Transaction[];
  summary: TransactionSummary;
  filter: TransactionFilter;
  paymentAnalytics: PaymentAnalytics | null;
  duplicateCandidates: DuplicateCandidate[];
  isLoading: boolean;
  error: string | null;
  lastDeletedTransaction: Transaction | null;

  // Actions
  fetchTransactions: (overrideFilter?: TransactionFilter) => Promise<void>;
  fetchSummary: (startDate?: string, endDate?: string) => Promise<void>;
  fetchPaymentAnalytics: (startDate?: string, endDate?: string) => Promise<void>;
  checkDuplicates: (candidate: {
    id?: string;
    amountMinor: number;
    occurredAt: string;
    merchant?: string;
    referenceNumber?: string;
    categoryId?: string;
  }) => DuplicateCandidate[];
  refreshDuplicateScan: () => void;
  addTransaction: (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Transaction>;
  updateTransaction: (id: string, data: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  undoDelete: () => Promise<Transaction | null>;
  duplicateTransaction: (id: string) => Promise<Transaction | null>;
  setFilter: (newFilter: Partial<TransactionFilter>) => void;
  resetFilter: () => void;
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  summary: { totalIncomeMinor: 0, totalExpenseMinor: 0, netMinor: 0 },
  filter: {},
  paymentAnalytics: null,
  duplicateCandidates: [],
  isLoading: false,
  error: null,
  lastDeletedTransaction: null,

  fetchTransactions: async (overrideFilter?: TransactionFilter) => {
    set({ isLoading: true, error: null });
    try {
      const activeFilter = overrideFilter !== undefined ? overrideFilter : get().filter;
      const list = await transactionRepository.getTransactions(activeFilter);
      const summary = await transactionRepository.getSummary(activeFilter.startDate, activeFilter.endDate);
      set({ transactions: list, summary, isLoading: false });
      get().refreshDuplicateScan();
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch transactions', isLoading: false });
    }
  },

  fetchSummary: async (startDate?: string, endDate?: string) => {
    try {
      const summary = await transactionRepository.getSummary(startDate, endDate);
      set({ summary });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch summary' });
    }
  },

  fetchPaymentAnalytics: async (startDate?: string, endDate?: string) => {
    try {
      const analytics = await transactionRepository.getPaymentAnalytics(startDate, endDate);
      set({ paymentAnalytics: analytics });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch payment analytics' });
    }
  },

  checkDuplicates: (candidate) => {
    const list = get().transactions;
    return detectDuplicateTransactions(candidate, list);
  },

  refreshDuplicateScan: () => {
    const list = get().transactions;
    const allCandidates: DuplicateCandidate[] = [];
    const seenPairs = new Set<string>();

    for (const tx of list) {
      const duplicates = detectDuplicateTransactions(
        {
          id: tx.id,
          amountMinor: tx.amountMinor,
          occurredAt: tx.occurredAt,
          merchant: tx.merchant,
          referenceNumber: tx.referenceNumber,
          categoryId: tx.categoryId,
        },
        list
      );

      for (const dup of duplicates) {
        const key = [dup.candidateId, dup.matchedId].sort().join('_');
        if (!seenPairs.has(key)) {
          seenPairs.add(key);
          allCandidates.push(dup);
        }
      }
    }

    set({ duplicateCandidates: allCandidates });
  },

  addTransaction: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const id = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const created = await transactionRepository.create({
        ...data,
        id,
      });

      // Refresh transactions and summary
      await get().fetchTransactions();
      return created;
    } catch (err: any) {
      set({ error: err?.message || 'Failed to add transaction', isLoading: false });
      throw err;
    }
  },

  updateTransaction: async (id: string, data: Partial<Transaction>) => {
    set({ isLoading: true, error: null });
    try {
      await transactionRepository.update(id, data);
      await get().fetchTransactions();
    } catch (err: any) {
      set({ error: err?.message || 'Failed to update transaction', isLoading: false });
      throw err;
    }
  },

  deleteTransaction: async (id: string) => {
    try {
      const target = get().transactions.find((tx) => tx.id === id);
      if (target) {
        set({ lastDeletedTransaction: target });
      }
      await transactionRepository.delete(id);
      await get().fetchTransactions();
    } catch (err: any) {
      set({ error: err?.message || 'Failed to delete transaction' });
      throw err;
    }
  },

  undoDelete: async () => {
    const deleted = get().lastDeletedTransaction;
    if (!deleted) return null;

    try {
      const restored = await transactionRepository.create({
        ...deleted,
      });
      set({ lastDeletedTransaction: null });
      await get().fetchTransactions();
      return restored;
    } catch (err: any) {
      set({ error: err?.message || 'Failed to restore transaction' });
      return null;
    }
  },

  duplicateTransaction: async (id: string) => {
    try {
      const original = await transactionRepository.getById(id);
      if (!original) return null;

      const newId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const duplicated = await transactionRepository.create({
        ...original,
        id: newId,
        occurredAt: new Date().toISOString(),
        note: original.note ? `${original.note} (Copy)` : undefined,
      });

      await get().fetchTransactions();
      return duplicated;
    } catch (err: any) {
      set({ error: err?.message || 'Failed to duplicate transaction' });
      return null;
    }
  },

  setFilter: (newFilter) => {
    const updated = { ...get().filter, ...newFilter };
    set({ filter: updated });
    get().fetchTransactions(updated);
  },

  resetFilter: () => {
    set({ filter: {} });
    get().fetchTransactions({});
  },
}));
