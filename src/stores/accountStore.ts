import { create } from 'zustand';
import { Account } from '@/types';
import { accountRepository, PaymentMethodItem } from '@/db/repositories/accountRepository';

interface AccountState {
  accounts: Account[];
  paymentMethods: PaymentMethodItem[];
  isLoading: boolean;
  error: string | null;

  fetchAccountsAndMethods: () => Promise<void>;
  getAccountById: (id: string) => Account | undefined;
  getPaymentMethodById: (id: string) => PaymentMethodItem | undefined;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  paymentMethods: [],
  isLoading: false,
  error: null,

  fetchAccountsAndMethods: async () => {
    set({ isLoading: true, error: null });
    try {
      const [accs, pms] = await Promise.all([
        accountRepository.getAll(),
        accountRepository.getPaymentMethods(),
      ]);
      set({ accounts: accs, paymentMethods: pms, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to load accounts/methods', isLoading: false });
    }
  },

  getAccountById: (id: string) => {
    return get().accounts.find((a) => a.id === id);
  },

  getPaymentMethodById: (id: string) => {
    return get().paymentMethods.find((p) => p.id === id);
  },
}));
