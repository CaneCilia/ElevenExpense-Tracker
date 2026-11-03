import { getDatabase } from '../connection';
import { Category } from '@/types';

export const categoryRepository = {
  /**
   * Retrieves all categories, optionally filtered by transaction type (expense/income).
   */
  async getAll(transactionType?: 'expense' | 'income'): Promise<Category[]> {
    const db = await getDatabase();
    let sql = 'SELECT id, name, transaction_type AS transactionType, icon_key AS iconKey, color_key AS colorKey, is_default AS isDefault, is_archived AS isArchived, sort_order AS sortOrder FROM categories WHERE is_archived = 0';
    const params: string[] = [];

    if (transactionType) {
      sql += ' AND (transaction_type = ? OR transaction_type = "both")';
      params.push(transactionType);
    }

    sql += ' ORDER BY sort_order ASC, name ASC';
    const rows = await db.getAllAsync<any>(sql, params);
    return rows.map((r) => ({
      ...r,
      isDefault: Boolean(r.isDefault),
      isArchived: Boolean(r.isArchived),
    }));
  },

  async getById(id: string): Promise<Category | null> {
    const db = await getDatabase();
    const sql = 'SELECT id, name, transaction_type AS transactionType, icon_key AS iconKey, color_key AS colorKey, is_default AS isDefault, is_archived AS isArchived, sort_order AS sortOrder FROM categories WHERE id = ?';
    const row = await db.getFirstAsync<any>(sql, [id]);
    if (!row) return null;
    return {
      ...row,
      isDefault: Boolean(row.isDefault),
      isArchived: Boolean(row.isArchived),
    };
  },

  async create(cat: Category): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO categories (id, name, transaction_type, icon_key, color_key, is_default, is_archived, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cat.id,
        cat.name,
        cat.transactionType,
        cat.iconKey,
        cat.colorKey,
        cat.isDefault ? 1 : 0,
        cat.isArchived ? 1 : 0,
        cat.sortOrder ?? 0,
      ]
    );
  },

  async update(id: string, data: Partial<Category>): Promise<void> {
    const db = await getDatabase();
    const fields: string[] = [];
    const params: any[] = [];

    if (data.name !== undefined) {
      fields.push('name = ?');
      params.push(data.name);
    }
    if (data.iconKey !== undefined) {
      fields.push('icon_key = ?');
      params.push(data.iconKey);
    }
    if (data.colorKey !== undefined) {
      fields.push('color_key = ?');
      params.push(data.colorKey);
    }
    if (data.isArchived !== undefined) {
      fields.push('is_archived = ?');
      params.push(data.isArchived ? 1 : 0);
    }

    if (fields.length === 0) return;

    params.push(id);
    await db.runAsync(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, params);
  },
};
