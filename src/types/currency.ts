export type SupportedCountry = 'IN' | 'IE' | 'GB' | 'US' | 'EU';

export type SupportedCurrency = 'INR' | 'EUR' | 'GBP' | 'USD';

export type DateFormatPattern = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';

export type NumberFormatStyle = 'indian' | 'standard';

export interface CountryConfig {
  code: SupportedCountry;
  name: string;
  flag: string;
  defaultCurrency: SupportedCurrency;
  defaultDateFormat: DateFormatPattern;
  defaultNumberFormat: NumberFormatStyle;
  popularPaymentMethods: string[];
}

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  flag: string;
  decimalDigits: number;
}

export interface ExchangeRate {
  baseCurrency: SupportedCurrency;
  targetCurrency: SupportedCurrency;
  rate: number; // Conversion multiplier: 1 baseCurrency = rate targetCurrency
  updatedAt: string;
}

export interface RegionalPreferences {
  country: SupportedCountry;
  baseCurrency: SupportedCurrency;
  dateFormat: DateFormatPattern;
  numberFormat: NumberFormatStyle;
}

export const COUNTRIES: Record<SupportedCountry, CountryConfig> = {
  IN: {
    code: 'IN',
    name: 'India',
    flag: '🇮🇳',
    defaultCurrency: 'INR',
    defaultDateFormat: 'DD/MM/YYYY',
    defaultNumberFormat: 'indian',
    popularPaymentMethods: ['UPI', 'Net Banking', 'Debit Card', 'Credit Card', 'Cash'],
  },
  IE: {
    code: 'IE',
    name: 'Ireland',
    flag: '🇮🇪',
    defaultCurrency: 'EUR',
    defaultDateFormat: 'DD/MM/YYYY',
    defaultNumberFormat: 'standard',
    popularPaymentMethods: ['Debit Card', 'Credit Card', 'SEPA Transfer', 'Apple Pay', 'Google Pay', 'Cash'],
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    flag: '🇬🇧',
    defaultCurrency: 'GBP',
    defaultDateFormat: 'DD/MM/YYYY',
    defaultNumberFormat: 'standard',
    popularPaymentMethods: ['Debit Card', 'Credit Card', 'Faster Payments', 'Apple Pay', 'Cash'],
  },
  US: {
    code: 'US',
    name: 'United States',
    flag: '🇺🇸',
    defaultCurrency: 'USD',
    defaultDateFormat: 'MM/DD/YYYY',
    defaultNumberFormat: 'standard',
    popularPaymentMethods: ['Credit Card', 'Debit Card', 'ACH Transfer', 'Apple Pay', 'Cash'],
  },
  EU: {
    code: 'EU',
    name: 'European Union',
    flag: '🇪🇺',
    defaultCurrency: 'EUR',
    defaultDateFormat: 'DD/MM/YYYY',
    defaultNumberFormat: 'standard',
    popularPaymentMethods: ['Cards', 'SEPA Direct Debit', 'Apple Pay', 'Google Pay', 'Cash'],
  },
};

export const CURRENCIES: Record<SupportedCurrency, CurrencyMeta> = {
  INR: {
    code: 'INR',
    symbol: '₹',
    name: 'Indian Rupee',
    flag: '🇮🇳',
    decimalDigits: 2,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    flag: '🇪🇺',
    decimalDigits: 2,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    flag: '🇬🇧',
    decimalDigits: 2,
  },
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    flag: '🇺🇸',
    decimalDigits: 2,
  },
};
