import { getDatabase } from '../connection';
import { Transaction, PaymentAnalytics, PaymentMethodBreakdown, MerchantSpendingSummary } from '@/types';

export interface TransactionFilter {
  type?: 'expense' | 'income';
  categoryId?: string;
  accountId?: string;
  paymentMethodId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  isOnline?: boolean;
  merchant?: string;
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
    if (filter.isOnline !== undefined) {
      conditions.push('is_online = ?');
      params.push(filter.isOnline ? 1 : 0);
    }
    if (filter.merchant && filter.merchant.trim().length > 0) {
      conditions.push('merchant LIKE ?');
      params.push(`%${filter.merchant.trim()}%`);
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
      conditions.push('(note LIKE ? OR merchant LIKE ?)');
      params.push(`%${filter.search.trim()}%`);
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
        merchant,
        is_online AS isOnline,
        reference_number AS referenceNumber,
        receipt_uri AS receiptUri,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM transactions
      ${whereClause}
      ORDER BY occurred_at DESC
    `;

    const rows = await db.getAllAsync<any>(sql, params);
    return rows.map((r) => ({
      ...r,
      isOnline: Boolean(r.isOnline),
    }));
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
        merchant,
        is_online AS isOnline,
        reference_number AS referenceNumber,
        receipt_uri AS receiptUri,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM transactions
      WHERE id = ?
    `;
    const record = await db.getFirstAsync<any>(sql, [id]);
    if (!record) return null;
    return {
      ...record,
      isOnline: Boolean(record.isOnline),
    };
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
        id, type, amount_minor, currency_code, original_amount_minor, original_currency, exchange_rate, category_id, account_id, payment_method_id, occurred_at, note, merchant, is_online, reference_number, receipt_uri, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        tx.merchant ?? null,
        tx.isOnline ? 1 : 0,
        tx.referenceNumber ?? null,
        tx.receiptUri ?? null,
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
      merchant: tx.merchant,
      isOnline: Boolean(tx.isOnline),
      referenceNumber: tx.referenceNumber,
      receiptUri: tx.receiptUri,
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
    if (data.merchant !== undefined) {
      fields.push('merchant = ?');
      params.push(data.merchant ?? null);
    }
    if (data.isOnline !== undefined) {
      fields.push('is_online = ?');
      params.push(data.isOnline ? 1 : 0);
    }
    if (data.referenceNumber !== undefined) {
      fields.push('reference_number = ?');
      params.push(data.referenceNumber ?? null);
    }
    if (data.receiptUri !== undefined) {
      fields.push('receipt_uri = ?');
      params.push(data.receiptUri ?? null);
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

  /**
   * Duplicate Transaction Detection:
   * Finds existing transactions matching identical referenceNumber OR
   * matching amountMinor within a 48h window.
   */
  async findPotentialDuplicates(
    amountMinor: number,
    occurredAt: string,
    merchant?: string,
    referenceNumber?: string,
    excludeTxId?: string
  ): Promise<Transaction[]> {
    const db = await getDatabase();
    const dateObj = new Date(occurredAt);
    const windowStart = new Date(dateObj.getTime() - 48 * 3600 * 1000).toISOString();
    const windowEnd = new Date(dateObj.getTime() + 48 * 3600 * 1000).toISOString();

    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (referenceNumber && referenceNumber.trim().length > 0) {
      conditions.push('(reference_number = ?)');
      params.push(referenceNumber.trim());
    }

    // Condition matching same amount within 48h
    conditions.push('(amount_minor = ? AND occurred_at BETWEEN ? AND ?)');
    params.push(amountMinor);
    params.push(windowStart);
    params.push(windowEnd);

    let whereClause = `WHERE (${conditions.join(' OR ')})`;
    if (excludeTxId) {
      whereClause += ` AND id != ?`;
      params.push(excludeTxId);
    }

    const sql = `
      SELECT 
        id, type, amount_minor AS amountMinor, currency_code AS currencyCode,
        category_id AS categoryId, account_id AS accountId, payment_method_id AS paymentMethodId,
        occurred_at AS occurredAt, note, merchant, is_online AS isOnline,
        reference_number AS referenceNumber, receipt_uri AS receiptUri,
        created_at AS createdAt, updated_at AS updatedAt
      FROM transactions
      ${whereClause}
      ORDER BY occurred_at DESC
      LIMIT 10
    `;

    const rows = await db.getAllAsync<any>(sql, params);
    return rows.map((r) => ({
      ...r,
      isOnline: Boolean(r.isOnline),
    }));
  },

  /**
   * Aggregates online vs offline spending and payment method breakdowns.
   */
  async getPaymentAnalytics(startDate?: string, endDate?: string): Promise<PaymentAnalytics> {
    const db = await getDatabase();
    const dateConditions: string[] = ["t.type = 'expense'"];
    const params: string[] = [];

    if (startDate) {
      dateConditions.push('t.occurred_at >= ?');
      params.push(startDate);
    }
    if (endDate) {
      dateConditions.push('t.occurred_at <= ?');
      params.push(endDate);
    }

    const whereClause = `WHERE ${dateConditions.join(' AND ')}`;

    // Online vs Offline Totals
    const splitSql = `
      SELECT
        COALESCE(SUM(t.amount_minor), 0) AS totalExpenseMinor,
        COALESCE(SUM(CASE WHEN t.is_online = 1 THEN t.amount_minor ELSE 0 END), 0) AS onlineExpenseMinor,
        COALESCE(SUM(CASE WHEN t.is_online = 0 THEN t.amount_minor ELSE 0 END), 0) AS offlineExpenseMinor
      FROM transactions t
      ${whereClause}
    `;
    const splitRow = await db.getFirstAsync<{
      totalExpenseMinor: number;
      onlineExpenseMinor: number;
      offlineExpenseMinor: number;
    }>(splitSql, params);

    const totalExpense = splitRow?.totalExpenseMinor || 0;
    const onlineExpense = splitRow?.onlineExpenseMinor || 0;
    const offlineExpense = splitRow?.offlineExpenseMinor || 0;
    const onlinePct = totalExpense > 0 ? Math.round((onlineExpense / totalExpense) * 100) : 0;
    const offlinePct = totalExpense > 0 ? 100 - onlinePct : 0;

    // Methods breakdown
    const methodsSql = `
      SELECT
        p.id AS paymentMethodId,
        p.name,
        p.type,
        p.icon_key AS iconKey,
        COALESCE(SUM(t.amount_minor), 0) AS amountMinor,
        COUNT(t.id) AS count
      FROM transactions t
      LEFT JOIN payment_methods p ON t.payment_method_id = p.id
      ${whereClause}
      GROUP BY p.id
      ORDER BY amountMinor DESC
    `;
    const methodRows = await db.getAllAsync<any>(methodsSql, params);
    const methods: PaymentMethodBreakdown[] = methodRows.map((r) => ({
      paymentMethodId: r.paymentMethodId || 'unknown',
      name: r.name || 'Other',
      type: r.type || 'other',
      iconKey: r.iconKey || 'CreditCard',
      amountMinor: r.amountMinor,
      count: r.count,
      percentage: totalExpense > 0 ? Math.round((r.amountMinor / totalExpense) * 100) : 0,
    }));

    // Top online & merchant summaries
    const merchantSql = `
      SELECT
        COALESCE(t.merchant, 'Unspecified Merchant') AS merchant,
        t.is_online AS isOnline,
        COALESCE(SUM(t.amount_minor), 0) AS totalMinor,
        COUNT(t.id) AS count
      FROM transactions t
      ${whereClause}
      GROUP BY t.merchant, t.is_online
      ORDER BY totalMinor DESC
      LIMIT 10
    `;
    const merchantRows = await db.getAllAsync<any>(merchantSql, params);
    const topMerchants: MerchantSpendingSummary[] = merchantRows.map((r) => ({
      merchant: r.merchant,
      totalMinor: r.totalMinor,
      count: r.count,
      isOnline: Boolean(r.isOnline),
    }));

    return {
      totalExpenseMinor: totalExpense,
      onlineExpenseMinor: onlineExpense,
      offlineExpenseMinor: offlineExpense,
      onlinePercentage: onlinePct,
      offlinePercentage: offlinePct,
      methods,
      topMerchants,
    };
  },
};
