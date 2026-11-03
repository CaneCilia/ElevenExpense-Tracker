import { getDatabase } from './connection';
import { runMigrations } from './migrations';

/**
 * Initializes the SQLite database and executes all outstanding migrations and seeds.
 */
export async function initDatabase() {
  const db = await getDatabase();
  await runMigrations(db);
  return db;
}

export * from './connection';
export * from './schema';
export * from './seed';
export * from './migrations';
