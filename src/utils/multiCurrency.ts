import type {
  SupportedCountry,
  SupportedCurrency,
  DateFormatPattern,
  NumberFormatStyle,
} from '../types';

export const CURRENCY_SYMBOLS: Record<SupportedCurrency, { symbol: string; decimalDigits: number }> = {
  INR: { symbol: '₹', decimalDigits: 2 },
  EUR: { symbol: '€', decimalDigits: 2 },
  GBP: { symbol: '£', decimalDigits: 2 },
  USD: { symbol: '$', decimalDigits: 2 },
};

/**
 * Robust formatter for the Indian Numbering System (Lakhs and Crores).
 * Example: 1234567.89 -> "12,34,567.89"
 */
export function formatIndianNumber(value: number, decimalDigits = 2): string {
  const isNegative = value < 0;
  const absValue = Math.abs(value);
  const fixed = absValue.toFixed(decimalDigits);
  const [intPart, decPart] = fixed.split('.');

  if (intPart.length <= 3) {
    const formatted = decPart !== undefined ? `${intPart}.${decPart}` : intPart;
    return isNegative ? `-${formatted}` : formatted;
  }

  // Last 3 digits
  const lastThree = intPart.slice(-3);
  const remaining = intPart.slice(0, -3);

  // Group remainder in 2s from right to left
  const withCommas = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  const formattedInt = `${withCommas},${lastThree}`;
  const formatted = decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;

  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Formatter for Standard 3-digit grouping (Millions / Billions).
 * Example: 1234567.89 -> "1,234,567.89"
 */
export function formatStandardNumber(value: number, decimalDigits = 2): string {
  const isNegative = value < 0;
  const absValue = Math.abs(value);
  const fixed = absValue.toFixed(decimalDigits);
  const [intPart, decPart] = fixed.split('.');

  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const formatted = decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;

  return isNegative ? `-${formatted}` : formatted;
}

export interface RegionalCurrencyOptions {
  showSign?: boolean;
  hideSymbol?: boolean;
  numberFormat?: NumberFormatStyle;
}

/**
 * Formats an amount in integer minor units according to regional conventions.
 */
export function formatRegionalCurrency(
  minorUnits: number,
  currency: SupportedCurrency = 'INR',
  options: RegionalCurrencyOptions = {}
): string {
  const {
    showSign = false,
    hideSymbol = false,
    numberFormat = currency === 'INR' ? 'indian' : 'standard',
  } = options;

  const meta = CURRENCY_SYMBOLS[currency] || CURRENCY_SYMBOLS.INR;
  const decimalDigits = meta.decimalDigits;
  const factor = Math.pow(10, decimalDigits);
  const majorValue = Math.abs(minorUnits) / factor;

  const formattedNumber =
    numberFormat === 'indian'
      ? formatIndianNumber(majorValue, decimalDigits)
      : formatStandardNumber(majorValue, decimalDigits);

  const symbol = hideSymbol ? '' : meta.symbol;
  let prefix = '';

  if (minorUnits < 0) {
    prefix = '-';
  } else if (showSign && minorUnits > 0) {
    prefix = '+';
  }

  return `${prefix}${symbol}${formattedNumber}`;
}

/**
 * Multiplies an amount in minor units by an exchange rate and rounds to nearest integer.
 */
export function convertCurrency(amountMinor: number, rate: number): number {
  if (isNaN(amountMinor) || isNaN(rate)) return 0;
  return Math.round(amountMinor * rate);
}

/**
 * Formats a Date object or ISO string into a specified regional date pattern.
 * Supports DD/MM/YYYY, MM/DD/YYYY, and YYYY-MM-DD.
 */
export function formatRegionalDate(
  dateInput: string | Date,
  pattern: DateFormatPattern = 'DD/MM/YYYY'
): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());

  switch (pattern) {
    case 'DD/MM/YYYY':
      return `${day}/${month}/${year}`;
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`;
    default:
      return `${day}/${month}/${year}`;
  }
}

/**
 * Returns formatted string representing a foreign transaction conversion trail.
 * Example: "€50.00 (₹4,525.00 @ 90.50)"
 */
export function formatConversionTrail(
  baseAmountMinor: number,
  baseCurrency: SupportedCurrency,
  originalAmountMinor?: number,
  originalCurrency?: string,
  exchangeRate?: number,
  numberFormat?: NumberFormatStyle
): {
  isForeign: boolean;
  baseFormatted: string;
  originalFormatted: string;
  rateFormatted: string;
  compactSummary: string;
} {
  const baseFormatted = formatRegionalCurrency(baseAmountMinor, baseCurrency, { numberFormat });

  const isForeign =
    Boolean(originalCurrency) &&
    originalCurrency !== baseCurrency &&
    originalAmountMinor !== undefined &&
    originalAmountMinor !== null;

  if (!isForeign || !originalCurrency || originalAmountMinor === undefined) {
    return {
      isForeign: false,
      baseFormatted,
      originalFormatted: baseFormatted,
      rateFormatted: '',
      compactSummary: baseFormatted,
    };
  }

  const origCurr = (originalCurrency in CURRENCY_SYMBOLS
    ? originalCurrency
    : 'USD') as SupportedCurrency;

  const originalFormatted = formatRegionalCurrency(originalAmountMinor, origCurr, {
    numberFormat: origCurr === 'INR' ? 'indian' : 'standard',
  });

  const rateFormatted = exchangeRate ? exchangeRate.toFixed(4).replace(/\.?0+$/, '') : '';
  const compactSummary = `${originalFormatted} ≈ ${baseFormatted}${rateFormatted ? ` (@ ${rateFormatted})` : ''}`;

  return {
    isForeign: true,
    baseFormatted,
    originalFormatted,
    rateFormatted,
    compactSummary,
  };
}
