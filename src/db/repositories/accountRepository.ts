import { getDatabase } from '../connection';
import { Account, PaymentMethod } from '@/types';
import { paymentMethodRepository } from './paymentMethodRepository';

export interface PaymentMethodItem extends PaymentMethod {}

export const accountRepository = {
  async getAll(): Promise<Account[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      `SELECT 
        id, 
        name, 
        account_type AS accountType, 
        currency_code AS currencyCode, 
        opening_balance_minor AS openingBalanceMinor, 
        is_archived AS isArchived 
       FROM accounts 
       WHERE is_archived = 0 
       ORDER BY name ASC`
    );
    return rows.map((r) => ({
      ...r,
      isArchived: Boolean(r.isArchived),
    }));
  },

  async getById(id: string): Promise<Account | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT 
        id, 
        name, 
        account_type AS accountType, 
        currency_code AS currencyCode, 
        opening_balance_minor AS openingBalanceMinor, 
        is_archived AS isArchived 
       FROM accounts 
       WHERE id = ?`,
      [id]
    );
    if (!row) return null;
    return {
      ...row,
      isArchived: Boolean(row.isArchived),
    };
  },

  async getPaymentMethods(): Promise<PaymentMethodItem[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<any>(
      'SELECT id, name, type, icon_key AS iconKey, is_default AS isDefault FROM payment_methods ORDER BY is_default DESC, name ASC'
    );
    return rows.map((r) => ({
      ...r,
      isDefault: Boolean(r.isDefault),
    }));
  },
};
