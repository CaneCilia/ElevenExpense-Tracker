/**
 * SQLite Database Schema Definitions
 */

export const INITIAL_SCHEMA_V1 = `
  CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY,
    applied_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    account_type TEXT NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'INR',
    opening_balance_minor INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    transaction_type TEXT NOT NULL,
    icon_key TEXT NOT NULL,
    color_key TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0,
    is_archived INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS payment_methods (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    icon_key TEXT NOT NULL,
    is_default INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    type TEXT NOT NULL,
    amount_minor INTEGER NOT NULL,
    currency_code TEXT NOT NULL DEFAULT 'INR',
    category_id TEXT NOT NULL,
    account_id TEXT NOT NULL,
    payment_method_id TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE RESTRICT,
    FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE RESTRICT
  );

  CREATE INDEX IF NOT EXISTS idx_transactions_occurred_at ON transactions (occurred_at DESC);
  CREATE INDEX IF NOT EXISTS idx_transactions_category_id ON transactions (category_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_account_id ON transactions (account_id);
  CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions (type);

  CREATE TABLE IF NOT EXISTS budgets (
    id TEXT PRIMARY KEY,
    category_id TEXT,
    period TEXT NOT NULL DEFAULT 'monthly',
    limit_minor INTEGER NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_budgets_dates ON budgets (start_date, end_date);

  CREATE TABLE IF NOT EXISTS transfers (
    id TEXT PRIMARY KEY,
    source_account_id TEXT NOT NULL,
    destination_account_id TEXT NOT NULL,
    amount_minor INTEGER NOT NULL,
    occurred_at TEXT NOT NULL,
    note TEXT,
    created_at TEXT NOT NULL,
    FOREIGN KEY (source_account_id) REFERENCES accounts (id) ON DELETE RESTRICT,
    FOREIGN KEY (destination_account_id) REFERENCES accounts (id) ON DELETE RESTRICT
  );
`;

export const SCHEMA_V2_PURCHASE_PLANNER = `
  CREATE TABLE IF NOT EXISTS purchase_lists (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category_id TEXT,
    budget_minor INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active',
    completed_at TEXT,
    expense_transaction_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
    FOREIGN KEY (expense_transaction_id) REFERENCES transactions (id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_purchase_lists_status ON purchase_lists (status);
  CREATE INDEX IF NOT EXISTS idx_purchase_lists_created_at ON purchase_lists (created_at DESC);

  CREATE TABLE IF NOT EXISTS purchase_list_items (
    id TEXT PRIMARY KEY,
    list_id TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity REAL NOT NULL DEFAULT 1,
    unit TEXT NOT NULL DEFAULT 'pcs',
    estimated_price_minor INTEGER NOT NULL DEFAULT 0,
    actual_price_minor INTEGER,
    priority TEXT NOT NULL DEFAULT 'important',
    category_id TEXT,
    notes TEXT,
    is_completed INTEGER NOT NULL DEFAULT 0,
    expense_transaction_id TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (list_id) REFERENCES purchase_lists (id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
    FOREIGN KEY (expense_transaction_id) REFERENCES transactions (id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_purchase_list_items_list_id ON purchase_list_items (list_id);
  CREATE INDEX IF NOT EXISTS idx_purchase_list_items_completed ON purchase_list_items (is_completed);
`;

export const SCHEMA_V3_WISHLIST = `
  CREATE TABLE IF NOT EXISTS wishlist_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    estimated_price_minor INTEGER NOT NULL DEFAULT 0,
    saved_amount_minor INTEGER NOT NULL DEFAULT 0,
    priority TEXT NOT NULL DEFAULT 'important',
    target_date TEXT,
    category_id TEXT,
    product_url TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    purchased_at TEXT,
    actual_price_minor INTEGER,
    expense_transaction_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
    FOREIGN KEY (expense_transaction_id) REFERENCES transactions (id) ON DELETE SET NULL
  );

  CREATE INDEX IF NOT EXISTS idx_wishlist_items_status ON wishlist_items (status);
  CREATE INDEX IF NOT EXISTS idx_wishlist_items_priority ON wishlist_items (priority);
  CREATE INDEX IF NOT EXISTS idx_wishlist_items_target_date ON wishlist_items (target_date);
`;



export const SCHEMA_V4_MULTI_CURRENCY = `
  CREATE TABLE IF NOT EXISTS exchange_rates (
    base_currency TEXT NOT NULL,
    target_currency TEXT NOT NULL,
    rate REAL NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (base_currency, target_currency)
  );

  CREATE TABLE IF NOT EXISTS user_preferences (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

export const SCHEMA_V5_PAYMENT_TRACKING = `
  CREATE INDEX IF NOT EXISTS idx_transactions_merchant ON transactions (merchant);
  CREATE INDEX IF NOT EXISTS idx_transactions_is_online ON transactions (is_online);
`;

export const SCHEMA_V6_BUDGET_PLANNER = `
  CREATE TABLE IF NOT EXISTS budget_alerts (
    id TEXT PRIMARY KEY,
    budget_id TEXT NOT NULL,
    threshold INTEGER NOT NULL,
    triggered_at TEXT NOT NULL,
    is_acknowledged INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (budget_id) REFERENCES budgets (id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_budget_alerts_budget_id ON budget_alerts (budget_id);
  CREATE INDEX IF NOT EXISTS idx_budgets_period ON budgets (period);
`;


