import { getDatabase } from '../connection';
import {
  RecurringExpense,
  CreateRecurringInput,
  UpdateRecurringInput,
  RecurringLog,
  RecurringStatus,
  RecurrenceFrequency,
  IntervalUnit,
} from '@/types';

function generateId(prefix: string = 'rec'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export const recurringRepository = {
  /**
   * Retrieves all recurring expenses matching optional filters.
   */
  async getAll(filters?: { status?: RecurringStatus; isSubscription?: boolean }): Promise<RecurringExpense[]> {
    const db = await getDatabase();
    let query = `
      SELECT 
        id,
        name,
        amount_minor AS amountMinor,
        currency_code AS currencyCode,
        category_id AS categoryId,
        account_id AS accountId,
        payment_method_id AS paymentMethodId,
        frequency,
        interval_count AS intervalCount,
        interval_unit AS intervalUnit,
        start_date AS startDate,
        next_due_date AS nextDueDate,
        end_date AS endDate,
        is_subscription AS isSubscription,
        subscription_tier AS subscriptionTier,
        cancellation_url AS cancellationUrl,
        reminder_days_before AS reminderDaysBefore,
        auto_record AS autoRecord,
        status,
        last_paid_at AS lastPaidAt,
        notes,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM recurring_expenses
      WHERE 1=1
    `;
    const params: any[] = [];

    if (filters?.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }
    if (filters?.isSubscription !== undefined) {
      query += ' AND is_subscription = ?';
      params.push(filters.isSubscription ? 1 : 0);
    }

    query += ' ORDER BY next_due_date ASC, name ASC';

    const rows = await db.getAllAsync<any>(query, params);
    return rows.map(mapRowToRecurringExpense);
  },

  /**
   * Retrieves a single recurring expense by ID.
   */
  async getById(id: string): Promise<RecurringExpense | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT 
        id,
        name,
        amount_minor AS amountMinor,
        currency_code AS currencyCode,
        category_id AS categoryId,
        account_id AS accountId,
        payment_method_id AS paymentMethodId,
        frequency,
        interval_count AS intervalCount,
        interval_unit AS intervalUnit,
        start_date AS startDate,
        next_due_date AS nextDueDate,
        end_date AS endDate,
        is_subscription AS isSubscription,
        subscription_tier AS subscriptionTier,
        cancellation_url AS cancellationUrl,
        reminder_days_before AS reminderDaysBefore,
        auto_record AS autoRecord,
        status,
        last_paid_at AS lastPaidAt,
        notes,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM recurring_expenses
      WHERE id = ?`,
      [id]
    );

    return row ? mapRowToRecurringExpense(row) : null;
  },

  /**
   * Creates a new recurring expense or subscription.
   */
  async create(input: CreateRecurringInput): Promise<RecurringExpense> {
    const db = await getDatabase();
    const id = generateId('rec');
    const now = new Date().toISOString();
    const nextDueDate = input.nextDueDate || input.startDate;

    await db.runAsync(
      `INSERT INTO recurring_expenses (
        id, name, amount_minor, currency_code, category_id, account_id, payment_method_id,
        frequency, interval_count, interval_unit, start_date, next_due_date, end_date,
        is_subscription, subscription_tier, cancellation_url, reminder_days_before,
        auto_record, status, notes, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?)`,
      [
        id,
        input.name.trim(),
        input.amountMinor,
        input.currencyCode || 'INR',
        input.categoryId || null,
        input.accountId || null,
        input.paymentMethodId || null,
        input.frequency,
        input.intervalCount || 1,
        input.intervalUnit || 'month',
        input.startDate,
        nextDueDate,
        input.endDate || null,
        input.isSubscription ? 1 : 0,
        input.subscriptionTier?.trim() || null,
        input.cancellationUrl?.trim() || null,
        input.reminderDaysBefore ?? 3,
        input.autoRecord ? 1 : 0,
        input.notes?.trim() || null,
        now,
        now,
      ]
    );

    return (await this.getById(id))!;
  },

  /**
   * Updates an existing recurring expense.
   */
  async update(id: string, input: UpdateRecurringInput): Promise<RecurringExpense | null> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const fields: string[] = ['updated_at = ?'];
    const params: any[] = [now];

    if (input.name !== undefined) {
      fields.push('name = ?');
      params.push(input.name.trim());
    }
    if (input.amountMinor !== undefined) {
      fields.push('amount_minor = ?');
      params.push(input.amountMinor);
    }
    if (input.currencyCode !== undefined) {
      fields.push('currency_code = ?');
      params.push(input.currencyCode);
    }
    if (input.categoryId !== undefined) {
      fields.push('category_id = ?');
      params.push(input.categoryId || null);
    }
    if (input.accountId !== undefined) {
      fields.push('account_id = ?');
      params.push(input.accountId || null);
    }
    if (input.paymentMethodId !== undefined) {
      fields.push('payment_method_id = ?');
      params.push(input.paymentMethodId || null);
    }
    if (input.frequency !== undefined) {
      fields.push('frequency = ?');
      params.push(input.frequency);
    }
    if (input.intervalCount !== undefined) {
      fields.push('interval_count = ?');
      params.push(input.intervalCount);
    }
    if (input.intervalUnit !== undefined) {
      fields.push('interval_unit = ?');
      params.push(input.intervalUnit);
    }
    if (input.startDate !== undefined) {
      fields.push('start_date = ?');
      params.push(input.startDate);
    }
    if (input.nextDueDate !== undefined) {
      fields.push('next_due_date = ?');
      params.push(input.nextDueDate);
    }
    if (input.endDate !== undefined) {
      fields.push('end_date = ?');
      params.push(input.endDate || null);
    }
    if (input.isSubscription !== undefined) {
      fields.push('is_subscription = ?');
      params.push(input.isSubscription ? 1 : 0);
    }
    if (input.subscriptionTier !== undefined) {
      fields.push('subscription_tier = ?');
      params.push(input.subscriptionTier?.trim() || null);
    }
    if (input.cancellationUrl !== undefined) {
      fields.push('cancellation_url = ?');
      params.push(input.cancellationUrl?.trim() || null);
    }
    if (input.reminderDaysBefore !== undefined) {
      fields.push('reminder_days_before = ?');
      params.push(input.reminderDaysBefore);
    }
    if (input.autoRecord !== undefined) {
      fields.push('auto_record = ?');
      params.push(input.autoRecord ? 1 : 0);
    }
    if (input.status !== undefined) {
      fields.push('status = ?');
      params.push(input.status);
    }
    if (input.lastPaidAt !== undefined) {
      fields.push('last_paid_at = ?');
      params.push(input.lastPaidAt || null);
    }
    if (input.notes !== undefined) {
      fields.push('notes = ?');
      params.push(input.notes?.trim() || null);
    }

    params.push(id);
    await db.runAsync(`UPDATE recurring_expenses SET ${fields.join(', ')} WHERE id = ?`, params);

    return this.getById(id);
  },

  /**
   * Sets status for recurring expense (active, paused, cancelled).
   */
  async setStatus(id: string, status: RecurringStatus): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      'UPDATE recurring_expenses SET status = ?, updated_at = ? WHERE id = ?',
      [status, now, id]
    );
  },

  /**
   * Records a confirmed occurrence payment and schedules the subsequent nextDueDate.
   */
  async recordPayment(
    recurringId: string,
    options: {
      transactionId?: string;
      dueDate: string;
      amountMinor: number;
      currencyCode: string;
      nextDueDate: string;
    }
  ): Promise<RecurringLog> {
    const db = await getDatabase();
    const logId = generateId('reclog');
    const now = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      // 1. Insert into recurring_logs
      await db.runAsync(
        `INSERT INTO recurring_logs (id, recurring_id, transaction_id, due_date, recorded_at, amount_minor, currency_code, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
        [
          logId,
          recurringId,
          options.transactionId || null,
          options.dueDate,
          now,
          options.amountMinor,
          options.currencyCode,
        ]
      );

      // 2. Update recurring_expenses next_due_date and last_paid_at
      await db.runAsync(
        `UPDATE recurring_expenses
         SET next_due_date = ?, last_paid_at = ?, updated_at = ?
         WHERE id = ?`,
        [options.nextDueDate, options.dueDate, now, recurringId]
      );
    });

    return {
      id: logId,
      recurringId,
      transactionId: options.transactionId || null,
      dueDate: options.dueDate,
      recordedAt: now,
      amountMinor: options.amountMinor,
      currencyCode: options.currencyCode,
      status: 'confirmed',
    };
  },

  /**
   * Retrieves execution history logs for a recurring item.
   */
  async getLogs(recurringId: string): Promise<RecurringLog[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT 
        id,
        recurring_id AS recurringId,
        transaction_id AS transactionId,
        due_date AS dueDate,
        recorded_at AS recordedAt,
        amount_minor AS amountMinor,
        currency_code AS currencyCode,
        status
      FROM recurring_logs
      WHERE recurring_id = ?
      ORDER BY recorded_at DESC`,
      [recurringId]
    );

    return rows.map((r) => ({
      id: r.id,
      recurringId: r.recurringId,
      transactionId: r.transactionId ?? null,
      dueDate: r.dueDate,
      recordedAt: r.recordedAt,
      amountMinor: r.amountMinor,
      currencyCode: r.currencyCode,
      status: r.status,
    }));
  },

  /**
   * Deletes a recurring expense and cascading logs.
   */
  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM recurring_expenses WHERE id = ?', [id]);
  },
};

function mapRowToRecurringExpense(r: any): RecurringExpense {
  return {
    id: r.id,
    name: r.name,
    amountMinor: r.amountMinor,
    currencyCode: r.currencyCode,
    categoryId: r.categoryId ?? null,
    accountId: r.accountId ?? null,
    paymentMethodId: r.paymentMethodId ?? null,
    frequency: (r.frequency as RecurrenceFrequency) || 'monthly',
    intervalCount: r.intervalCount ?? 1,
    intervalUnit: (r.intervalUnit as IntervalUnit) || 'month',
    startDate: r.startDate,
    nextDueDate: r.nextDueDate,
    endDate: r.endDate ?? null,
    isSubscription: Boolean(r.isSubscription),
    subscriptionTier: r.subscriptionTier ?? null,
    cancellationUrl: r.cancellationUrl ?? null,
    reminderDaysBefore: r.reminderDaysBefore ?? 3,
    autoRecord: Boolean(r.autoRecord),
    status: (r.status as RecurringStatus) || 'active',
    lastPaidAt: r.lastPaidAt ?? null,
    notes: r.notes ?? null,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}
