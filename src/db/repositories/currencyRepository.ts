import { getDatabase } from '../connection';
import {
  SupportedCountry,
  SupportedCurrency,
  DateFormatPattern,
  NumberFormatStyle,
  RegionalPreferences,
  ExchangeRate,
  COUNTRIES,
} from '@/types';

export const currencyRepository = {
  /**
   * Retrieves all cached exchange rates.
   */
  async getAllRates(): Promise<ExchangeRate[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      'SELECT base_currency AS baseCurrency, target_currency AS targetCurrency, rate, updated_at AS updatedAt FROM exchange_rates'
    );
    return rows.map((r) => ({
      ...r,
      rate: Number(r.rate),
    }));
  },

  /**
   * Retrieves conversion rate between two currencies.
   * If direct rate is not found, tries inverse rate; otherwise defaults to 1.0.
   */
  async getRate(base: SupportedCurrency, target: SupportedCurrency): Promise<number> {
    if (base === target) return 1.0;

    const db = await getDatabase();
    const row = await db.getFirstAsync<{ rate: number }>(
      'SELECT rate FROM exchange_rates WHERE base_currency = ? AND target_currency = ?',
      [base, target]
    );

    if (row && row.rate > 0) {
      return Number(row.rate);
    }

    // Try reciprocal rate (e.g. if we have EUR -> INR, reciprocal gives INR -> EUR)
    const inverseRow = await db.getFirstAsync<{ rate: number }>(
      'SELECT rate FROM exchange_rates WHERE base_currency = ? AND target_currency = ?',
      [target, base]
    );

    if (inverseRow && inverseRow.rate > 0) {
      return 1.0 / Number(inverseRow.rate);
    }

    return 1.0;
  },

  /**
   * Upserts an exchange rate between base and target currencies.
   */
  async upsertRate(base: SupportedCurrency, target: SupportedCurrency, rate: number): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      'INSERT OR REPLACE INTO exchange_rates (base_currency, target_currency, rate, updated_at) VALUES (?, ?, ?, ?)',
      [base, target, rate, now]
    );
  },

  /**
   * Retrieves user regional preferences with default fallback to India.
   */
  async getPreferences(): Promise<RegionalPreferences> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<{ key: string; value: string }>(
      'SELECT key, value FROM user_preferences'
    );

    const map = new Map(rows.map((r) => [r.key, r.value]));

    const country = (map.get('country') as SupportedCountry) || 'IN';
    const baseCurrency = (map.get('base_currency') as SupportedCurrency) || COUNTRIES[country]?.defaultCurrency || 'INR';
    const dateFormat = (map.get('date_format') as DateFormatPattern) || COUNTRIES[country]?.defaultDateFormat || 'DD/MM/YYYY';
    const numberFormat = (map.get('number_format') as NumberFormatStyle) || COUNTRIES[country]?.defaultNumberFormat || 'indian';

    return {
      country,
      baseCurrency,
      dateFormat,
      numberFormat,
    };
  },

  /**
   * Updates user regional preferences in database.
   */
  async savePreferences(prefs: Partial<RegionalPreferences>): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    for (const [key, value] of Object.entries(prefs)) {
      if (value !== undefined) {
        // Map camelCase to snake_case db keys
        const dbKey = key === 'baseCurrency' ? 'base_currency' : key === 'dateFormat' ? 'date_format' : key === 'numberFormat' ? 'number_format' : key;
        await db.runAsync(
          'INSERT OR REPLACE INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)',
          [dbKey, value, now]
        );
      }
    }
  },

  /**
   * Converts an amount from one currency to another using the saved rate or custom override.
   */
  async convertAmount(
    amountMinor: number,
    fromCurrency: SupportedCurrency,
    toCurrency: SupportedCurrency,
    customRate?: number
  ): Promise<{ convertedAmountMinor: number; rateUsed: number }> {
    if (fromCurrency === toCurrency) {
      return { convertedAmountMinor: amountMinor, rateUsed: 1.0 };
    }

    const rate = customRate !== undefined && customRate > 0 ? customRate : await this.getRate(fromCurrency, toCurrency);
    const convertedAmountMinor = Math.round(amountMinor * rate);

    return { convertedAmountMinor, rateUsed: rate };
  },

  /**
   * Checks whether the user has completed onboarding.
   */
  async isOnboardingCompleted(): Promise<boolean> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM user_preferences WHERE key = 'onboarding_completed'"
    );
    if (row) {
      return row.value === 'true';
    }
    // For existing users with recorded transactions, consider them already onboarded
    const txRow = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM transactions'
    );
    if (txRow && txRow.count > 0) {
      return true;
    }
    return false;
  },

  /**
   * Sets whether onboarding has been completed.
   */
  async setOnboardingCompleted(completed: boolean): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      'INSERT OR REPLACE INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)',
      ['onboarding_completed', completed ? 'true' : 'false', now]
    );
  },

  /**
   * Retrieves user's saved color theme mode (light, dark, system).
   */
  async getThemeMode(): Promise<'light' | 'dark' | 'system'> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM user_preferences WHERE key = 'theme_mode'"
    );
    if (row && (row.value === 'light' || row.value === 'dark' || row.value === 'system')) {
      return row.value as 'light' | 'dark' | 'system';
    }
    return 'system';
  },

  /**
   * Saves user's theme mode preference.
   */
  async saveThemeMode(mode: 'light' | 'dark' | 'system'): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      'INSERT OR REPLACE INTO user_preferences (key, value, updated_at) VALUES (?, ?, ?)',
      ['theme_mode', mode, now]
    );
  },
};
