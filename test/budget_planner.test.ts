import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  getBudgetPeriodBounds,
  evaluateBudget,
  evaluatePurchaseBudgetImpact,
} from '../src/utils/budgetCalculations.ts';
import type { Budget, Transaction } from '../src/types/index.ts';

describe('Smart Budget Planner Calculations & Logic', () => {
  it('calculates date boundaries for daily, weekly, and monthly periods', () => {
    const daily = getBudgetPeriodBounds('daily');
    const today = new Date();
    assert.strictEqual(new Date(daily.start).getDate(), today.getDate());
    assert.strictEqual(new Date(daily.end).getDate(), today.getDate());

    const weekly = getBudgetPeriodBounds('weekly');
    const startOfWeek = new Date(weekly.start);
    const endOfWeek = new Date(weekly.end);
    assert.ok(endOfWeek.getTime() > startOfWeek.getTime());
    // Monday to Sunday = ~6 days difference
    const diffDays = Math.round((endOfWeek.getTime() - startOfWeek.getTime()) / (1000 * 3600 * 24));
    assert.strictEqual(diffDays, 7);

    const monthly = getBudgetPeriodBounds('monthly');
    assert.strictEqual(new Date(monthly.start).getDate(), 1);

    const custom = getBudgetPeriodBounds('custom', '2026-06-01T00:00:00.000Z', '2026-06-15T23:59:59.999Z');
    assert.strictEqual(custom.start, '2026-06-01T00:00:00.000Z');
    assert.strictEqual(custom.end, '2026-06-15T23:59:59.999Z');
  });

  it('evaluates budget utilization across multi-tier thresholds (50%, 75%, 90%, 100%)', () => {
    const budget: Budget = {
      id: 'b_grocery',
      categoryId: 'cat_groceries',
      period: 'monthly',
      limitMinor: 1000000, // 10,000 INR
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
      alertThresholds: [50, 75, 90, 100],
      isActive: true,
    };

    // 1. Safe (< 50%)
    const txSafe: Transaction[] = [
      {
        id: 't1',
        type: 'expense',
        amountMinor: 300000, // 30%
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-05T10:00:00.000Z',
        createdAt: '2026-11-05T10:00:00.000Z',
        updatedAt: '2026-11-05T10:00:00.000Z',
      },
    ];
    const evalSafe = evaluateBudget(budget, txSafe);
    assert.strictEqual(evalSafe.spentMinor, 300000);
    assert.strictEqual(evalSafe.remainingMinor, 700000);
    assert.strictEqual(evalSafe.percentageUsed, 30);
    assert.strictEqual(evalSafe.tier, 'safe');
    assert.strictEqual(evalSafe.triggeredThreshold, undefined);

    // 2. Caution (50% to 74%)
    const txCaution: Transaction[] = [
      ...txSafe,
      {
        id: 't2',
        type: 'expense',
        amountMinor: 250000, // Total 550,000 (55%)
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-06T10:00:00.000Z',
        createdAt: '2026-11-06T10:00:00.000Z',
        updatedAt: '2026-11-06T10:00:00.000Z',
      },
    ];
    const evalCaution = evaluateBudget(budget, txCaution);
    assert.strictEqual(evalCaution.percentageUsed, 55);
    assert.strictEqual(evalCaution.tier, 'caution');
    assert.strictEqual(evalCaution.triggeredThreshold, 50);

    // 3. Warning (75% to 89%)
    const txWarning75: Transaction[] = [
      ...txCaution,
      {
        id: 't3',
        type: 'expense',
        amountMinor: 250000, // Total 800,000 (80%)
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-07T10:00:00.000Z',
        createdAt: '2026-11-07T10:00:00.000Z',
        updatedAt: '2026-11-07T10:00:00.000Z',
      },
    ];
    const evalWarning75 = evaluateBudget(budget, txWarning75);
    assert.strictEqual(evalWarning75.percentageUsed, 80);
    assert.strictEqual(evalWarning75.tier, 'warning');
    assert.strictEqual(evalWarning75.triggeredThreshold, 75);

    // 4. Warning (90%+)
    const txWarning90: Transaction[] = [
      ...txWarning75,
      {
        id: 't4',
        type: 'expense',
        amountMinor: 120000, // Total 920,000 (92%)
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-08T10:00:00.000Z',
        createdAt: '2026-11-08T10:00:00.000Z',
        updatedAt: '2026-11-08T10:00:00.000Z',
      },
    ];
    const evalWarning90 = evaluateBudget(budget, txWarning90);
    assert.strictEqual(evalWarning90.percentageUsed, 92);
    assert.strictEqual(evalWarning90.triggeredThreshold, 90);

    // 5. Exceeded (>= 100%)
    const txExceeded: Transaction[] = [
      ...txWarning90,
      {
        id: 't5',
        type: 'expense',
        amountMinor: 150000, // Total 1,070,000 (107%)
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-09T10:00:00.000Z',
        createdAt: '2026-11-09T10:00:00.000Z',
        updatedAt: '2026-11-09T10:00:00.000Z',
      },
    ];
    const evalExceeded = evaluateBudget(budget, txExceeded);
    assert.strictEqual(evalExceeded.percentageUsed, 107);
    assert.strictEqual(evalExceeded.tier, 'exceeded');
    assert.strictEqual(evalExceeded.isExceeded, true);
    assert.strictEqual(evalExceeded.triggeredThreshold, 100);
  });

  it('evaluates pre-shopping budget impact and identifies potential overruns accurately', () => {
    const categoryBudget: Budget = {
      id: 'b_groceries',
      categoryId: 'cat_groceries',
      period: 'monthly',
      limitMinor: 500000, // 5,000 INR
      startDate: '2026-11-01T00:00:00.000Z',
      endDate: '2026-11-30T23:59:59.999Z',
      alertThresholds: [50, 75, 90, 100],
      isActive: true,
    };

    const existingExpenses: Transaction[] = [
      {
        id: 'tx_prev',
        type: 'expense',
        amountMinor: 350000, // 3,500 INR spent so far
        currencyCode: 'INR',
        categoryId: 'cat_groceries',
        accountId: 'acc_1',
        paymentMethodId: 'pm_1',
        occurredAt: '2026-11-02T10:00:00.000Z',
        createdAt: '2026-11-02T10:00:00.000Z',
        updatedAt: '2026-11-02T10:00:00.000Z',
      },
    ];

    // Case 1: Shopping list cost is 1,000 INR -> Available is 1,500 INR -> Safe
    const impactSafe = evaluatePurchaseBudgetImpact(
      categoryBudget,
      100000, // 1,000 INR
      existingExpenses,
      'Groceries'
    );
    assert.strictEqual(impactSafe.availableBeforePurchaseMinor, 150000);
    assert.strictEqual(impactSafe.projectedRemainingMinor, 50000);
    assert.strictEqual(impactSafe.willOverrun, false);
    assert.strictEqual(impactSafe.projectedOverrunMinor, 0);

    // Case 2: Shopping list cost is 2,000 INR -> Available is 1,500 INR -> Overrun by 500 INR
    const impactOverrun = evaluatePurchaseBudgetImpact(
      categoryBudget,
      200000, // 2,000 INR
      existingExpenses,
      'Groceries'
    );
    assert.strictEqual(impactOverrun.availableBeforePurchaseMinor, 150000);
    assert.strictEqual(impactOverrun.projectedRemainingMinor, -50000);
    assert.strictEqual(impactOverrun.willOverrun, true);
    assert.strictEqual(impactOverrun.projectedOverrunMinor, 50000);
  });
});
