import * as SQLite from 'expo-sqlite';
import {
  INITIAL_SCHEMA_V1,
  SCHEMA_V2_PURCHASE_PLANNER,
  SCHEMA_V3_WISHLIST,
  SCHEMA_V4_MULTI_CURRENCY,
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
