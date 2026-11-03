import * as SQLite from 'expo-sqlite';

let dbInstance: SQLite.SQLiteDatabase | null = null;

export const DB_NAME = 'expensetracker.db';

/**
 * Opens or returns the cached SQLite database instance with WAL mode and foreign keys enabled.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync(DB_NAME);
    // Enable Write-Ahead Logging for concurrency & foreign keys for data integrity
    await dbInstance.execAsync(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;
    `);
  }
  return dbInstance;
}
