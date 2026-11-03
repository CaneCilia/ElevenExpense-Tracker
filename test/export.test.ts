import { test, describe } from 'node:test';
import assert from 'node:assert';
import { exportToCSV, exportToJSON, parseJSONBackup } from '../src/utils/export.ts';
import type { Transaction, Category, Account, Budget } from '../src/types';

describe('Data Export and Backup Utilities', () => {
  const mockTx: Transaction = {
    id: 'tx_csv_1',
    type: 'expense',
    amountMinor: 150050, // 1500.50
    currencyCode: 'INR',
    categoryId: 'cat_food',
    accountId: 'acc_cash',
    paymentMethodId: 'pm_cash',
    occurredAt: '2026-11-03T14:30:00Z',
    note: 'Lunch at Cafe, "Special Menu"',
    createdAt: '2026-11-03T14:30:00Z',
    updatedAt: '2026-11-03T14:30:00Z',
  };

  test('generates valid RFC-4180 CSV with escaped quotes and proper headers', () => {
    const catMap = new Map([['cat_food', 'Food & Dining']]);
    const accMap = new Map([['acc_cash', 'Cash Wallet']]);

    const csv = exportToCSV([mockTx], catMap, accMap);
    assert.ok(csv.includes('Date,Time,Type,Category,Amount,Currency,Account,Note'));
    assert.ok(csv.includes('expense'));
    assert.ok(csv.includes('"Food & Dining"'));
    assert.ok(csv.includes('1500.50'));
    // Note escaping check
    assert.ok(csv.includes('""Special Menu""'));
  });

  test('exports and parses JSON backup safely', () => {
    const categories: Category[] = [
      {
        id: 'cat_food',
        name: 'Food',
        transactionType: 'expense',
        iconKey: 'Utensils',
        colorKey: '#F97316',
        isDefault: true,
        isArchived: false,
      },
    ];
    const accounts: Account[] = [
      {
        id: 'acc_cash',
        name: 'Cash',
        accountType: 'cash',
        currencyCode: 'INR',
        openingBalanceMinor: 0,
        isArchived: false,
      },
    ];
    const budgets: Budget[] = [];

    const json = exportToJSON([mockTx], categories, accounts, budgets);
    const parsed = parseJSONBackup(json);

    assert.ok(parsed !== null);
    assert.strictEqual(parsed.version, 1);
    assert.strictEqual(parsed.transactions.length, 1);
    assert.strictEqual(parsed.categories.length, 1);
    assert.strictEqual(parsed.transactions[0].id, 'tx_csv_1');
  });

  test('returns null when parsing corrupt JSON backup', () => {
    assert.strictEqual(parseJSONBackup('invalid json string'), null);
    assert.strictEqual(parseJSONBackup('{"notABackup": true}'), null);
  });
});
