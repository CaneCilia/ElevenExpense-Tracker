import { getDatabase } from '../connection';
import { PaymentMethod, SupportedCountry } from '@/types';

export const paymentMethodRepository = {
  /**
   * Retrieves payment methods, optionally filtered by country region or 'ALL'.
   */
  async getAll(region?: SupportedCountry | 'ALL'): Promise<PaymentMethod[]> {
    const db = await getDatabase();
    let query = `
      SELECT 
        id, 
        name, 
        type, 
        icon_key AS iconKey, 
        region, 
        is_online_supported AS isOnlineSupported, 
        is_offline_supported AS isOfflineSupported, 
        is_default AS isDefault
      FROM payment_methods
    `;
    const params: (string | number)[] = [];

    if (region && region !== 'ALL') {
      query += ` WHERE region = ? OR region = 'ALL'`;
      params.push(region);
    }

    query += ` ORDER BY is_default DESC, name ASC`;

    const rows = await db.getAllAsync<any>(query, params);
    return rows.map((r) => ({
      ...r,
      isOnlineSupported: Boolean(r.isOnlineSupported),
      isOfflineSupported: Boolean(r.isOfflineSupported),
      isDefault: Boolean(r.isDefault),
    }));
  },

  /**
   * Retrieves a single payment method by ID.
   */
  async getById(id: string): Promise<PaymentMethod | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<any>(
      `SELECT 
        id, 
        name, 
        type, 
        icon_key AS iconKey, 
        region, 
        is_online_supported AS isOnlineSupported, 
        is_offline_supported AS isOfflineSupported, 
        is_default AS isDefault
      FROM payment_methods
      WHERE id = ?`,
      [id]
    );

    if (!row) return null;
    return {
      ...row,
      isOnlineSupported: Boolean(row.isOnlineSupported),
      isOfflineSupported: Boolean(row.isOfflineSupported),
      isDefault: Boolean(row.isDefault),
    };
  },

  /**
   * Sets the given payment method as default for its region.
   */
  async setDefault(id: string, region: SupportedCountry | 'ALL' = 'ALL'): Promise<void> {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      if (region && region !== 'ALL') {
        await db.runAsync('UPDATE payment_methods SET is_default = 0 WHERE region = ? OR region = ?', [region, 'ALL']);
      } else {
        await db.runAsync('UPDATE payment_methods SET is_default = 0');
      }
      await db.runAsync('UPDATE payment_methods SET is_default = 1 WHERE id = ?', [id]);
    });
  },

  /**
   * Upserts a payment method.
   */
  async upsert(method: PaymentMethod): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      `INSERT INTO payment_methods (id, name, type, icon_key, region, is_online_supported, is_offline_supported, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         type = excluded.type,
         icon_key = excluded.icon_key,
         region = excluded.region,
         is_online_supported = excluded.is_online_supported,
         is_offline_supported = excluded.is_offline_supported,
         is_default = excluded.is_default`,
      [
        method.id,
        method.name,
        method.type,
        method.iconKey,
        method.region || 'ALL',
        method.isOnlineSupported ? 1 : 0,
        method.isOfflineSupported ? 1 : 0,
        method.isDefault ? 1 : 0,
      ]
    );
  },
};
