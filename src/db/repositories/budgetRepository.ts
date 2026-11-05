import { getDatabase } from '../connection';
import { Budget, BudgetPeriod, BudgetNotification } from '@/types';

export const budgetRepository = {
  async getAll(): Promise<Budget[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT 
        id, 
        name,
        category_id AS categoryId, 
        period, 
        limit_minor AS limitMinor, 
        start_date AS startDate, 
        end_date AS endDate,
        alert_thresholds AS alertThresholdsStr,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
       FROM budgets
       WHERE is_active = 1
       ORDER BY created_at DESC`
    );

    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      categoryId: r.categoryId ?? undefined,
      period: (r.period as BudgetPeriod) || 'monthly',
      limitMinor: r.limitMinor,
      startDate: r.startDate,
      endDate: r.endDate,
      alertThresholds: r.alertThresholdsStr
        ? r.alertThresholdsStr.split(',').map((n: string) => parseInt(n.trim(), 10)).filter((n: number) => !isNaN(n))
        : [50, 75, 90, 100],
      isActive: Boolean(r.isActive),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    }));
  },

  async getById(id: string): Promise<Budget | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT 
        id, 
        name,
        category_id AS categoryId, 
        period, 
        limit_minor AS limitMinor, 
        start_date AS startDate, 
        end_date AS endDate,
        alert_thresholds AS alertThresholdsStr,
        is_active AS isActive,
        created_at AS createdAt,
        updated_at AS updatedAt
       FROM budgets
       WHERE id = ?`,
      [id]
    );

    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      categoryId: row.categoryId ?? undefined,
      period: (row.period as BudgetPeriod) || 'monthly',
      limitMinor: row.limitMinor,
      startDate: row.startDate,
      endDate: row.endDate,
      alertThresholds: row.alertThresholdsStr
        ? row.alertThresholdsStr.split(',').map((n: string) => parseInt(n.trim(), 10)).filter((n: number) => !isNaN(n))
        : [50, 75, 90, 100],
      isActive: Boolean(row.isActive),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    };
  },

  async upsert(budget: Budget): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const thresholdsStr = budget.alertThresholds && budget.alertThresholds.length > 0
      ? budget.alertThresholds.join(',')
      : '50,75,90,100';

    await db.runAsync(
      `INSERT INTO budgets (
        id, name, category_id, period, limit_minor, start_date, end_date, alert_thresholds, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        name = excluded.name,
        category_id = excluded.category_id,
        period = excluded.period,
        limit_minor = excluded.limit_minor,
        start_date = excluded.start_date,
        end_date = excluded.end_date,
        alert_thresholds = excluded.alert_thresholds,
        is_active = excluded.is_active,
        updated_at = excluded.updated_at`,
      [
        budget.id,
        budget.name ?? null,
        budget.categoryId ?? null,
        budget.period || 'monthly',
        budget.limitMinor,
        budget.startDate,
        budget.endDate,
        thresholdsStr,
        budget.isActive !== false ? 1 : 0,
        budget.createdAt || now,
        now,
      ]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
  },

  async recordAlert(budgetId: string, threshold: number): Promise<void> {
    const db = await getDatabase();
    const id = `alert_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO budget_alerts (id, budget_id, threshold, triggered_at, is_acknowledged)
       VALUES (?, ?, ?, ?, 0)`,
      [id, budgetId, threshold, now]
    );
  },

  async getAlerts(budgetId?: string): Promise<BudgetNotification[]> {
    const db = await getDatabase();
    let query = `
      SELECT 
        id, 
        budget_id AS budgetId, 
        threshold, 
        triggered_at AS triggeredAt, 
        is_acknowledged AS isAcknowledged
      FROM budget_alerts
    `;
    const params: string[] = [];

    if (budgetId) {
      query += ` WHERE budget_id = ?`;
      params.push(budgetId);
    }
    query += ` ORDER BY triggered_at DESC`;

    const rows = await db.getAllAsync<any>(query, params);
    return rows.map((r) => ({
      ...r,
      isAcknowledged: Boolean(r.isAcknowledged),
    }));
  },

  async acknowledgeAlert(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('UPDATE budget_alerts SET is_acknowledged = 1 WHERE id = ?', [id]);
  },
};
