import { create } from 'zustand';
import { Account, PaymentMethod, SupportedCountry } from '@/types';
import { accountRepository } from '@/db/repositories/accountRepository';
import { paymentMethodRepository } from '@/db/repositories/paymentMethodRepository';

interface AccountState {
  accounts: Account[];
  paymentMethods: PaymentMethod[];
  isLoading: boolean;
  error: string | null;

  fetchAccountsAndMethods: (region?: SupportedCountry | 'ALL') => Promise<void>;
  getAccountById: (id: string) => Account | undefined;
  getPaymentMethodById: (id: string) => PaymentMethod | undefined;
  setDefaultPaymentMethod: (id: string, region?: SupportedCountry | 'ALL') => Promise<void>;
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  paymentMethods: [],
  isLoading: false,
  error: null,

  fetchAccountsAndMethods: async (region?: SupportedCountry | 'ALL') => {
    set({ isLoading: true, error: null });
    try {
      const [accs, pms] = await Promise.all([
        accountRepository.getAll(),
        paymentMethodRepository.getAll(region),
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

  setDefaultPaymentMethod: async (id: string, region?: SupportedCountry | 'ALL') => {
    try {
      await paymentMethodRepository.setDefault(id, region);
      await get().fetchAccountsAndMethods(region);
    } catch (err: any) {
      set({ error: err?.message || 'Failed to set default payment method' });
    }
  },
}));
