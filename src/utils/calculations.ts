import type { Transaction } from '../types';

/**
 * Calculates net cash flow for a period:
 * Net Cash Flow = Total Income - Total Expenses
 */
export function calculateNetCashFlow(incomeMinor: number, expenseMinor: number): number {
  return incomeMinor - expenseMinor;
}

/**
 * Calculates closing balance:
 * Closing Balance = Opening Balance + Total Income - Total Expenses
 */
export function calculateClosingBalance(
  openingBalanceMinor: number,
  incomeMinor: number,
  expenseMinor: number
): number {
  return openingBalanceMinor + incomeMinor - expenseMinor;
}

/**
 * Calculates savings rate percentage:
 * Savings Rate = ((Income - Expense) / Income) * 100
 * Clamped to 0% if expenses exceed income or income is 0.
 */
export function calculateSavingsRate(incomeMinor: number, expenseMinor: number): number {
  if (incomeMinor <= 0) return 0;
  const net = incomeMinor - expenseMinor;
  if (net <= 0) return 0;
  return Math.round((net / incomeMinor) * 100);
}

export type BudgetStatusLevel = 'safe' | 'warning' | 'exceeded';

export interface BudgetStatus {
  spentMinor: number;
  limitMinor: number;
  remainingMinor: number;
  percentageUsed: number;
  status: BudgetStatusLevel;
}

/**
 * Calculates budget usage status and warning threshold.
 * - < 80%: 'safe'
 * - 80% to 99%: 'warning'
 * - >= 100%: 'exceeded'
 */
export function calculateBudgetStatus(spentMinor: number, limitMinor: number): BudgetStatus {
  const percentageUsed = limitMinor > 0 ? (spentMinor / limitMinor) * 100 : 0;
  const remainingMinor = Math.max(0, limitMinor - spentMinor);

  let status: BudgetStatusLevel = 'safe';
  if (percentageUsed >= 100) {
    status = 'exceeded';
  } else if (percentageUsed >= 80) {
    status = 'warning';
  }

  return {
    spentMinor,
    limitMinor,
    remainingMinor,
    percentageUsed: Math.min(percentageUsed, 100),
    status,
  };
}

export interface DateGroupedTransactions {
  dateHeader: string;
  dateKey: string;
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  netMinor: number;
  transactions: Transaction[];
}

/**
 * Groups an array of transactions by local calendar date (YYYY-MM-DD),
 * ordered descending with subtotals.
 */
export function groupTransactionsByDate(
  transactions: Transaction[],
  formatDateHeaderFn?: (iso: string) => string
): DateGroupedTransactions[] {
  const groupsMap = new Map<string, Transaction[]>();
  const getHeader =
    formatDateHeaderFn ||
    ((iso: string) => {
      const d = new Date(iso);
      const now = new Date();
      if (d.toDateString() === now.toDateString()) return 'Today';
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
      return d.toLocaleDateString('en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    });

  // Sort descending by occurredAt
  const sorted = [...transactions].sort(
    (a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime()
  );

  for (const tx of sorted) {
    const d = new Date(tx.occurredAt);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

    if (!groupsMap.has(dateKey)) {
      groupsMap.set(dateKey, []);
    }
    groupsMap.get(dateKey)!.push(tx);
  }

  const result: DateGroupedTransactions[] = [];

  for (const [dateKey, txs] of groupsMap.entries()) {
    const firstIso = txs[0]?.occurredAt || new Date().toISOString();
    let totalIncome = 0;
    let totalExpense = 0;

    for (const tx of txs) {
      if (tx.type === 'income') {
        totalIncome += tx.amountMinor;
      } else if (tx.type === 'expense') {
        totalExpense += tx.amountMinor;
      }
    }

    result.push({
      dateKey,
      dateHeader: getHeader(firstIso),
      totalIncomeMinor: totalIncome,
      totalExpenseMinor: totalExpense,
      netMinor: totalIncome - totalExpense,
      transactions: txs,
    });
  }

  return result;
}

export interface CategorySummary {
  categoryId: string;
  totalMinor: number;
  percentage: number;
  count: number;
}

/**
 * Aggregates transactions by category for breakdown reports.
 */
export function calculateCategoryBreakdown(
  transactions: Transaction[],
  type: 'expense' | 'income' = 'expense'
): CategorySummary[] {
  const filtered = transactions.filter((tx) => tx.type === type);
  const totalAmount = filtered.reduce((acc, tx) => acc + tx.amountMinor, 0);

  const categoryMap = new Map<string, { total: number; count: number }>();

  for (const tx of filtered) {
    const current = categoryMap.get(tx.categoryId) || { total: 0, count: 0 };
    current.total += tx.amountMinor;
    current.count += 1;
    categoryMap.set(tx.categoryId, current);
  }

  const breakdown: CategorySummary[] = [];

  for (const [categoryId, data] of categoryMap.entries()) {
    const percentage = totalAmount > 0 ? (data.total / totalAmount) * 100 : 0;
    breakdown.push({
      categoryId,
      totalMinor: data.total,
      percentage: Math.round(percentage * 10) / 10,
      count: data.count,
    });
  }

  // Sort descending by total amount
  return breakdown.sort((a, b) => b.totalMinor - a.totalMinor);
}
