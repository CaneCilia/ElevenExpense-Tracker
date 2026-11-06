import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  formatIndianNumber,
  formatStandardNumber,
  formatRegionalCurrency,
  convertCurrency,
  formatRegionalDate,
  formatConversionTrail,
} from '../src/utils/multiCurrency.ts';

describe('Multi-Currency & Regional Formatting Logic', () => {
  test('formats numbers using Indian grouping (lakhs & crores)', () => {
    assert.strictEqual(formatIndianNumber(50, 2), '50.00');
    assert.strictEqual(formatIndianNumber(950.5, 2), '950.50');
    assert.strictEqual(formatIndianNumber(12500, 2), '12,500.00');
    assert.strictEqual(formatIndianNumber(1250000, 2), '12,50,000.00');
    assert.strictEqual(formatIndianNumber(123456789.5, 2), '12,34,56,789.50');
    assert.strictEqual(formatIndianNumber(-1250000, 2), '-12,50,000.00');
  });

  test('formats numbers using standard 3-digit international grouping', () => {
    assert.strictEqual(formatStandardNumber(500, 2), '500.00');
    assert.strictEqual(formatStandardNumber(1234567.89, 2), '1,234,567.89');
    assert.strictEqual(formatStandardNumber(-1234567.89, 2), '-1,234,567.89');
  });

  test('formats regional currency with correct symbols and groupings', () => {
    // INR with Indian numbering (1.5 Lakh = 15000000 minor)
    assert.strictEqual(
      formatRegionalCurrency(15000000, 'INR', { numberFormat: 'indian' }),
      '₹1,50,000.00'
    );

    // EUR with standard numbering (50 EUR = 5000 minor)
    assert.strictEqual(
      formatRegionalCurrency(5000, 'EUR', { numberFormat: 'standard' }),
      '€50.00'
    );

    // GBP with standard numbering (12.99 GBP = 1299 minor)
    assert.strictEqual(
      formatRegionalCurrency(1299, 'GBP', { numberFormat: 'standard' }),
      '£12.99'
    );

    // USD with standard numbering (1000 USD = 100000 minor)
    assert.strictEqual(
      formatRegionalCurrency(100000, 'USD', { numberFormat: 'standard' }),
      '$1,000.00'
    );

    // Sign display option
    assert.strictEqual(
      formatRegionalCurrency(10000, 'INR', { showSign: true }),
      '+₹100.00'
    );

    // Negative amounts
    assert.strictEqual(
      formatRegionalCurrency(-5000, 'EUR'),
      '-€50.00'
    );
  });

  test('converts currency amounts using exchange rates accurately', () => {
    // 50 EUR (5000 minor) converted to INR at 90.50 rate = 452500 minor (₹4,525.00)
    const converted = convertCurrency(5000, 90.5);
    assert.strictEqual(converted, 452500);

    // 100 USD (10000 minor) converted to EUR at 0.92 rate = 9200 minor
    const usdToEur = convertCurrency(10000, 0.92);
    assert.strictEqual(usdToEur, 9200);

    // Safety checks for NaN
    assert.strictEqual(convertCurrency(NaN, 1.5), 0);
    assert.strictEqual(convertCurrency(1000, NaN), 0);
  });

  test('formats regional dates according to patterns', () => {
    const sampleDate = new Date('2026-11-04T12:00:00.000Z');

    assert.strictEqual(formatRegionalDate(sampleDate, 'DD/MM/YYYY'), '04/11/2026');
    assert.strictEqual(formatRegionalDate(sampleDate, 'MM/DD/YYYY'), '11/04/2026');
    assert.strictEqual(formatRegionalDate(sampleDate, 'YYYY-MM-DD'), '2026-11-04');
  });

  test('generates accurate conversion trail summaries', () => {
    // Local transaction (no foreign conversion)
    const local = formatConversionTrail(5000, 'INR');
    assert.strictEqual(local.isForeign, false);
    assert.strictEqual(local.compactSummary, '₹50.00');

    // Foreign transaction (€50 EUR recorded into ₹4,525 INR at 90.50)
    const foreign = formatConversionTrail(452500, 'INR', 5000, 'EUR', 90.5, 'indian');
    assert.strictEqual(foreign.isForeign, true);
    assert.strictEqual(foreign.baseFormatted, '₹4,525.00');
    assert.strictEqual(foreign.originalFormatted, '€50.00');
    assert.strictEqual(foreign.rateFormatted, '90.5');
    assert.strictEqual(foreign.compactSummary, '€50.00 ≈ ₹4,525.00 (@ 90.5)');
  });

  test('validates onboarding state resolution logic', () => {
    // Pure unit simulation of onboarding resolution
    const resolveOnboarding = (prefValue: string | null | undefined, txCount: number): boolean => {
      if (prefValue) return prefValue === 'true';
      if (txCount > 0) return true;
      return false;
    };

    assert.strictEqual(resolveOnboarding('true', 0), true);
    assert.strictEqual(resolveOnboarding('false', 10), false);
    assert.strictEqual(resolveOnboarding(null, 5), true); // Existing user with transactions
    assert.strictEqual(resolveOnboarding(null, 0), false); // Fresh new user
  });
});
