import type {
  RecurringExpense,
  RecurrenceFrequency,
  IntervalUnit,
  RecurringReminder,
  ReminderUrgency,
  RecurringSummary,
  DetectedRecurringPattern,
} from '../types';

/**
 * Calculates the next due date based on recurrence frequency and interval.
 * Safely handles month boundaries (e.g., Jan 31 -> Feb 28).
 */
export function calculateNextDueDate(
  fromDateStr: string,
  frequency: RecurrenceFrequency,
  intervalCount: number = 1,
  intervalUnit: IntervalUnit = 'month'
): string {
  const parts = fromDateStr.split('T')[0].split('-');
  const year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1; // 0-indexed
  const day = parseInt(parts[2], 10);

  const baseDate = new Date(Date.UTC(year, month, day));

  switch (frequency) {
    case 'daily':
      baseDate.setUTCDate(baseDate.getUTCDate() + 1);
      break;

    case 'weekly':
      baseDate.setUTCDate(baseDate.getUTCDate() + 7);
      break;

    case 'monthly':
      addMonthsSafely(baseDate, 1, day);
      break;

    case 'quarterly':
      addMonthsSafely(baseDate, 3, day);
      break;

    case 'yearly':
      addMonthsSafely(baseDate, 12, day);
      break;

    case 'custom': {
      const count = Math.max(1, intervalCount);
      if (intervalUnit === 'day') {
        baseDate.setUTCDate(baseDate.getUTCDate() + count);
      } else if (intervalUnit === 'week') {
        baseDate.setUTCDate(baseDate.getUTCDate() + count * 7);
      } else if (intervalUnit === 'month') {
        addMonthsSafely(baseDate, count, day);
      } else if (intervalUnit === 'year') {
        addMonthsSafely(baseDate, count * 12, day);
      }
      break;
    }
  }

  return baseDate.toISOString().split('T')[0];
}

function addMonthsSafely(date: Date, monthsToAdd: number, targetDay: number): void {
  const currentMonth = date.getUTCMonth();
  const currentYear = date.getUTCFullYear();
  const targetMonthIndex = currentMonth + monthsToAdd;

  const newYear = currentYear + Math.floor(targetMonthIndex / 12);
  const newMonth = ((targetMonthIndex % 12) + 12) % 12;

  // Determine last day of the new month
  const lastDayOfMonth = new Date(Date.UTC(newYear, newMonth + 1, 0)).getUTCDate();
  const finalDay = Math.min(targetDay, lastDayOfMonth);

  date.setUTCFullYear(newYear, newMonth, finalDay);
}

/**
 * Normalizes an amount into an equivalent monthly minor value.
 */
export function normalizeMonthlyAmount(
  amountMinor: number,
  frequency: RecurrenceFrequency,
  intervalCount: number = 1,
  intervalUnit: IntervalUnit = 'month'
): number {
  if (amountMinor <= 0) return 0;

  switch (frequency) {
    case 'daily':
      return Math.round(amountMinor * (365 / 12));
    case 'weekly':
      return Math.round(amountMinor * (52 / 12));
    case 'monthly':
      return amountMinor;
    case 'quarterly':
      return Math.round(amountMinor / 3);
    case 'yearly':
      return Math.round(amountMinor / 12);
    case 'custom': {
      const count = Math.max(1, intervalCount);
      if (intervalUnit === 'day') {
        return Math.round((amountMinor / count) * (365 / 12));
      }
      if (intervalUnit === 'week') {
        return Math.round((amountMinor / count) * (52 / 12));
      }
      if (intervalUnit === 'month') {
        return Math.round(amountMinor / count);
      }
      if (intervalUnit === 'year') {
        return Math.round(amountMinor / (12 * count));
      }
      return amountMinor;
    }
    default:
      return amountMinor;
  }
}

/**
 * Normalizes an amount into an equivalent annual minor value.
 */
export function normalizeAnnualAmount(
  amountMinor: number,
  frequency: RecurrenceFrequency,
  intervalCount: number = 1,
  intervalUnit: IntervalUnit = 'month'
): number {
  if (amountMinor <= 0) return 0;

  switch (frequency) {
    case 'daily':
      return amountMinor * 365;
    case 'weekly':
      return amountMinor * 52;
    case 'monthly':
      return amountMinor * 12;
    case 'quarterly':
      return amountMinor * 4;
    case 'yearly':
      return amountMinor;
    case 'custom': {
      return normalizeMonthlyAmount(amountMinor, frequency, intervalCount, intervalUnit) * 12;
    }
    default:
      return amountMinor * 12;
  }
}

/**
 * Evaluates urgency status and days difference for a recurring item.
 */
export function evaluateRecurringReminder(
  item: RecurringExpense,
  referenceDateStr?: string
): RecurringReminder {
  const refDate = referenceDateStr ? referenceDateStr.split('T')[0] : new Date().toISOString().split('T')[0];
  const dueDate = item.nextDueDate.split('T')[0];

  const refTime = new Date(refDate + 'T00:00:00Z').getTime();
  const dueTime = new Date(dueDate + 'T00:00:00Z').getTime();
  const diffDays = Math.round((dueTime - refTime) / (1000 * 60 * 60 * 24));

  let urgency: ReminderUrgency = 'scheduled';
  if (diffDays < 0) {
    urgency = 'overdue';
  } else if (diffDays === 0) {
    urgency = 'today';
  } else if (diffDays <= item.reminderDaysBefore) {
    urgency = 'upcoming_soon';
  }

  return {
    recurringId: item.id,
    name: item.name,
    amountMinor: item.amountMinor,
    currencyCode: item.currencyCode,
    dueDate,
    urgency,
    daysDifference: diffDays,
    isSubscription: item.isSubscription,
    subscriptionTier: item.subscriptionTier,
    categoryId: item.categoryId,
    paymentMethodId: item.paymentMethodId,
  };
}

/**
 * Aggregates summary statistics for recurring commitments.
 */
export function calculateRecurringSummary(
  items: RecurringExpense[],
  referenceDateStr?: string
): RecurringSummary {
  let activeCount = 0;
  let pausedCount = 0;
  let totalMonthlyCommitmentMinor = 0;
  let totalAnnualCommitmentMinor = 0;
  let upcomingDueCount = 0;
  let overdueCount = 0;

  for (const item of items) {
    if (item.status === 'paused') {
      pausedCount++;
      continue;
    }
    if (item.status === 'cancelled') {
      continue;
    }

    activeCount++;
    totalMonthlyCommitmentMinor += normalizeMonthlyAmount(
      item.amountMinor,
      item.frequency,
      item.intervalCount,
      item.intervalUnit
    );
    totalAnnualCommitmentMinor += normalizeAnnualAmount(
      item.amountMinor,
      item.frequency,
      item.intervalCount,
      item.intervalUnit
    );

    const reminder = evaluateRecurringReminder(item, referenceDateStr);
    if (reminder.urgency === 'overdue') {
      overdueCount++;
    } else if (reminder.urgency === 'today' || reminder.urgency === 'upcoming_soon') {
      upcomingDueCount++;
    }
  }

  return {
    activeCount,
    pausedCount,
    totalMonthlyCommitmentMinor,
    totalAnnualCommitmentMinor,
    upcomingDueCount,
    overdueCount,
  };
}

/**
 * Projects a calendar timeline of upcoming recurring payments over N days.
 */
export function projectPaymentCalendar(
  items: RecurringExpense[],
  daysAhead: number = 60,
  referenceDateStr?: string
): Array<{ date: string; items: RecurringExpense[]; totalMinor: number }> {
  const refDateStr = referenceDateStr ? referenceDateStr.split('T')[0] : new Date().toISOString().split('T')[0];
  const refTime = new Date(refDateStr + 'T00:00:00Z').getTime();
  const endTime = refTime + daysAhead * 24 * 60 * 60 * 1000;

  const dateMap = new Map<string, RecurringExpense[]>();

  for (const item of items) {
    if (item.status !== 'active') continue;

    let currDue = item.nextDueDate.split('T')[0];
    let currTime = new Date(currDue + 'T00:00:00Z').getTime();

    // Iterate projected occurrences within the window
    let iterations = 0;
    while (currTime <= endTime && iterations < 365) {
      iterations++;
      if (currTime >= refTime) {
        const existing = dateMap.get(currDue) || [];
        existing.push(item);
        dateMap.set(currDue, existing);
      }
      currDue = calculateNextDueDate(currDue, item.frequency, item.intervalCount, item.intervalUnit);
      currTime = new Date(currDue + 'T00:00:00Z').getTime();
    }
  }

  const sortedDates = Array.from(dateMap.keys()).sort();
  return sortedDates.map((date) => {
    const list = dateMap.get(date)!;
    const totalMinor = list.reduce((sum, it) => sum + it.amountMinor, 0);
    return { date, items: list, totalMinor };
  });
}

/**
 * Detects potential recurring transactions from expense history.
 */
export function detectRecurringTransactions(
  transactions: Array<{
    merchant?: string | null;
    note?: string | null;
    amountMinor: number;
    currencyCode: string;
    occurredAt: string;
    categoryId?: string | null;
    paymentMethodId?: string | null;
  }>
): DetectedRecurringPattern[] {
  // 1. Group transactions by merchant / clean identifier
  const groups = new Map<string, Array<{
    amountMinor: number;
    currencyCode: string;
    occurredAt: string;
    categoryId?: string | null;
    paymentMethodId?: string | null;
  }>>();

  for (const tx of transactions) {
    const identifier = (tx.merchant || tx.note || '').trim().toLowerCase();
    if (!identifier || identifier.length < 3) continue;

    const existing = groups.get(identifier) || [];
    existing.push({
      amountMinor: tx.amountMinor,
      currencyCode: tx.currencyCode,
      occurredAt: tx.occurredAt.split('T')[0],
      categoryId: tx.categoryId,
      paymentMethodId: tx.paymentMethodId,
    });
    groups.set(identifier, existing);
  }

  const detected: DetectedRecurringPattern[] = [];

  // 2. Analyze each group with >= 2 transactions
  for (const [identifier, txs] of groups.entries()) {
    if (txs.length < 2) continue;

    // Sort by occurredAt ascending
    txs.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

    // Check intervals between consecutive dates
    const intervals: number[] = [];
    for (let i = 1; i < txs.length; i++) {
      const d1 = new Date(txs[i - 1].occurredAt + 'T00:00:00Z').getTime();
      const d2 = new Date(txs[i].occurredAt + 'T00:00:00Z').getTime();
      const days = Math.round((d2 - d1) / (1000 * 60 * 60 * 24));
      if (days > 0) intervals.push(days);
    }

    if (intervals.length === 0) continue;

    const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const avgAmount = Math.round(txs.reduce((sum, t) => sum + t.amountMinor, 0) / txs.length);

    // Check amount consistency (all within 10% of average)
    const amountConsistent = txs.every((t) => Math.abs(t.amountMinor - avgAmount) / avgAmount <= 0.1);
    if (!amountConsistent) continue;

    let frequency: RecurrenceFrequency | null = null;
    let confidence = 70;

    // Monthly pattern: 25 - 35 days
    if (avgInterval >= 25 && avgInterval <= 35) {
      frequency = 'monthly';
      confidence = 90;
      if (txs.every((t) => t.amountMinor === avgAmount)) {
        confidence = 95;
      }
    }
    // Weekly pattern: 6 - 8 days
    else if (avgInterval >= 6 && avgInterval <= 8) {
      frequency = 'weekly';
      confidence = 85;
      if (txs.every((t) => t.amountMinor === avgAmount)) {
        confidence = 92;
      }
    }
    // Quarterly pattern: 80 - 100 days
    else if (avgInterval >= 80 && avgInterval <= 100) {
      frequency = 'quarterly';
      confidence = 80;
    }

    if (frequency) {
      detected.push({
        merchant: capitalize(identifier),
        averageAmountMinor: avgAmount,
        currencyCode: txs[0].currencyCode || 'INR',
        frequency,
        occurrences: txs.length,
        confidence,
        detectedDates: txs.map((t) => t.occurredAt),
        suggestedCategoryId: txs[txs.length - 1].categoryId || null,
        suggestedPaymentMethodId: txs[txs.length - 1].paymentMethodId || null,
      });
    }
  }

  return detected.sort((a, b) => b.confidence - a.confidence);
}

function capitalize(str: string): string {
  return str
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
