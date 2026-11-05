import * as SQLite from 'expo-sqlite';
import {
  INITIAL_SCHEMA_V1,
  SCHEMA_V2_PURCHASE_PLANNER,
  SCHEMA_V3_WISHLIST,
  SCHEMA_V4_MULTI_CURRENCY,
  SCHEMA_V5_PAYMENT_TRACKING,
  SCHEMA_V6_BUDGET_PLANNER,
  SCHEMA_V7_RECURRING,
} from './schema';
import { seedInitialData } from './seed';

interface Migration {
  version: number;
  up: (db: SQLite.SQLiteDatabase) => Promise<void>;
}

const MIGRATIONS: Migration[] = [
  {
    version: 1,
    up: async (db) => {
      await db.execAsync(INITIAL_SCHEMA_V1);
      await seedInitialData(db);
    },
  },
  {
    version: 2,
    up: async (db) => {
      await db.execAsync(SCHEMA_V2_PURCHASE_PLANNER);
    },
  },
  {
    version: 3,
    up: async (db) => {
      await db.execAsync(SCHEMA_V3_WISHLIST);
    },
  },
  {
    version: 4,
    up: async (db) => {
      await db.execAsync(SCHEMA_V4_MULTI_CURRENCY);

      // Add multi-currency columns to transactions if not already present
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN original_amount_minor INTEGER;');
      } catch (_) {}
      try {
        await db.runAsync("ALTER TABLE transactions ADD COLUMN original_currency TEXT DEFAULT 'INR';");
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN exchange_rate REAL DEFAULT 1.0;');
      } catch (_) {}

      // Seed baseline exchange rates across INR, EUR, GBP, USD
      const now = new Date().toISOString();
      const initialRates: [string, string, number][] = [
        ['INR', 'INR', 1.0],
        ['INR', 'EUR', 0.011],
        ['INR', 'GBP', 0.0095],
        ['INR', 'USD', 0.012],
        ['EUR', 'INR', 90.5],
        ['EUR', 'EUR', 1.0],
        ['EUR', 'GBP', 0.86],
        ['EUR', 'USD', 1.08],
        ['GBP', 'INR', 105.2],
        ['GBP', 'EUR', 1.16],
        ['GBP', 'GBP', 1.0],
        ['GBP', 'USD', 1.26],
        ['USD', 'INR', 83.75],
        ['USD', 'EUR', 0.925],
        ['USD', 'GBP', 0.79],
        ['USD', 'USD', 1.0],
      ];

      for (const [base, target, rate] of initialRates) {
        await db.runAsync(
          'INSERT OR REPLACE INTO exchange_rates (base_currency, target_currency, rate, updated_at) VALUES (?, ?, ?, ?)',
          [base, target, rate, now]
        );
      }

      // Default user regional preferences
      await db.runAsync(
        "INSERT OR IGNORE INTO user_preferences (key, value, updated_at) VALUES ('country', 'IN', ?)",
        [now]
      );
      await db.runAsync(
        "INSERT OR IGNORE INTO user_preferences (key, value, updated_at) VALUES ('base_currency', 'INR', ?)",
        [now]
      );
      await db.runAsync(
        "INSERT OR IGNORE INTO user_preferences (key, value, updated_at) VALUES ('date_format', 'DD/MM/YYYY', ?)",
        [now]
      );
      await db.runAsync(
        "INSERT OR IGNORE INTO user_preferences (key, value, updated_at) VALUES ('number_format', 'indian', ?)",
        [now]
      );
    },
  },
  {
    version: 5,
    up: async (db) => {
      // Add Phase 4 transaction columns: merchant, is_online, reference_number, receipt_uri
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN merchant TEXT;');
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN is_online INTEGER NOT NULL DEFAULT 0;');
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN reference_number TEXT;');
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE transactions ADD COLUMN receipt_uri TEXT;');
      } catch (_) {}

      // Add Phase 4 payment_methods columns
      try {
        await db.runAsync("ALTER TABLE payment_methods ADD COLUMN region TEXT DEFAULT 'ALL';");
      } catch (_) {}
      try {
        await db.runAsync("ALTER TABLE payment_methods ADD COLUMN channel TEXT DEFAULT 'other';");
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE payment_methods ADD COLUMN is_online_supported INTEGER DEFAULT 1;');
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE payment_methods ADD COLUMN is_offline_supported INTEGER DEFAULT 1;');
      } catch (_) {}

      await db.execAsync(SCHEMA_V5_PAYMENT_TRACKING);

      // Seed & enrich regional payment methods for India & Europe
      const regionalMethods = [
        // India payment methods
        { id: 'pm_upi', name: 'UPI (GPay / PhonePe / Paytm)', channel: 'upi', icon: 'Smartphone', region: 'IN', online: 1, offline: 1, isDefault: 1 },
        { id: 'pm_upi_qr', name: 'UPI QR Code Scan', channel: 'upi_qr', icon: 'QrCode', region: 'IN', online: 0, offline: 1, isDefault: 0 },
        { id: 'pm_in_debit_card', name: 'Debit Card (RuPay/Visa/MC)', channel: 'debit_card', icon: 'CreditCard', region: 'IN', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_in_credit_card', name: 'Credit Card', channel: 'credit_card', icon: 'CreditCard', region: 'IN', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_in_net_banking', name: 'Net Banking', channel: 'net_banking', icon: 'Building2', region: 'IN', online: 1, offline: 0, isDefault: 0 },
        { id: 'pm_in_wallet', name: 'Mobile Wallet (Paytm/Amazon)', channel: 'wallet', icon: 'Wallet', region: 'IN', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_in_cash', name: 'Cash', channel: 'cash', icon: 'Banknote', region: 'IN', online: 0, offline: 1, isDefault: 0 },

        // Ireland / Europe payment methods
        { id: 'pm_eu_debit_card', name: 'Debit Card (Visa / Mastercard)', channel: 'debit_card', icon: 'CreditCard', region: 'IE', online: 1, offline: 1, isDefault: 1 },
        { id: 'pm_eu_credit_card', name: 'Credit Card', channel: 'credit_card', icon: 'CreditCard', region: 'IE', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_apple_pay', name: 'Apple Pay', channel: 'apple_pay', icon: 'Smartphone', region: 'IE', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_google_pay', name: 'Google Pay', channel: 'google_pay', icon: 'Smartphone', region: 'IE', online: 1, offline: 1, isDefault: 0 },
        { id: 'pm_sepa_credit', name: 'SEPA Credit Transfer', channel: 'sepa_credit', icon: 'Building2', region: 'IE', online: 1, offline: 0, isDefault: 0 },
        { id: 'pm_sepa_debit', name: 'SEPA Direct Debit', channel: 'sepa_debit', icon: 'Building2', region: 'IE', online: 1, offline: 0, isDefault: 0 },
        { id: 'pm_eu_cash', name: 'Cash (EUR)', channel: 'cash', icon: 'Banknote', region: 'IE', online: 0, offline: 1, isDefault: 0 },
      ];

      for (const m of regionalMethods) {
        await db.runAsync(
          `INSERT INTO payment_methods (id, name, type, icon_key, is_default, region, channel, is_online_supported, is_offline_supported)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             name = excluded.name,
             type = excluded.type,
             icon_key = excluded.icon_key,
             region = excluded.region,
             channel = excluded.channel,
             is_online_supported = excluded.is_online_supported,
             is_offline_supported = excluded.is_offline_supported;`,
          [m.id, m.name, m.channel, m.icon, m.isDefault, m.region, m.channel, m.online, m.offline]
        );
      }
    },
  },
  {
    version: 6,
    up: async (db) => {
      // Add Phase 5 Smart Budget Planner columns
      try {
        await db.runAsync('ALTER TABLE budgets ADD COLUMN name TEXT;');
      } catch (_) {}
      try {
        await db.runAsync("ALTER TABLE budgets ADD COLUMN alert_thresholds TEXT DEFAULT '50,75,90,100';");
      } catch (_) {}
      try {
        await db.runAsync('ALTER TABLE budgets ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;');
      } catch (_) {}

      await db.execAsync(SCHEMA_V6_BUDGET_PLANNER);
    },
  },
  {
    version: 7,
    up: async (db) => {
      // Add Phase 6 Recurring Expenses and Subscriptions
      await db.execAsync(SCHEMA_V7_RECURRING);
    },
  },
];

/**
 * Runs versioned SQLite database migrations.
 */
export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  // Ensure schema_migrations table exists
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = await db.getAllAsync<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version ASC'
  );
  const appliedVersions = new Set(appliedRows.map((r) => r.version));

  for (const migration of MIGRATIONS) {
    if (!appliedVersions.has(migration.version)) {
      await db.withTransactionAsync(async () => {
        await migration.up(db);
        await db.runAsync(
          'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
          [migration.version, new Date().toISOString()]
        );
      });
    }
  }
}
