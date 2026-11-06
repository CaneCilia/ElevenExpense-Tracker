import { getDatabase } from '../connection';
import {
  PurchaseList,
  PurchaseListItem,
  PurchaseListStatus,
  PurchaseListWithStats,
  CompletePurchaseParams,
} from '@/types';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export const purchaseListRepository = {
  /**
   * Retrieves all purchase lists, optionally filtered by status, with computed summary statistics.
   */
  async getAll(status?: PurchaseListStatus): Promise<PurchaseListWithStats[]> {
    const db = await getDatabase();
    const conditions: string[] = [];
    const params: (string | number)[] = [];

    if (status) {
      conditions.push('pl.status = ?');
      params.push(status);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT 
        pl.id,
        pl.name,
        pl.category_id AS categoryId,
        pl.budget_minor AS budgetMinor,
        pl.status,
        pl.completed_at AS completedAt,
        pl.expense_transaction_id AS expenseTransactionId,
        pl.created_at AS createdAt,
        pl.updated_at AS updatedAt,
        c.name AS categoryName,
        COUNT(pli.id) AS totalItems,
        SUM(CASE WHEN pli.is_completed = 1 THEN 1 ELSE 0 END) AS completedItems,
        COALESCE(SUM(pli.estimated_price_minor), 0) AS estimatedTotalMinor,
        COALESCE(SUM(CASE WHEN pli.actual_price_minor IS NOT NULL THEN pli.actual_price_minor ELSE 0 END), 0) AS actualTotalMinor
      FROM purchase_lists pl
      LEFT JOIN categories c ON pl.category_id = c.id
      LEFT JOIN purchase_list_items pli ON pl.id = pli.list_id
      ${whereClause}
      GROUP BY pl.id
      ORDER BY 
        CASE WHEN pl.status = 'active' THEN 0 WHEN pl.status = 'completed' THEN 1 ELSE 2 END,
        pl.created_at DESC
    `;

    const rows = await db.getAllAsync<any>(sql, params);

    return rows.map((r) => {
      const totalItems = Number(r.totalItems) || 0;
      const completedItems = Number(r.completedItems) || 0;
      const progressPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

      return {
        id: r.id,
        name: r.name,
        categoryId: r.categoryId ?? undefined,
        budgetMinor: Number(r.budgetMinor) || 0,
        status: r.status as PurchaseListStatus,
        completedAt: r.completedAt ?? undefined,
        expenseTransactionId: r.expenseTransactionId ?? undefined,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        categoryName: r.categoryName ?? undefined,
        totalItems,
        completedItems,
        estimatedTotalMinor: Number(r.estimatedTotalMinor) || 0,
        actualTotalMinor: Number(r.actualTotalMinor) || 0,
        progressPercentage,
      };
    });
  },

  /**
   * Retrieves a single purchase list with computed statistics by ID.
   */
  async getById(id: string): Promise<PurchaseListWithStats | null> {
    const db = await getDatabase();
    const sql = `
      SELECT 
        pl.id,
        pl.name,
        pl.category_id AS categoryId,
        pl.budget_minor AS budgetMinor,
        pl.status,
        pl.completed_at AS completedAt,
        pl.expense_transaction_id AS expenseTransactionId,
        pl.created_at AS createdAt,
        pl.updated_at AS updatedAt,
        c.name AS categoryName,
        COUNT(pli.id) AS totalItems,
        SUM(CASE WHEN pli.is_completed = 1 THEN 1 ELSE 0 END) AS completedItems,
        COALESCE(SUM(pli.estimated_price_minor), 0) AS estimatedTotalMinor,
        COALESCE(SUM(CASE WHEN pli.actual_price_minor IS NOT NULL THEN pli.actual_price_minor ELSE 0 END), 0) AS actualTotalMinor
      FROM purchase_lists pl
      LEFT JOIN categories c ON pl.category_id = c.id
      LEFT JOIN purchase_list_items pli ON pl.id = pli.list_id
      WHERE pl.id = ?
      GROUP BY pl.id
    `;

    const r = await db.getFirstAsync<any>(sql, [id]);
    if (!r) return null;

    const totalItems = Number(r.totalItems) || 0;
    const completedItems = Number(r.completedItems) || 0;
    const progressPercentage = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    return {
      id: r.id,
      name: r.name,
      categoryId: r.categoryId ?? undefined,
      budgetMinor: Number(r.budgetMinor) || 0,
      status: r.status as PurchaseListStatus,
      completedAt: r.completedAt ?? undefined,
      expenseTransactionId: r.expenseTransactionId ?? undefined,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      categoryName: r.categoryName ?? undefined,
      totalItems,
      completedItems,
      estimatedTotalMinor: Number(r.estimatedTotalMinor) || 0,
      actualTotalMinor: Number(r.actualTotalMinor) || 0,
      progressPercentage,
    };
  },

  /**
   * Retrieves all items belonging to a purchase list, ordered by sort order then creation.
   */
  async getItemsForList(listId: string): Promise<PurchaseListItem[]> {
    const db = await getDatabase();
    const sql = `
      SELECT 
        id,
        list_id AS listId,
        name,
        quantity,
        unit,
        estimated_price_minor AS estimatedPriceMinor,
        actual_price_minor AS actualPriceMinor,
        priority,
        category_id AS categoryId,
        notes,
        is_completed AS isCompleted,
        expense_transaction_id AS expenseTransactionId,
        sort_order AS sortOrder,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM purchase_list_items
      WHERE list_id = ?
      ORDER BY is_completed ASC, sort_order ASC, created_at ASC
    `;

    const rows = await db.getAllAsync<any>(sql, [listId]);
    return rows.map((r) => ({
      ...r,
      isCompleted: Boolean(r.isCompleted),
      quantity: Number(r.quantity),
      estimatedPriceMinor: Number(r.estimatedPriceMinor) || 0,
      actualPriceMinor: r.actualPriceMinor !== null && r.actualPriceMinor !== undefined ? Number(r.actualPriceMinor) : undefined,
    }));
  },

  /**
   * Creates a new purchase list.
   */
  async createList(list: Omit<PurchaseList, 'createdAt' | 'updatedAt'>): Promise<PurchaseList> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const status = list.status || 'active';

    await db.runAsync(
      `INSERT INTO purchase_lists (
        id, name, category_id, budget_minor, status, completed_at, expense_transaction_id, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        list.id,
        list.name.trim(),
        list.categoryId ?? null,
        list.budgetMinor || 0,
        status,
        list.completedAt ?? null,
        list.expenseTransactionId ?? null,
        now,
        now,
      ]
    );

    return {
      ...list,
      name: list.name.trim(),
      budgetMinor: list.budgetMinor || 0,
      status,
      createdAt: now,
      updatedAt: now,
    };
  },

  /**
   * Updates purchase list properties.
   */
  async updateList(
    id: string,
    updates: Partial<Pick<PurchaseList, 'name' | 'categoryId' | 'budgetMinor' | 'status' | 'completedAt' | 'expenseTransactionId'>>
  ): Promise<void> {
    const db = await getDatabase();
    const setClauses: string[] = ['updated_at = ?'];
    const params: (string | number | null)[] = [new Date().toISOString()];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      params.push(updates.name.trim());
    }
    if (updates.categoryId !== undefined) {
      setClauses.push('category_id = ?');
      params.push(updates.categoryId ?? null);
    }
    if (updates.budgetMinor !== undefined) {
      setClauses.push('budget_minor = ?');
      params.push(updates.budgetMinor);
    }
    if (updates.status !== undefined) {
      setClauses.push('status = ?');
      params.push(updates.status);
    }
    if (updates.completedAt !== undefined) {
      setClauses.push('completed_at = ?');
      params.push(updates.completedAt ?? null);
    }
    if (updates.expenseTransactionId !== undefined) {
      setClauses.push('expense_transaction_id = ?');
      params.push(updates.expenseTransactionId ?? null);
    }

    params.push(id);
    await db.runAsync(`UPDATE purchase_lists SET ${setClauses.join(', ')} WHERE id = ?`, params);
  },

  /**
   * Deletes a purchase list and all associated items (via foreign key CASCADE).
   */
  async deleteList(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM purchase_lists WHERE id = ?', [id]);
  },

  /**
   * Duplicates an existing purchase list and all its items with reset completion status.
   */
  async duplicateList(id: string, newName?: string): Promise<PurchaseList> {
    const db = await getDatabase();
    const original = await this.getById(id);
    if (!original) {
      throw new Error(`Purchase list with ID ${id} not found`);
    }

    const items = await this.getItemsForList(id);
    const newListId = generateId();
    const now = new Date().toISOString();
    const clonedName = newName || `${original.name} (Copy)`;

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO purchase_lists (
          id, name, category_id, budget_minor, status, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'active', ?, ?)`,
        [newListId, clonedName, original.categoryId ?? null, original.budgetMinor, now, now]
      );

      for (const item of items) {
        const newItemId = generateId();
        await db.runAsync(
          `INSERT INTO purchase_list_items (
            id, list_id, name, quantity, unit, estimated_price_minor, priority, category_id, notes, is_completed, sort_order, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
          [
            newItemId,
            newListId,
            item.name,
            item.quantity,
            item.unit,
            item.estimatedPriceMinor,
            item.priority,
            item.categoryId ?? null,
            item.notes ?? null,
            item.sortOrder,
            now,
            now,
          ]
        );
      }
    });

    return {
      id: newListId,
      name: clonedName,
      categoryId: original.categoryId,
      budgetMinor: original.budgetMinor,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    };
  },

  /**
   * Adds an item to a purchase list.
   */
  async addItem(item: Omit<PurchaseListItem, 'createdAt' | 'updatedAt'>): Promise<PurchaseListItem> {
    const db = await getDatabase();
    const now = new Date().toISOString();

    await db.runAsync(
      `INSERT INTO purchase_list_items (
        id, list_id, name, quantity, unit, estimated_price_minor, actual_price_minor, priority, category_id, notes, is_completed, expense_transaction_id, sort_order, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        item.listId,
        item.name.trim(),
        item.quantity,
        item.unit.trim() || 'pcs',
        item.estimatedPriceMinor || 0,
        item.actualPriceMinor ?? null,
        item.priority || 'important',
        item.categoryId ?? null,
        item.notes ?? null,
        item.isCompleted ? 1 : 0,
        item.expenseTransactionId ?? null,
        item.sortOrder || 0,
        now,
        now,
      ]
    );

    return {
      ...item,
      name: item.name.trim(),
      unit: item.unit.trim() || 'pcs',
      createdAt: now,
      updatedAt: now,
    };
  },

  /**
   * Updates an existing checklist item.
   */
  async updateItem(
    id: string,
    updates: Partial<Pick<PurchaseListItem, 'name' | 'quantity' | 'unit' | 'estimatedPriceMinor' | 'actualPriceMinor' | 'priority' | 'categoryId' | 'notes' | 'isCompleted' | 'expenseTransactionId' | 'sortOrder'>>
  ): Promise<void> {
    const db = await getDatabase();
    const setClauses: string[] = ['updated_at = ?'];
    const params: (string | number | null)[] = [new Date().toISOString()];

    if (updates.name !== undefined) {
      setClauses.push('name = ?');
      params.push(updates.name.trim());
    }
    if (updates.quantity !== undefined) {
      setClauses.push('quantity = ?');
      params.push(updates.quantity);
    }
    if (updates.unit !== undefined) {
      setClauses.push('unit = ?');
      params.push(updates.unit.trim());
    }
    if (updates.estimatedPriceMinor !== undefined) {
      setClauses.push('estimated_price_minor = ?');
      params.push(updates.estimatedPriceMinor);
    }
    if (updates.actualPriceMinor !== undefined) {
      setClauses.push('actual_price_minor = ?');
      params.push(updates.actualPriceMinor ?? null);
    }
    if (updates.priority !== undefined) {
      setClauses.push('priority = ?');
      params.push(updates.priority);
    }
    if (updates.categoryId !== undefined) {
      setClauses.push('category_id = ?');
      params.push(updates.categoryId ?? null);
    }
    if (updates.notes !== undefined) {
      setClauses.push('notes = ?');
      params.push(updates.notes ?? null);
    }
    if (updates.isCompleted !== undefined) {
      setClauses.push('is_completed = ?');
      params.push(updates.isCompleted ? 1 : 0);
    }
    if (updates.expenseTransactionId !== undefined) {
      setClauses.push('expense_transaction_id = ?');
      params.push(updates.expenseTransactionId ?? null);
    }
    if (updates.sortOrder !== undefined) {
      setClauses.push('sort_order = ?');
      params.push(updates.sortOrder);
    }

    params.push(id);
    await db.runAsync(`UPDATE purchase_list_items SET ${setClauses.join(', ')} WHERE id = ?`, params);
  },

  /**
   * Toggles item completion status quickly.
   */
  async toggleItemCompletion(id: string, isCompleted: boolean): Promise<void> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    await db.runAsync(
      'UPDATE purchase_list_items SET is_completed = ?, updated_at = ? WHERE id = ?',
      [isCompleted ? 1 : 0, now, id]
    );
  },

  /**
   * Deletes a checklist item.
   */
  async deleteItem(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM purchase_list_items WHERE id = ?', [id]);
  },

  /**
   * Completes purchase and converts to actual expenses.
   * Enforces duplicate prevention and updates list status atomically.
   */
  async completePurchaseAndConvert(params: CompletePurchaseParams): Promise<{ transactionIds: string[] }> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const transactionDate = params.date || now;

    const list = await this.getById(params.listId);
    if (!list) {
      throw new Error(`Purchase list with ID ${params.listId} not found`);
    }

    if (list.status === 'completed' || list.expenseTransactionId) {
      throw new Error('This purchase list has already been converted to expenses.');
    }

    const items = await this.getItemsForList(params.listId);
    const itemPriceMap = new Map(params.itemPrices.map((p) => [p.itemId, p]));
    const transactionIds: string[] = [];

    // Identify items to convert
    const includedItems = items.filter((item) => {
      const priceEntry = itemPriceMap.get(item.id);
      return priceEntry ? priceEntry.isIncluded : item.isCompleted;
    });

    if (includedItems.length === 0) {
      throw new Error('At least one purchased item must be selected to record expenses.');
    }

    await db.withTransactionAsync(async () => {
      // 1. Update item prices and completion state
      for (const item of items) {
        const priceEntry = itemPriceMap.get(item.id);
        if (priceEntry && priceEntry.isIncluded) {
          await db.runAsync(
            'UPDATE purchase_list_items SET actual_price_minor = ?, is_completed = 1, updated_at = ? WHERE id = ?',
            [priceEntry.actualPriceMinor, now, item.id]
          );
        }
      }

      // Resolve safe verified category, account, payment method, and currency
      const validCategories = await db.getAllAsync<{ id: string }>(
        "SELECT id FROM categories WHERE transaction_type IN ('expense', 'both')"
      );
      const fallbackCategoryId =
        validCategories.find((c) => c.id === 'cat_shopping')?.id ||
        validCategories.find((c) => c.id === 'cat_groceries')?.id ||
        validCategories[0]?.id ||
        'cat_shopping';

      const resolveCategory = (candidateId?: string | null) => {
        if (candidateId && validCategories.some((c) => c.id === candidateId)) {
          return candidateId;
        }
        return fallbackCategoryId;
      };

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

      if (params.mode === 'single') {
        // Option A: Single consolidated transaction
        const totalAmountMinor = includedItems.reduce((sum, item) => {
          const priceEntry = itemPriceMap.get(item.id);
          const price = priceEntry ? priceEntry.actualPriceMinor : (item.actualPriceMinor || item.estimatedPriceMinor);
          return sum + (price || 0);
        }, 0);

        if (totalAmountMinor <= 0) {
          throw new Error('Total actual purchase amount must be greater than zero.');
        }

        const txId = generateId();
        const primaryCategoryId = resolveCategory(list.categoryId);
        const note = params.note?.trim() || `Shopping list: ${list.name} (${includedItems.length} items)`;

        await db.runAsync(
          `INSERT INTO transactions (
            id, type, amount_minor, currency_code, category_id, account_id, payment_method_id, occurred_at, note, created_at, updated_at
          ) VALUES (?, 'expense', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            txId,
            totalAmountMinor,
            safeCurrency,
            primaryCategoryId,
            safeAccountId,
            safePaymentMethodId,
            transactionDate,
            note,
            now,
            now,
          ]
        );

        transactionIds.push(txId);

        // Update list status and link transaction
        await db.runAsync(
          'UPDATE purchase_lists SET status = ?, completed_at = ?, expense_transaction_id = ?, updated_at = ? WHERE id = ?',
          ['completed', transactionDate, txId, now, list.id]
        );
      } else {
        // Option B: Item-level transactions
        for (const item of includedItems) {
          const priceEntry = itemPriceMap.get(item.id);
          const price = priceEntry ? priceEntry.actualPriceMinor : (item.actualPriceMinor || item.estimatedPriceMinor);
          if (price && price > 0) {
            const txId = generateId();
            const itemCategoryId = resolveCategory(item.categoryId || list.categoryId);
            const itemNote = `${item.name} (${item.quantity} ${item.unit}) [${list.name}]`;

            await db.runAsync(
              `INSERT INTO transactions (
                id, type, amount_minor, currency_code, category_id, account_id, payment_method_id, occurred_at, note, created_at, updated_at
              ) VALUES (?, 'expense', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                txId,
                price,
                safeCurrency,
                itemCategoryId,
                safeAccountId,
                safePaymentMethodId,
                transactionDate,
                itemNote,
                now,
                now,
              ]
            );

            await db.runAsync(
              'UPDATE purchase_list_items SET expense_transaction_id = ?, updated_at = ? WHERE id = ?',
              [txId, now, item.id]
            );

            transactionIds.push(txId);
          }
        }

        // Update list status
        await db.runAsync(
          'UPDATE purchase_lists SET status = ?, completed_at = ?, updated_at = ? WHERE id = ?',
          ['completed', transactionDate, now, list.id]
        );
      }
    });

    return { transactionIds };
  },
};
