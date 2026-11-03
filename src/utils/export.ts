import type { Transaction, Category, Account, Budget } from '../types';
import { toMajorUnits } from './currency.ts';
import { formatTime } from './date.ts';

export interface BackupData {
  version: number;
  exportedAt: string;
  transactions: Transaction[];
  categories: Category[];
  accounts: Account[];
  budgets: Budget[];
}

/**
 * Generates standard RFC 4180 formatted CSV string from transactions.
 */
export function exportToCSV(
  transactions: Transaction[],
  categoriesMap: Map<string, string>,
  accountsMap: Map<string, string>
): string {
  const headers = ['Date', 'Time', 'Type', 'Category', 'Amount', 'Currency', 'Account', 'Note'];
  const rows: string[] = [headers.join(',')];

  for (const tx of transactions) {
    const d = new Date(tx.occurredAt);
    const dateStr = d.toISOString().split('T')[0];
    const timeStr = formatTime(tx.occurredAt);
    const categoryName = categoriesMap.get(tx.categoryId) || 'General';
    const accountName = accountsMap.get(tx.accountId) || 'Account';
    const amountMajor = toMajorUnits(tx.amountMinor).toFixed(2);
    // Escape note if contains commas or quotes
    const escapedNote = tx.note ? `"${tx.note.replace(/"/g, '""')}"` : '""';

    rows.push(
      [
        dateStr,
        `"${timeStr}"`,
        tx.type,
        `"${categoryName}"`,
        amountMajor,
        tx.currencyCode,
        `"${accountName}"`,
        escapedNote,
      ].join(',')
    );
  }

  return rows.join('\n');
}

/**
 * Creates full JSON backup payload string.
 */
export function exportToJSON(
  transactions: Transaction[],
  categories: Category[],
  accounts: Account[],
  budgets: Budget[]
): string {
  const backup: BackupData = {
    version: 1,
    exportedAt: new Date().toISOString(),
    transactions,
    categories,
    accounts,
    budgets,
  };
  return JSON.stringify(backup, null, 2);
}

/**
 * Validates and parses JSON backup content.
 */
export function parseJSONBackup(jsonString: string): BackupData | null {
  try {
    const parsed = JSON.parse(jsonString);
    if (!parsed || typeof parsed !== 'object') return null;
    if (!Array.isArray(parsed.transactions)) return null;
    return parsed as BackupData;
  } catch {
    return null;
  }
}
