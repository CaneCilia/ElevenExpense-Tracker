import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  calculateNextDueDate,
  normalizeMonthlyAmount,
  normalizeAnnualAmount,
  evaluateRecurringReminder,
  calculateRecurringSummary,
  projectPaymentCalendar,
  detectRecurringTransactions,
} from '../src/utils/recurringCalculations.ts';
import type { RecurringExpense } from '../src/types';

describe('Recurring Expenses and Subscriptions Logic', () => {
  it('calculates next due date accurately across all frequencies including month-ends', () => {
    // Daily
    assert.strictEqual(calculateNextDueDate('2026-03-01', 'daily'), '2026-03-02');
    
    // Weekly
    assert.strictEqual(calculateNextDueDate('2026-03-01', 'weekly'), '2026-03-08');

    // Monthly standard
    assert.strictEqual(calculateNextDueDate('2026-01-15', 'monthly'), '2026-02-15');

    // Monthly month-end clamp (Jan 31 -> Feb 28 in non-leap year)
    assert.strictEqual(calculateNextDueDate('2026-01-31', 'monthly'), '2026-02-28');

    // Quarterly
    assert.strictEqual(calculateNextDueDate('2026-01-15', 'quarterly'), '2026-04-15');

    // Yearly
    assert.strictEqual(calculateNextDueDate('2026-01-15', 'yearly'), '2027-01-15');

    // Custom: 2 weeks
    assert.strictEqual(calculateNextDueDate('2026-01-01', 'custom', 2, 'week'), '2026-01-15');

    // Custom: 10 days
    assert.strictEqual(calculateNextDueDate('2026-01-01', 'custom', 10, 'day'), '2026-01-11');
  });

  it('normalizes monthly and annual financial commitments accurately', () => {
    // Monthly: 1000/mo -> 1000/mo, 12000/yr
    assert.strictEqual(normalizeMonthlyAmount(1000, 'monthly'), 1000);
    assert.strictEqual(normalizeAnnualAmount(1000, 'monthly'), 12000);

    // Quarterly: 3000/qtr -> 1000/mo, 12000/yr
    assert.strictEqual(normalizeMonthlyAmount(3000, 'quarterly'), 1000);
    assert.strictEqual(normalizeAnnualAmount(3000, 'quarterly'), 12000);

    // Yearly: 12000/yr -> 1000/mo, 12000/yr
    assert.strictEqual(normalizeMonthlyAmount(12000, 'yearly'), 1000);
    assert.strictEqual(normalizeAnnualAmount(12000, 'yearly'), 12000);

    // Weekly: 700/wk -> ~3033/mo, 36400/yr
    assert.strictEqual(normalizeMonthlyAmount(700, 'weekly'), 3033);
    assert.strictEqual(normalizeAnnualAmount(700, 'weekly'), 36400);

    // Custom 2 months: 2000 every 2 months -> 1000/mo
    assert.strictEqual(normalizeMonthlyAmount(2000, 'custom', 2, 'month'), 1000);
  });

  it('evaluates reminder urgencies correctly (overdue, today, upcoming_soon, scheduled)', () => {
    const baseItem: RecurringExpense = {
      id: 'rec_1',
      name: 'Netflix',
      amountMinor: 64900,
      currencyCode: 'INR',
      frequency: 'monthly',
      intervalCount: 1,
      intervalUnit: 'month',
      startDate: '2026-01-01',
      nextDueDate: '2026-03-10',
      isSubscription: true,
      reminderDaysBefore: 3,
      autoRecord: false,
      status: 'active',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    };

    // When ref is 2026-03-12 (overdue by 2 days)
    const overdueRem = evaluateRecurringReminder(baseItem, '2026-03-12');
    assert.strictEqual(overdueRem.urgency, 'overdue');
    assert.strictEqual(overdueRem.daysDifference, -2);

    // When ref is 2026-03-10 (due today)
    const todayRem = evaluateRecurringReminder(baseItem, '2026-03-10');
    assert.strictEqual(todayRem.urgency, 'today');
    assert.strictEqual(todayRem.daysDifference, 0);

    // When ref is 2026-03-08 (due in 2 days, within 3 days threshold)
    const soonRem = evaluateRecurringReminder(baseItem, '2026-03-08');
    assert.strictEqual(soonRem.urgency, 'upcoming_soon');
    assert.strictEqual(soonRem.daysDifference, 2);

    // When ref is 2026-03-01 (due in 9 days, beyond threshold)
    const schedRem = evaluateRecurringReminder(baseItem, '2026-03-01');
    assert.strictEqual(schedRem.urgency, 'scheduled');
    assert.strictEqual(schedRem.daysDifference, 9);
  });

  it('calculates overall recurring summary and excludes paused or cancelled items from active totals', () => {
    const items: RecurringExpense[] = [
      {
        id: 'rec_1',
        name: 'Netflix',
        amountMinor: 64900,
        currencyCode: 'INR',
        frequency: 'monthly',
        intervalCount: 1,
        intervalUnit: 'month',
        startDate: '2026-01-01',
        nextDueDate: '2026-03-01',
        isSubscription: true,
        reminderDaysBefore: 3,
        autoRecord: false,
        status: 'active',
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'rec_2',
        name: 'Gym',
        amountMinor: 150000,
        currencyCode: 'INR',
        frequency: 'monthly',
        intervalCount: 1,
        intervalUnit: 'month',
        startDate: '2026-01-01',
        nextDueDate: '2026-03-15',
        isSubscription: false,
        reminderDaysBefore: 3,
        autoRecord: false,
        status: 'paused', // Paused
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'rec_3',
        name: 'Old App',
        amountMinor: 50000,
        currencyCode: 'INR',
        frequency: 'monthly',
        intervalCount: 1,
        intervalUnit: 'month',
        startDate: '2026-01-01',
        nextDueDate: '2026-03-20',
        isSubscription: true,
        reminderDaysBefore: 3,
        autoRecord: false,
        status: 'cancelled', // Cancelled
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z',
      },
    ];

    const summary = calculateRecurringSummary(items, '2026-03-01');
    assert.strictEqual(summary.activeCount, 1);
    assert.strictEqual(summary.pausedCount, 1);
    assert.strictEqual(summary.totalMonthlyCommitmentMinor, 64900);
    assert.strictEqual(summary.totalAnnualCommitmentMinor, 64900 * 12);
    assert.strictEqual(summary.upcomingDueCount, 1); // Netflix is due today
  });

  it('projects payment calendar timeline accurately over time window', () => {
    const items: RecurringExpense[] = [
      {
        id: 'rec_weekly',
        name: 'Weekly Grocery SIP',
        amountMinor: 100000,
        currencyCode: 'INR',
        frequency: 'weekly',
        intervalCount: 1,
        intervalUnit: 'week',
        startDate: '2026-03-01',
        nextDueDate: '2026-03-01',
        isSubscription: false,
        reminderDaysBefore: 1,
        autoRecord: false,
        status: 'active',
        createdAt: '2026-03-01T00:00:00Z',
        updatedAt: '2026-03-01T00:00:00Z',
      },
    ];

    const calendar = projectPaymentCalendar(items, 15, '2026-03-01');
    // In 15 days from Mar 01: Mar 01, Mar 08, Mar 15
    assert.strictEqual(calendar.length, 3);
    assert.strictEqual(calendar[0].date, '2026-03-01');
    assert.strictEqual(calendar[1].date, '2026-03-08');
    assert.strictEqual(calendar[2].date, '2026-03-15');
    assert.strictEqual(calendar[0].totalMinor, 100000);
  });

  it('detects monthly recurring patterns from transaction history with high confidence', () => {
    const transactions = [
      {
        merchant: 'Netflix',
        amountMinor: 64900,
        currencyCode: 'INR',
        occurredAt: '2026-01-05T10:00:00Z',
      },
      {
        merchant: 'Netflix',
        amountMinor: 64900,
        currencyCode: 'INR',
        occurredAt: '2026-02-05T10:00:00Z',
      },
      {
        merchant: 'Netflix',
        amountMinor: 64900,
        currencyCode: 'INR',
        occurredAt: '2026-03-05T10:00:00Z',
      },
      {
        merchant: 'Random Coffee',
        amountMinor: 25000,
        currencyCode: 'INR',
        occurredAt: '2026-01-12T10:00:00Z',
      },
    ];

    const detected = detectRecurringTransactions(transactions);
    assert.strictEqual(detected.length, 1);
    assert.strictEqual(detected[0].merchant, 'Netflix');
    assert.strictEqual(detected[0].frequency, 'monthly');
    assert.strictEqual(detected[0].occurrences, 3);
    assert.strictEqual(detected[0].averageAmountMinor, 64900);
    assert.strictEqual(detected[0].confidence >= 90, true);
  });
});
