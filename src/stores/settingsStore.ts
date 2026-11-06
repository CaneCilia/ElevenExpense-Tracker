import { create } from 'zustand';
import {
  SupportedCountry,
  SupportedCurrency,
  RegionalPreferences,
  ExchangeRate,
  COUNTRIES,
} from '@/types';
import { currencyRepository } from '@/db/repositories/currencyRepository';

interface SettingsState {
  preferences: RegionalPreferences;
  rates: ExchangeRate[];
  hasOnboarded: boolean;
  themeMode: 'light' | 'dark' | 'system';
  isLoading: boolean;
  error: string | null;

  loadSettings: () => Promise<void>;
  updateCountry: (country: SupportedCountry) => Promise<void>;
  updatePreferences: (updates: Partial<RegionalPreferences>) => Promise<void>;
  updateExchangeRate: (base: SupportedCurrency, target: SupportedCurrency, rate: number) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  setThemeMode: (mode: 'light' | 'dark' | 'system') => Promise<void>;
  getRate: (base: SupportedCurrency, target: SupportedCurrency) => number;
  convertAmount: (
    amountMinor: number,
    from: SupportedCurrency,
    to: SupportedCurrency,
    customRate?: number
  ) => { convertedAmountMinor: number; rateUsed: number };
}

const DEFAULT_PREFERENCES: RegionalPreferences = {
  country: 'IN',
  baseCurrency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  numberFormat: 'indian',
};

export const useSettingsStore = create<SettingsState>((set, get) => ({
  preferences: DEFAULT_PREFERENCES,
  rates: [],
  hasOnboarded: true,
  themeMode: 'system',
  isLoading: false,
  error: null,

  loadSettings: async () => {
    set({ isLoading: true, error: null });
    try {
      const [preferences, rates, hasOnboarded, themeMode] = await Promise.all([
        currencyRepository.getPreferences(),
        currencyRepository.getAllRates(),
        currencyRepository.isOnboardingCompleted(),
        currencyRepository.getThemeMode(),
      ]);
      set({ preferences, rates, hasOnboarded, themeMode, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to load settings', isLoading: false });
    }
  },

  setThemeMode: async (mode: 'light' | 'dark' | 'system') => {
    try {
      await currencyRepository.saveThemeMode(mode);
      set({ themeMode: mode });
    } catch (err: any) {
      console.error('Failed to save theme mode:', err);
    }
  },

  completeOnboarding: async () => {
    try {
      await currencyRepository.setOnboardingCompleted(true);
      set({ hasOnboarded: true });
    } catch (err: any) {
      console.error('Failed to set onboarding status:', err);
    }
  },

  resetOnboarding: async () => {
    try {
      await currencyRepository.setOnboardingCompleted(false);
      set({ hasOnboarded: false });
    } catch (err: any) {
      console.error('Failed to reset onboarding status:', err);
    }
  },

  updateCountry: async (country: SupportedCountry) => {
    const config = COUNTRIES[country];
    if (!config) return;

    const newPreferences: RegionalPreferences = {
      country,
      baseCurrency: config.defaultCurrency,
      dateFormat: config.defaultDateFormat,
      numberFormat: config.defaultNumberFormat,
    };

    set({ isLoading: true, error: null });
    try {
      await currencyRepository.savePreferences(newPreferences);
      set({ preferences: newPreferences, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to update country', isLoading: false });
    }
  },

  updatePreferences: async (updates: Partial<RegionalPreferences>) => {
    set({ isLoading: true, error: null });
    try {
      await currencyRepository.savePreferences(updates);
      set((state) => ({
        preferences: { ...state.preferences, ...updates },
        isLoading: false,
      }));
    } catch (err: any) {
      set({ error: err?.message || 'Failed to update preferences', isLoading: false });
    }
  },

  updateExchangeRate: async (base: SupportedCurrency, target: SupportedCurrency, rate: number) => {
    if (rate <= 0) return;
    set({ isLoading: true, error: null });
    try {
      await currencyRepository.upsertRate(base, target, rate);
      const rates = await currencyRepository.getAllRates();
      set({ rates, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to update exchange rate', isLoading: false });
    }
  },

  getRate: (base: SupportedCurrency, target: SupportedCurrency) => {
    if (base === target) return 1.0;
    const rates = get().rates;

    // Direct rate
    const direct = rates.find((r) => r.baseCurrency === base && r.targetCurrency === target);
    if (direct && direct.rate > 0) {
      return direct.rate;
    }

    // Inverse rate
    const inverse = rates.find((r) => r.baseCurrency === target && r.targetCurrency === base);
    if (inverse && inverse.rate > 0) {
      return 1.0 / inverse.rate;
    }

    return 1.0;
  },

  convertAmount: (
    amountMinor: number,
    from: SupportedCurrency,
    to: SupportedCurrency,
    customRate?: number
  ) => {
    if (from === to) {
      return { convertedAmountMinor: amountMinor, rateUsed: 1.0 };
    }

    const rate = customRate !== undefined && customRate > 0 ? customRate : get().getRate(from, to);
    const convertedAmountMinor = Math.round(amountMinor * rate);

    return { convertedAmountMinor, rateUsed: rate };
  },
}));
