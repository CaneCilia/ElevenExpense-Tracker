import { getDatabase } from '../connection';
import {
  WishlistItem,
  WishlistStatus,
  WishlistPriority,
  WishlistInsights,
  ConvertWishlistToExpenseParams,
} from '@/types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export const wishlistRepository = {
  /**
   * Retrieves all wishlist items with optional status and priority filters.
   */
  async getAll(status?: WishlistStatus, priority?: WishlistPriority): Promise<WishlistItem[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status) {
      conditions.push('w.status = ?');
      params.push(status);
    }

    if (priority) {
      conditions.push('w.priority = ?');
      params.push(priority);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT 
        w.id,
        w.name,
        w.description,
        w.estimated_price_minor AS estimatedPriceMinor,
        w.saved_amount_minor AS savedAmountMinor,
        w.priority,
        w.target_date AS targetDate,
        w.category_id AS categoryId,
        w.product_url AS productUrl,
        w.status,
        w.purchased_at AS purchasedAt,
        w.actual_price_minor AS actualPriceMinor,
        w.expense_transaction_id AS expenseTransactionId,
        w.created_at AS createdAt,
        w.updated_at AS updatedAt,
        c.name AS categoryName
      FROM wishlist_items w
      LEFT JOIN categories c ON w.category_id = c.id
      ${whereClause}
      ORDER BY 
        CASE WHEN w.status = 'active' THEN 0 WHEN w.status = 'purchased' THEN 1 ELSE 2 END,
        CASE w.priority 
          WHEN 'essential' THEN 1 
          WHEN 'important' THEN 2 
          WHEN 'optional' THEN 3 
          ELSE 4 
        END,
        CASE WHEN w.target_date IS NOT NULL THEN 0 ELSE 1 END,
        w.target_date ASC,
        w.created_at DESC
    `;

    const rows = await db.getAllAsync<any>(sql, params);
    return rows.map((r) => ({
      ...r,
      estimatedPriceMinor: Number(r.estimatedPriceMinor) || 0,
      savedAmountMinor: Number(r.savedAmountMinor) || 0,
      actualPriceMinor: r.actualPriceMinor !== null && r.actualPriceMinor !== undefined ? Number(r.actualPriceMinor) : undefined,
      description: r.description ?? undefined,
      targetDate: r.targetDate ?? undefined,
      categoryId: r.categoryId ?? undefined,
      categoryName: r.categoryName ?? undefined,
      productUrl: r.productUrl ?? undefined,
      purchasedAt: r.purchasedAt ?? undefined,
      expenseTransactionId: r.expenseTransactionId ?? undefined,
    }));
  },

  /**
   * Retrieves a single wishlist item by ID.
   */
  async getById(id: string): Promise<WishlistItem | null> {
    const db = await getDatabase();
    const sql = `
      SELECT 
        w.id,
        w.name,
        w.description,
        w.estimated_price_minor AS estimatedPriceMinor,
        w.saved_amount_minor AS savedAmountMinor,
        w.priority,
        w.target_date AS targetDate,
        w.category_id AS categoryId,
        w.product_url AS productUrl,
        w.status,
        w.purchased_at AS purchasedAt,
        w.actual_price_minor AS actualPriceMinor,
        w.expense_transaction_id AS expenseTransactionId,
        w.created_at AS createdAt,
        w.updated_at AS updatedAt,
        c.name AS categoryName
      FROM wishlist_items w
      LEFT JOIN categories c ON w.category_id = c.id
      WHERE w.id = ?
    `;

    const r = await db.getFirstAsync<any>(sql, [id]);
    if (!r) return null;

    return {
      ...r,
      estimatedPriceMinor: Number(r.estimatedPriceMinor) || 0,
      savedAmountMinor: Number(r.savedAmountMinor) || 0,
      actualPriceMinor: r.actualPriceMinor !== null && r.actualPriceMinor !== undefined ? Number(r.actualPriceMinor) : undefined,
      description: r.description ?? undefined,
      targetDate: r.targetDate ?? undefined,
      categoryId: r.categoryId ?? undefined,
      categoryName: r.categoryName ?? undefined,
      productUrl: r.productUrl ?? undefined,
      purchasedAt: r.purchasedAt ?? undefined,
      expenseTransactionId: r.expenseTransactionId ?? undefined,
    };
  },

  /**
   * Inserts a new wishlist item.
   */
  async create(item: Omit<WishlistItem, 'createdAt' | 'updatedAt'>): Promise<WishlistItem> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const status = item.status || 'active';

    await db.runAsync(
      `INSERT INTO wishlist_items (
        id, name, description, estimated_price_minor, saved_amount_minor, priority, target_date, category_id, product_url, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.name.trim(),
        item.description?.trim() || null,
        item.estimatedPriceMinor || 0,
        item.savedAmountMinor || 0,
        item.priority || 'important',
        item.targetDate || null,
        item.categoryId || null,
        item.productUrl?.trim() || null,
        status,
        now,
        now,
      ]
    );

    return {
      ...item,
      name: item.name.trim(),
      description: item.description?.trim(),
      status,
      createdAt: now,
      updatedAt: now,
    };
  },

  /**
   * Updates an existing wishlist item.
   */
  async update(
    id: string,
    updates: Partial<Pick<WishlistItem, 'name' | 'description' | 'estimatedPriceMinor' | 'savedAmountMinor' | 'priority' | 'targetDate' | 'categoryId' | 'productUrl' | 'status' | 'purchasedAt' | 'actualPriceMinor' | 'expenseTransactionId'>>
  ): Promise<void> {
    const db = await getDatabase();
    const setClauses: string[] = ['updated_at = ?'];
    const params: (string | number | null)[] = [new Date().toISOString()];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      params.push(updates.name.trim());
    }
    if (updates.description !== undefined) {
      setClauses.push('description = ?');
      params.push(updates.description?.trim() || null);
    }
    if (updates.estimatedPriceMinor !== undefined) {
      setClauses.push('estimated_price_minor = ?');
      params.push(updates.estimatedPriceMinor);
    }
    if (updates.savedAmountMinor !== undefined) {
      setClauses.push('saved_amount_minor = ?');
      params.push(updates.savedAmountMinor);
    }
    if (updates.priority !== undefined) {
      setClauses.push('priority = ?');
      params.push(updates.priority);
    }
    if (updates.targetDate !== undefined) {
      setClauses.push('target_date = ?');
      params.push(updates.targetDate || null);
    }
    if (updates.categoryId !== undefined) {
      setClauses.push('category_id = ?');
      params.push(updates.categoryId || null);
    }
    if (updates.productUrl !== undefined) {
      setClauses.push('product_url = ?');
      params.push(updates.productUrl?.trim() || null);
    }
    if (updates.status !== undefined) {
      setClauses.push('status = ?');
      params.push(updates.status);
    }
    if (updates.purchasedAt !== undefined) {
      setClauses.push('purchased_at = ?');
      params.push(updates.purchasedAt || null);
    }
    if (updates.actualPriceMinor !== undefined) {
      setClauses.push('actual_price_minor = ?');
      params.push(updates.actualPriceMinor ?? null);
    }
    if (updates.expenseTransactionId !== undefined) {
      setClauses.push('expense_transaction_id = ?');
      params.push(updates.expenseTransactionId || null);
    }

    params.push(id);
    await db.runAsync(`UPDATE wishlist_items SET ${setClauses.join(', ')} WHERE id = ?`, params);
  },

  /**
   * Allocates or adjusts savings towards a wishlist target.
   */
  async allocateSavings(id: string, amountToAddMinor: number): Promise<number> {
    const db = await getDatabase();
    const item = await this.getById(id);
    if (!item) {
      throw new Error(`Wishlist item with ID ${id} not found`);
    }

    const currentSaved = item.savedAmountMinor || 0;
    const newSaved = Math.max(0, currentSaved + amountToAddMinor);
    const now = new Date().toISOString();

    await db.runAsync(
      'UPDATE wishlist_items SET saved_amount_minor = ?, updated_at = ? WHERE id = ?',
      [newSaved, now, id]
    );

    return newSaved;
  },

  /**
   * Deletes a wishlist item.
   */
  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM wishlist_items WHERE id = ?', [id]);
  },

  /**
   * Converts a wishlist item into a confirmed ledger expense transaction.
   * Atomically marks item as purchased and links transaction to prevent duplicate conversion.
   */
  async convertWishlistToExpense(params: ConvertWishlistToExpenseParams): Promise<{ transactionId: string }> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const transactionDate = params.date || now;

    const item = await this.getById(params.itemId);
    if (!item) {
      throw new Error(`Wishlist item with ID ${params.itemId} not found`);
    }

    if (item.status === 'purchased' || item.expenseTransactionId) {
      throw new Error('This wishlist item has already been converted to an expense.');
    }

    if (params.actualPriceMinor <= 0) {
      throw new Error('Actual purchase price must be greater than zero.');
    }

    // Resolve safe verified category, account, payment method, and currency
    const validCategories = await db.getAllAsync<{ id: string }>(
      "SELECT id FROM categories WHERE transaction_type IN ('expense', 'both')"
    );
    const fallbackCategoryId =
      validCategories.find((c) => c.id === 'cat_shopping')?.id ||
      validCategories[0]?.id ||
      'cat_shopping';

    const candidateCatId = params.categoryId || item.categoryId;
    const resolvedCategoryId =
      candidateCatId && validCategories.some((c) => c.id === candidateCatId)
        ? candidateCatId
        : fallbackCategoryId;

    const validAccounts = await db.getAllAsync<{ id: string }>(
      'SELECT id FROM accounts WHERE is_archived = 0'
    );
    const safeAccountId =
      validAccounts.some((a) => a.id === params.accountId)
        ? params.accountId
        : validAccounts[0]?.id || params.accountId;

    const validPms = await db.getAllAsync<{ id: string }>('SELECT id FROM payment_methods');
    const safePaymentMethodId =
      validPms.some((p) => p.id === params.paymentMethodId)
        ? params.paymentMethodId
        : validPms[0]?.id || params.paymentMethodId;

    const prefRow = await db.getFirstAsync<{ value: string }>(
      "SELECT value FROM user_preferences WHERE key = 'base_currency'"
    );
    const safeCurrency = prefRow?.value || 'INR';

    const txId = generateId();
    const note = params.note?.trim() || `Wishlist purchase: ${item.name}`;

    await db.withTransactionAsync(async () => {
      // 1. Insert transaction into core ledger
      await db.runAsync(
        `INSERT INTO transactions (
          id, type, amount_minor, currency_code, category_id, account_id, payment_method_id, occurred_at, note, created_at, updated_at
        ) VALUES (?, 'expense', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          txId,
          params.actualPriceMinor,
          safeCurrency,
          resolvedCategoryId,
          safeAccountId,
          safePaymentMethodId,
          transactionDate,
          note,
          now,
          now,
        ]
      );

      // 2. Mark wishlist item as purchased and link transaction ID
      await db.runAsync(
        `UPDATE wishlist_items 
         SET status = 'purchased', 
             actual_price_minor = ?, 
             purchased_at = ?, 
             expense_transaction_id = ?, 
             updated_at = ? 
         WHERE id = ?`,
        [params.actualPriceMinor, transactionDate, txId, now, item.id]
      );
    });

    return { transactionId: txId };
  },

  /**
   * Computes holistic analytics and insight metrics for the user's wishlist.
   */
  async getInsights(): Promise<WishlistInsights> {
    const items = await this.getAll();
    const totalItems = items.length;
    const active = items.filter((i) => i.status === 'active');
    const purchased = items.filter((i) => i.status === 'purchased');

    const totalWishlistValueMinor = active.reduce((sum, i) => sum + i.estimatedPriceMinor, 0);
    const totalSavedAmountMinor = active.reduce((sum, i) => sum + (i.savedAmountMinor || 0), 0);
    const overallFundingPercentage =
      totalWishlistValueMinor > 0
        ? Math.min(100, Math.round((totalSavedAmountMinor / totalWishlistValueMinor) * 100))
        : 0;

    const essentialItemsCount = active.filter((i) => i.priority === 'essential').length;

    // Upcoming within next 30 days
    const now = new Date();
    const thirtyDaysAhead = new Date();
    thirtyDaysAhead.setDate(thirtyDaysAhead.getDate() + 30);

    const upcoming = active.filter((i) => {
      if (!i.targetDate) return false;
      const d = new Date(i.targetDate);
      return !isNaN(d.getTime()) && d >= now && d <= thirtyDaysAhead;
    });

    const upcomingPurchasesCount = upcoming.length;

    // Required savings: unfulfilled portion across all active items
    const remainingUnsavedMinor = Math.max(0, totalWishlistValueMinor - totalSavedAmountMinor);
    // Estimated monthly requirement across a standard 6-month planning horizon or remaining target dates
    const monthlySavingsRequiredMinor = Math.round(remainingUnsavedMinor / 6);

    return {
      totalItems,
      activeItems: active.length,
      purchasedItems: purchased.length,
      totalWishlistValueMinor,
      totalSavedAmountMinor,
      overallFundingPercentage,
      essentialItemsCount,
      upcomingPurchasesCount,
      monthlySavingsRequiredMinor,
    };
  },
};
