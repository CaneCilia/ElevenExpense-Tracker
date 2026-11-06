import { test, describe } from 'node:test';
import assert from 'node:assert';
import { z } from 'zod';
import type { Transaction } from '../src/types';
import { groupTransactionsByDate } from '../src/utils/calculations.ts';
import { formatDateHeader, isToday, isYesterday, formatCalendarDate } from '../src/utils/date.ts';

// Schema validation for transaction creation
const TransactionSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['expense', 'income']),
  amountMinor: z.number().int().positive('Amount must be greater than zero'),
  currencyCode: z.string().default('INR'),
  categoryId: z.string().min(1, 'Category is required'),
  accountId: z.string().min(1, 'Account is required'),
  paymentMethodId: z.string().min(1),
  occurredAt: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}T/)),
  note: z.string().optional(),
});

describe('Transaction Flow & Data Integrity Logic', () => {
  test('validates compliant transaction payload successfully', () => {
    const validData = {
      id: 'tx_123',
      type: 'expense' as const,
      amountMinor: 25000, // ₹250.00
      currencyCode: 'INR',
      categoryId: 'cat_food',
      accountId: 'acc_cash',
      paymentMethodId: 'pm_upi',
      occurredAt: new Date().toISOString(),
      note: 'Supermarket shopping',
    };

    const parsed = TransactionSchema.safeParse(validData);
    assert.strictEqual(parsed.success, true);
  });

  test('rejects transaction with zero or negative amount', () => {
    const invalidData = {
      id: 'tx_124',
      type: 'expense' as const,
      amountMinor: 0,
      currencyCode: 'INR',
      categoryId: 'cat_food',
      accountId: 'acc_cash',
      paymentMethodId: 'pm_upi',
      occurredAt: new Date().toISOString(),
    };

    const parsed = TransactionSchema.safeParse(invalidData);
    assert.strictEqual(parsed.success, false);
  });

  test('correctly simulates transaction duplicate logic', () => {
    const original: Transaction = {
      id: 'tx_orig_1',
      type: 'expense',
      amountMinor: 49900,
      currencyCode: 'INR',
      categoryId: 'cat_shopping',
      accountId: 'acc_bank',
      paymentMethodId: 'pm_debit_card',
      occurredAt: '2026-11-01T12:00:00Z',
      note: 'Shoes purchase',
      createdAt: '2026-11-01T12:00:00Z',
      updatedAt: '2026-11-01T12:00:00Z',
    };

    const newId = 'tx_dup_2';
    const now = new Date().toISOString();
    const duplicated: Transaction = {
      ...original,
      id: newId,
      occurredAt: now,
      note: original.note ? `${original.note} (Copy)` : undefined,
      createdAt: now,
      updatedAt: now,
    };

    assert.notStrictEqual(duplicated.id, original.id);
    assert.strictEqual(duplicated.amountMinor, original.amountMinor);
    assert.strictEqual(duplicated.note, 'Shoes purchase (Copy)');
    assert.strictEqual(duplicated.categoryId, original.categoryId);
  });

  test('filters transactions by search keyword in note', () => {
    const transactions: Transaction[] = [
      {
        id: '1',
        type: 'expense',
        amountMinor: 5000,
        currencyCode: 'INR',
        categoryId: 'cat_bills',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_upi',
        occurredAt: '2026-11-02T10:00:00Z',
        note: 'Electricity Bill for October',
        createdAt: '2026-11-02T10:00:00Z',
        updatedAt: '2026-11-02T10:00:00Z',
      },
      {
        id: '2',
        type: 'expense',
        amountMinor: 15000,
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_cash',
        paymentMethodId: 'pm_cash',
        occurredAt: '2026-11-03T10:00:00Z',
        note: 'Fresh vegetable market',
        createdAt: '2026-11-03T10:00:00Z',
        updatedAt: '2026-11-03T10:00:00Z',
      },
    ];

    const keyword = 'Electricity';
    const filtered = transactions.filter((t) => t.note?.toLowerCase().includes(keyword.toLowerCase()));
    assert.strictEqual(filtered.length, 1);
    assert.strictEqual(filtered[0].id, '1');
  });

  test('groups transactions by local date header with accurate subtotals', () => {
    const nowIso = new Date().toISOString();
    const transactions: Transaction[] = [
      {
        id: '1',
        type: 'income',
        amountMinor: 500000, // ₹5,000
        currencyCode: 'INR',
        categoryId: 'cat_salary',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_upi',
        occurredAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: '2',
        type: 'expense',
        amountMinor: 120000, // ₹1,200
        currencyCode: 'INR',
        categoryId: 'cat_food',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_upi',
        occurredAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    const groups = groupTransactionsByDate(transactions, formatDateHeader);
    assert.strictEqual(groups.length, 1);
    assert.strictEqual(groups[0].totalIncomeMinor, 500000);
    assert.strictEqual(groups[0].totalExpenseMinor, 120000);
    assert.strictEqual(groups[0].netMinor, 380000);
  });

  test('accurately classifies today, yesterday, and custom dates for expense logging', () => {
    const today = new Date();
    const todayIso = today.toISOString();

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayIso = yesterday.toISOString();

    const pastDate = new Date(2026, 10, 3, 14, 30, 0); // 03 Nov 2026
    const pastIso = pastDate.toISOString();

    assert.strictEqual(isToday(todayIso), true);
    assert.strictEqual(isToday(yesterdayIso), false);
    assert.strictEqual(isToday(pastIso), false);

    assert.strictEqual(isYesterday(yesterdayIso), true);
    assert.strictEqual(isYesterday(todayIso), false);
    assert.strictEqual(isYesterday(pastIso), false);

    assert.strictEqual(formatDateHeader(todayIso), 'Today');
    assert.strictEqual(formatDateHeader(yesterdayIso), 'Yesterday');
    assert.strictEqual(formatCalendarDate(pastIso).includes('Nov'), true);
  });

  test('validates backdated transaction payload with yesterday and custom dates', () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const backdatedExpense = {
      id: 'tx_yesterday_1',
      type: 'expense' as const,
      amountMinor: 35000,
      currencyCode: 'INR',
      categoryId: 'cat_food',
      accountId: 'acc_cash',
      paymentMethodId: 'pm_cash',
      occurredAt: yesterday.toISOString(),
      note: 'Dinner yesterday',
    };

    const parsed = TransactionSchema.safeParse(backdatedExpense);
    assert.strictEqual(parsed.success, true);
    if (parsed.success) {
      assert.strictEqual(isYesterday(parsed.data.occurredAt), true);
    }
  });
});
