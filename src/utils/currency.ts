/**
 * Currency and Minor Unit conversion utilities.
 * All monetary amounts are stored internally as integer minor units (e.g. paise for INR).
 * 1 INR = 100 paise.
 */

export interface CurrencyConfig {
  code: string;
  symbol: string;
  name: string;
  decimalPlaces: number;
}

export const CURRENCIES: Record<string, CurrencyConfig> = {
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', decimalPlaces: 2 },
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', decimalPlaces: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', decimalPlaces: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', decimalPlaces: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', decimalPlaces: 0 },
};

export const DEFAULT_CURRENCY_CODE = 'INR';

/**
 * Converts a major currency value (e.g. 10.50) to integer minor units (e.g. 1050 paise).
 * Avoids IEEE-754 floating point precision errors using Math.round.
 */
export function toMinorUnits(majorAmount: number | string, decimalPlaces = 2): number {
  const numeric = typeof majorAmount === 'string' ? parseFloat(majorAmount) : majorAmount;
  if (isNaN(numeric)) return 0;
  const factor = Math.pow(10, decimalPlaces);
  return Math.round(numeric * factor);
}

/**
 * Converts integer minor units (e.g. 1050 paise) to major currency units (e.g. 10.50).
 */
export function toMajorUnits(minorAmount: number, decimalPlaces = 2): number {
  if (isNaN(minorAmount)) return 0;
  const factor = Math.pow(10, decimalPlaces);
  return minorAmount / factor;
}

export interface FormatCurrencyOptions {
  showSign?: boolean;
  currencyCode?: string;
  hideSymbol?: boolean;
}

/**
 * Formats integer minor units into human-readable currency string.
 * Example for INR: 105050 -> "₹1,050.50"
 */
export function formatCurrency(
  minorUnits: number,
  options: FormatCurrencyOptions = {}
): string {
  const {
    showSign = false,
    currencyCode = DEFAULT_CURRENCY_CODE,
    hideSymbol = false,
  } = options;

  const config = CURRENCIES[currencyCode] || CURRENCIES[DEFAULT_CURRENCY_CODE];
  const isNegative = minorUnits < 0;
  const absoluteMinor = Math.abs(minorUnits);
  const majorValue = toMajorUnits(absoluteMinor, config.decimalPlaces);

  // Format with standard localization
  const formattedNumber = majorValue.toLocaleString('en-IN', {
    minimumFractionDigits: config.decimalPlaces,
    maximumFractionDigits: config.decimalPlaces,
  });

  const symbol = hideSymbol ? '' : config.symbol;
  let prefix = '';

  if (isNegative) {
    prefix = '-';
  } else if (showSign && minorUnits > 0) {
    prefix = '+';
  }

  return `${prefix}${symbol}${formattedNumber}`;
}

/**
 * Cleans user string input and parses it safely into integer minor units.
 */
export function parseCurrencyInput(input: string, decimalPlaces = 2): number {
  if (!input) return 0;
  // Remove currency symbols, commas, whitespace
  const sanitized = input.replace(/[^0-9.-]/g, '');
  const parsed = parseFloat(sanitized);
  if (isNaN(parsed)) return 0;
  return toMinorUnits(parsed, decimalPlaces);
}
