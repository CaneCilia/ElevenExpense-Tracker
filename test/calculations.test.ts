import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  toMinorUnits,
  toMajorUnits,
  formatCurrency,
  parseCurrencyInput,
} from '../src/utils/currency.ts';
import {
  calculateNetCashFlow,
  calculateClosingBalance,
  calculateSavingsRate,
  calculateBudgetStatus,
  calculateCategoryBreakdown,
} from '../src/utils/calculations.ts';
import type { Transaction } from '../src/types';

describe('Financial Calculation Rules & Minor Units', () => {
  test('converts major units to minor units (paise) accurately without precision drift', () => {
    assert.strictEqual(toMinorUnits(10.50), 1050);
    assert.strictEqual(toMinorUnits('25000.75'), 2500075);
    assert.strictEqual(toMinorUnits(0), 0);
    assert.strictEqual(toMinorUnits(19.99), 1999);
  });

  test('converts minor units back to major units', () => {
    assert.strictEqual(toMajorUnits(1050), 10.5);
    assert.strictEqual(toMajorUnits(2500075), 25000.75);
    assert.strictEqual(toMajorUnits(0), 0);
  });

  test('formats INR currency properly with symbols and signs', () => {
    assert.strictEqual(formatCurrency(1250000), '₹12,500.00');
    assert.strictEqual(formatCurrency(1250000, { showSign: true }), '+₹12,500.00');
    assert.strictEqual(formatCurrency(-50000), '-₹500.00');
    assert.strictEqual(formatCurrency(10000, { hideSymbol: true }), '100.00');
  });

  test('parses user input strings safely into minor units', () => {
    assert.strictEqual(parseCurrencyInput('₹ 1,250.50'), 125050);
    assert.strictEqual(parseCurrencyInput('  450.00 '), 45000);
    assert.strictEqual(parseCurrencyInput('invalid'), 0);
  });

  test('calculates Net Cash Flow = Income - Expenses according to blueprint spec', () => {
    // Example from blueprint: Income = ₹25,000 (2,500,000 paise), Expense = ₹12,500 (1,250,000 paise)
    const income = 2500000;
    const expenses = 1250000;
    const netFlow = calculateNetCashFlow(income, expenses);
    assert.strictEqual(netFlow, 1250000); // ₹12,500
  });

  test('calculates Closing Balance = Opening Balance + Income - Expenses', () => {
    // Example from blueprint:
    // Opening balance = ₹10,000
    // Income = ₹25,000
    // Expenses = ₹12,500
    // Closing balance = ₹22,500 (2,250,000 paise)
    const opening = 1000000;
    const income = 2500000;
    const expenses = 1250000;
    const closing = calculateClosingBalance(opening, income, expenses);
    assert.strictEqual(closing, 2250000);
  });

  test('calculates savings rate percentage correctly', () => {
    assert.strictEqual(calculateSavingsRate(100000, 40000), 60); // 60%
    assert.strictEqual(calculateSavingsRate(100000, 120000), 0); // clamp 0%
    assert.strictEqual(calculateSavingsRate(0, 5000), 0);
  });

  test('calculates budget warning thresholds correctly (<80% safe, 80-99% warning, >=100% exceeded)', () => {
    const limit = 1000000; // ₹10,000

    const safe = calculateBudgetStatus(500000, limit); // 50%
    assert.strictEqual(safe.status, 'safe');
    assert.strictEqual(safe.remainingMinor, 500000);

    const warning = calculateBudgetStatus(850000, limit); // 85%
    assert.strictEqual(warning.status, 'warning');
    assert.strictEqual(warning.remainingMinor, 150000);

    const exceeded = calculateBudgetStatus(1050000, limit); // 105%
    assert.strictEqual(exceeded.status, 'exceeded');
    assert.strictEqual(exceeded.remainingMinor, 0);
  });

  test('aggregates category breakdown accurately and sorts descending', () => {
    const mockTransactions: Transaction[] = [
      {
        id: '1',
        type: 'expense',
        amountMinor: 30000, // ₹300
        currencyCode: 'INR',
        categoryId: 'groceries',
        accountId: 'acc1',
        paymentMethodId: 'pm1',
        occurredAt: '2026-11-03T10:00:00Z',
        createdAt: '2026-11-03T10:00:00Z',
        updatedAt: '2026-11-03T10:00:00Z',
      },
      {
        id: '2',
        type: 'expense',
        amountMinor: 70000, // ₹700
        currencyCode: 'INR',
        categoryId: 'rent',
        accountId: 'acc1',
        paymentMethodId: 'pm1',
        occurredAt: '2026-11-03T11:00:00Z',
        createdAt: '2026-11-03T11:00:00Z',
        updatedAt: '2026-11-03T11:00:00Z',
      },
    ];

    const breakdown = calculateCategoryBreakdown(mockTransactions, 'expense');
    assert.strictEqual(breakdown.length, 2);
    // 'rent' is larger (₹700 / ₹1000 = 70%)
    assert.strictEqual(breakdown[0].categoryId, 'rent');
    assert.strictEqual(breakdown[0].percentage, 70);
    // 'groceries' is 30%
    assert.strictEqual(breakdown[1].categoryId, 'groceries');
    assert.strictEqual(breakdown[1].percentage, 30);
  });
});
