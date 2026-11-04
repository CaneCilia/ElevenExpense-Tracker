import { getDatabase } from '../connection';
import { Transaction } from '@/types';

export interface TransactionFilter {
  type?: 'expense' | 'income';
  categoryId?: string;
  accountId?: string;
  paymentMethodId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface TransactionSummary {
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  netMinor: number;
}

export const transactionRepository = {
  /**
   * Retrieves transactions based on optional filters, ordered by occurredAt DESC.
   */
  async getTransactions(filter: TransactionFilter = {}): Promise<Transaction[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (filter.type) {
      conditions.push('type = ?');
      params.push(filter.type);
    }
    if (filter.categoryId) {
      conditions.push('category_id = ?');
      params.push(filter.categoryId);
    }
    if (filter.accountId) {
      conditions.push('account_id = ?');
      params.push(filter.accountId);
    }
    if (filter.paymentMethodId) {
      conditions.push('payment_method_id = ?');
      params.push(filter.paymentMethodId);
    }
    if (filter.startDate) {
      conditions.push('occurred_at >= ?');
      params.push(filter.startDate);
    }
    if (filter.endDate) {
      conditions.push('occurred_at <= ?');
      params.push(filter.endDate);
    }
    if (filter.search && filter.search.trim().length > 0) {
      conditions.push('(note LIKE ?)');
      params.push(`%${filter.search.trim()}%`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT 
        id,
        type,
        amount_minor AS amountMinor,
        currency_code AS currencyCode,
        original_amount_minor AS originalAmountMinor,
        original_currency AS originalCurrency,
        exchange_rate AS exchangeRate,
        category_id AS categoryId,
        account_id AS accountId,
        payment_method_id AS paymentMethodId,
        occurred_at AS occurredAt,
        note,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM transactions
      ${whereClause}
      ORDER BY occurred_at DESC
    `;

    return await db.getAllAsync<Transaction>(sql, params);
  },

  /**
   * Retrieves a single transaction by ID.
   */
  async getById(id: string): Promise<Transaction | null> {
    const db = await getDatabase();
    const sql = `
      SELECT 
        id,
        type,
        amount_minor AS amountMinor,
        currency_code AS currencyCode,
        original_amount_minor AS originalAmountMinor,
        original_currency AS originalCurrency,
        exchange_rate AS exchangeRate,
        category_id AS categoryId,
        account_id AS accountId,
        payment_method_id AS paymentMethodId,
        occurred_at AS occurredAt,
        note,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM transactions
      WHERE id = ?
    `;
    const record = await db.getFirstAsync<Transaction>(sql, [id]);
    return record ?? null;
  },

  /**
   * Inserts a new transaction.
   */
  async create(tx: Omit<Transaction, 'createdAt' | 'updatedAt'> & { createdAt?: string; updatedAt?: string }): Promise<Transaction> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const createdAt = tx.createdAt || now;
    const updatedAt = tx.updatedAt || now;

    await db.runAsync(
      `INSERT INTO transactions (
        id, type, amount_minor, currency_code, original_amount_minor, original_currency, exchange_rate, category_id, account_id, payment_method_id, occurred_at, note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tx.id,
        tx.type,
        tx.amountMinor,
        tx.currencyCode || 'INR',
        tx.originalAmountMinor ?? null,
        tx.originalCurrency ?? null,
        tx.exchangeRate ?? null,
        tx.categoryId,
        tx.accountId,
        tx.paymentMethodId,
        tx.occurredAt,
        tx.note ?? null,
        createdAt,
        updatedAt,
      ]
    );

    return {
      id: tx.id,
      type: tx.type,
      amountMinor: tx.amountMinor,
      currencyCode: tx.currencyCode || 'INR',
      originalAmountMinor: tx.originalAmountMinor,
      originalCurrency: tx.originalCurrency,
      exchangeRate: tx.exchangeRate,
      categoryId: tx.categoryId,
      accountId: tx.accountId,
      paymentMethodId: tx.paymentMethodId,
      occurredAt: tx.occurredAt,
      note: tx.note,
      createdAt,
      updatedAt,
    };
  },

  /**
   * Updates an existing transaction.
   */
  async update(id: string, data: Partial<Transaction>): Promise<void> {
    const db = await getDatabase();
    const fields: string[] = [];
    const params: (string | number | null)[] = [];

    if (data.type !== undefined) {
      fields.push('type = ?');
      params.push(data.type);
    }
    if (data.amountMinor !== undefined) {
      fields.push('amount_minor = ?');
      params.push(data.amountMinor);
    }
    if (data.currencyCode !== undefined) {
      fields.push('currency_code = ?');
      params.push(data.currencyCode);
    }
    if (data.originalAmountMinor !== undefined) {
      fields.push('original_amount_minor = ?');
      params.push(data.originalAmountMinor);
    }
    if (data.originalCurrency !== undefined) {
      fields.push('original_currency = ?');
      params.push(data.originalCurrency);
    }
    if (data.exchangeRate !== undefined) {
      fields.push('exchange_rate = ?');
      params.push(data.exchangeRate);
    }
    if (data.categoryId !== undefined) {
      fields.push('category_id = ?');
      params.push(data.categoryId);
    }
    if (data.accountId !== undefined) {
      fields.push('account_id = ?');
      params.push(data.accountId);
    }
    if (data.paymentMethodId !== undefined) {
      fields.push('payment_method_id = ?');
      params.push(data.paymentMethodId);
    }
    if (data.occurredAt !== undefined) {
      fields.push('occurred_at = ?');
      params.push(data.occurredAt);
    }
    if (data.note !== undefined) {
      fields.push('note = ?');
      params.push(data.note ?? null);
    }

    fields.push('updated_at = ?');
    params.push(new Date().toISOString());

    params.push(id);
    await db.runAsync(
      `UPDATE transactions SET ${fields.join(', ')} WHERE id = ?`,
      params
    );
  },

  /**
   * Deletes a transaction by ID.
   */
  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM transactions WHERE id = ?', [id]);
  },

  /**
   * Aggregates total income and expense for a given date window.
   */
  async getSummary(startDate?: string, endDate?: string): Promise<TransactionSummary> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: string[] = [];

    if (startDate) {
      conditions.push('occurred_at >= ?');
      params.push(startDate);
    }
    if (endDate) {
      conditions.push('occurred_at <= ?');
      params.push(endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `
      SELECT
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount_minor ELSE 0 END), 0) AS totalIncomeMinor,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount_minor ELSE 0 END), 0) AS totalExpenseMinor
      FROM transactions
      ${whereClause}
    `;

    const row = await db.getFirstAsync<{ totalIncomeMinor: number; totalExpenseMinor: number }>(sql, params);
    const totalIncomeMinor = row?.totalIncomeMinor || 0;
    const totalExpenseMinor = row?.totalExpenseMinor || 0;

    return {
      totalIncomeMinor,
      totalExpenseMinor,
      netMinor: totalIncomeMinor - totalExpenseMinor,
    };
  },
};
