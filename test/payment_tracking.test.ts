import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  classifyMerchant,
  detectDuplicateTransactions,
  calculatePaymentAnalytics,
} from '../src/utils/paymentClassification.ts';
import type { Transaction, PaymentMethod } from '../src/types/index.ts';

describe('Payment Tracking & Classification Engine', () => {
  it('correctly classifies popular merchants and infers online/offline flag', () => {
    const amazon = classifyMerchant('Amazon India');
    assert.strictEqual(amazon.categoryId, 'cat_shopping');
    assert.strictEqual(amazon.isOnline, true);

    const tesco = classifyMerchant('Tesco Superstore Dublin');
    assert.strictEqual(tesco.categoryId, 'cat_groceries');
    assert.strictEqual(tesco.isOnline, false);

    const swiggy = classifyMerchant('Swiggy Food Order');
    assert.strictEqual(swiggy.categoryId, 'cat_food');
    assert.strictEqual(swiggy.isOnline, true);

    const ryanair = classifyMerchant('Ryanair Dublin-London Flight');
    assert.strictEqual(ryanair.categoryId, 'cat_transport');

    const netflix = classifyMerchant('Netflix Monthly Subscription');
    assert.strictEqual(netflix.categoryId, 'cat_entertainment');
    assert.strictEqual(netflix.isOnline, true);

    const unknown = classifyMerchant('Local Corner Shop');
    assert.strictEqual(unknown.categoryId, undefined);
    assert.strictEqual(unknown.isOnline, false);
  });

  it('detects duplicate transactions with exact reference number match (100% confidence)', () => {
    const existing: Transaction[] = [
      {
        id: 'tx_1',
        type: 'expense',
        amountMinor: 250000,
        currencyCode: 'INR',
        categoryId: 'cat_shopping',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_upi',
        referenceNumber: 'UPI/402910284019',
        merchant: 'Flipkart',
        isOnline: true,
        occurredAt: '2026-11-04T10:00:00.000Z',
        createdAt: '2026-11-04T10:00:00.000Z',
        updatedAt: '2026-11-04T10:00:00.000Z',
      },
    ];

    const candidate = {
      amountMinor: 250000,
      occurredAt: '2026-11-05T09:00:00.000Z',
      referenceNumber: 'upi/402910284019',
      merchant: 'Flipkart Online',
    };

    const duplicates = detectDuplicateTransactions(candidate, existing);
    assert.strictEqual(duplicates.length, 1);
    assert.strictEqual(duplicates[0].confidenceScore, 100);
    assert.ok(duplicates[0].reason.includes('reference number'));
  });

  it('detects duplicate transactions with same amount and merchant within 48h (90% confidence)', () => {
    const existing: Transaction[] = [
      {
        id: 'tx_old',
        type: 'expense',
        amountMinor: 49900,
        currencyCode: 'INR',
        categoryId: 'cat_entertainment',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_upi',
        merchant: 'Netflix',
        isOnline: true,
        occurredAt: '2026-11-04T12:00:00.000Z',
        createdAt: '2026-11-04T12:00:00.000Z',
        updatedAt: '2026-11-04T12:00:00.000Z',
      },
    ];

    const candidate = {
      amountMinor: 49900,
      occurredAt: '2026-11-05T10:00:00.000Z', // 22 hours later
      merchant: 'Netflix',
      categoryId: 'cat_entertainment',
    };

    const duplicates = detectDuplicateTransactions(candidate, existing);
    assert.strictEqual(duplicates.length, 1);
    assert.strictEqual(duplicates[0].confidenceScore, 90);
    assert.strictEqual(duplicates[0].matchedId, 'tx_old');
  });

  it('ignores matching itself when editing an existing transaction', () => {
    const existing: Transaction[] = [
      {
        id: 'tx_self',
        type: 'expense',
        amountMinor: 15000,
        currencyCode: 'EUR',
        categoryId: 'cat_food',
        accountId: 'acc_bank',
        paymentMethodId: 'pm_card',
        merchant: 'SuperValu',
        isOnline: false,
        occurredAt: '2026-11-05T08:00:00.000Z',
        createdAt: '2026-11-05T08:00:00.000Z',
        updatedAt: '2026-11-05T08:00:00.000Z',
      },
    ];

    const duplicates = detectDuplicateTransactions(
      {
        id: 'tx_self',
        amountMinor: 15000,
        occurredAt: '2026-11-05T08:00:00.000Z',
        merchant: 'SuperValu',
      },
      existing
    );

    assert.strictEqual(duplicates.length, 0);
  });

  it('aggregates online vs offline payment analytics and top merchants accurately', () => {
    const methods: PaymentMethod[] = [
      {
        id: 'pm_upi',
        name: 'UPI',
        type: 'upi',
        iconKey: 'Smartphone',
        region: 'IN',
        isOnlineSupported: true,
        isOfflineSupported: true,
        isDefault: true,
      },
      {
        id: 'pm_card',
        name: 'Debit Card',
        type: 'debit_card',
        iconKey: 'CreditCard',
        region: 'IN',
        isOnlineSupported: true,
        isOfflineSupported: true,
        isDefault: false,
      },
    ];

    const transactions: Transaction[] = [
      {
        id: 't1',
        type: 'expense',
        amountMinor: 300000, // 3000 INR
        currencyCode: 'INR',
        categoryId: 'cat_shopping',
        accountId: 'acc_1',
        paymentMethodId: 'pm_upi',
        merchant: 'Amazon',
        isOnline: true,
        occurredAt: '2026-11-01T10:00:00.000Z',
        createdAt: '2026-11-01T10:00:00.000Z',
        updatedAt: '2026-11-01T10:00:00.000Z',
      },
      {
        id: 't2',
        type: 'expense',
        amountMinor: 200000, // 2000 INR
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_card',
        merchant: 'Local Mart',
        isOnline: false,
        occurredAt: '2026-11-02T11:00:00.000Z',
        createdAt: '2026-11-02T11:00:00.000Z',
        updatedAt: '2026-11-02T11:00:00.000Z',
      },
      {
        id: 't3',
        type: 'income', // Income must be ignored in expense payment analytics
        amountMinor: 1000000,
        currencyCode: 'INR',
        categoryId: 'cat_salary',
        accountId: 'acc_1',
        paymentMethodId: 'pm_card',
        occurredAt: '2026-11-01T09:00:00.000Z',
        createdAt: '2026-11-01T09:00:00.000Z',
        updatedAt: '2026-11-01T09:00:00.000Z',
      },
    ];

    const analytics = calculatePaymentAnalytics(transactions, methods);
    assert.strictEqual(analytics.totalExpenseMinor, 500000);
    assert.strictEqual(analytics.onlineExpenseMinor, 300000);
    assert.strictEqual(analytics.offlineExpenseMinor, 200000);
    assert.strictEqual(analytics.onlinePercentage, 60);
    assert.strictEqual(analytics.offlinePercentage, 40);

    assert.strictEqual(analytics.methods.length, 2);
    assert.strictEqual(analytics.methods[0].paymentMethodId, 'pm_upi');
    assert.strictEqual(analytics.methods[0].amountMinor, 300000);
    assert.strictEqual(analytics.methods[0].percentage, 60);

    assert.strictEqual(analytics.topMerchants.length, 2);
    assert.strictEqual(analytics.topMerchants[0].merchant, 'Amazon');
    assert.strictEqual(analytics.topMerchants[0].totalMinor, 300000);
  });
});
