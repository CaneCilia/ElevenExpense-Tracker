import * as SQLite from 'expo-sqlite';
import { INITIAL_SCHEMA_V1, SCHEMA_V2_PURCHASE_PLANNER, SCHEMA_V3_WISHLIST } from './schema';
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
