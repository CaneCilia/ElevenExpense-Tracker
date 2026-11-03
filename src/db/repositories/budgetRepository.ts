import { getDatabase } from '../connection';
import { Budget } from '@/types';

export const budgetRepository = {
  async getAll(): Promise<Budget[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT 
        id, 
        category_id AS categoryId, 
        period, 
        limit_minor AS limitMinor, 
        start_date AS startDate, 
        end_date AS endDate 
       FROM budgets`
    );
    return rows;
  },

  async upsert(budget: Budget): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT INTO budgets (id, category_id, period, limit_minor, start_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         limit_minor = excluded.limit_minor,
         start_date = excluded.start_date,
         end_date = excluded.end_date,
         updated_at = excluded.updated_at`,
      [
        budget.id,
        budget.categoryId ?? null,
        budget.period,
        budget.limitMinor,
        budget.startDate,
        budget.endDate,
        now,
        now,
      ]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM budgets WHERE id = ?', [id]);
  },
};
