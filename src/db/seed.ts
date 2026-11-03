import * as SQLite from 'expo-sqlite';

export interface SeedCategory {
  id: string;
  name: string;
  transactionType: 'expense' | 'income' | 'both';
  iconKey: string;
  colorKey: string;
  sortOrder: number;
}

export const DEFAULT_CATEGORIES: SeedCategory[] = [
  // Expense Categories
  { id: 'cat_food', name: 'Food & Dining', transactionType: 'expense', iconKey: 'Utensils', colorKey: '#F97316', sortOrder: 1 },
  { id: 'cat_groceries', name: 'Groceries', transactionType: 'expense', iconKey: 'ShoppingCart', colorKey: '#10B981', sortOrder: 2 },
  { id: 'cat_transport', name: 'Transport', transactionType: 'expense', iconKey: 'Car', colorKey: '#3B82F6', sortOrder: 3 },
  { id: 'cat_shopping', name: 'Shopping', transactionType: 'expense', iconKey: 'ShoppingBag', colorKey: '#EC4899', sortOrder: 4 },
  { id: 'cat_bills', name: 'Bills & Utilities', transactionType: 'expense', iconKey: 'Receipt', colorKey: '#EF4444', sortOrder: 5 },
  { id: 'cat_entertainment', name: 'Entertainment', transactionType: 'expense', iconKey: 'Film', colorKey: '#8B5CF6', sortOrder: 6 },
  { id: 'cat_health', name: 'Health & Medical', transactionType: 'expense', iconKey: 'HeartPulse', colorKey: '#14B8A6', sortOrder: 7 },
  { id: 'cat_education', name: 'Education', transactionType: 'expense', iconKey: 'GraduationCap', colorKey: '#6366F1', sortOrder: 8 },
  { id: 'cat_misc_expense', name: 'Miscellaneous', transactionType: 'expense', iconKey: 'MoreHorizontal', colorKey: '#64748B', sortOrder: 9 },

  // Income Categories
  { id: 'cat_salary', name: 'Salary', transactionType: 'income', iconKey: 'Briefcase', colorKey: '#10B981', sortOrder: 10 },
  { id: 'cat_freelance', name: 'Freelance & Side Gig', transactionType: 'income', iconKey: 'Laptop', colorKey: '#06B6D4', sortOrder: 11 },
  { id: 'cat_investments', name: 'Investments & Returns', transactionType: 'income', iconKey: 'TrendingUp', colorKey: '#8B5CF6', sortOrder: 12 },
  { id: 'cat_gift', name: 'Gifts & Awards', transactionType: 'income', iconKey: 'Gift', colorKey: '#EC4899', sortOrder: 13 },
  { id: 'cat_other_income', name: 'Other Income', transactionType: 'income', iconKey: 'PlusCircle', colorKey: '#64748B', sortOrder: 14 },
];

export const DEFAULT_ACCOUNTS = [
  { id: 'acc_cash', name: 'Cash in Hand', accountType: 'cash', currencyCode: 'INR', openingBalanceMinor: 0 },
  { id: 'acc_bank', name: 'Primary Bank Account', accountType: 'bank', currencyCode: 'INR', openingBalanceMinor: 0 },
];

export const DEFAULT_PAYMENT_METHODS = [
  { id: 'pm_upi', name: 'UPI (GPay / PhonePe / Paytm)', type: 'upi', iconKey: 'Smartphone', isDefault: 1 },
  { id: 'pm_cash', name: 'Cash', type: 'cash', iconKey: 'Banknote', isDefault: 0 },
  { id: 'pm_debit_card', name: 'Debit Card', type: 'card', iconKey: 'CreditCard', isDefault: 0 },
  { id: 'pm_credit_card', name: 'Credit Card', type: 'credit_card', iconKey: 'CreditCard', isDefault: 0 },
  { id: 'pm_net_banking', name: 'Net Banking', type: 'bank_transfer', iconKey: 'Building2', isDefault: 0 },
];

/**
 * Seeds default categories, accounts, and payment methods if the database is newly initialized.
 */
export async function seedInitialData(db: SQLite.SQLiteDatabase): Promise<void> {
  const existingCategories = await db.getFirstAsync<{ count: number }>(
    'SELECT count(*) as count FROM categories'
  );

  if (existingCategories && existingCategories.count > 0) {
    // Database already has categories seeded
    return;
  }

  const now = new Date().toISOString();

  // Insert default categories
  for (const cat of DEFAULT_CATEGORIES) {
    await db.runAsync(
      `INSERT OR IGNORE INTO categories (id, name, transaction_type, icon_key, color_key, is_default, is_archived, sort_order)
       VALUES (?, ?, ?, ?, ?, 1, 0, ?)`,
      [cat.id, cat.name, cat.transactionType, cat.iconKey, cat.colorKey, cat.sortOrder]
    );
  }

  // Insert default accounts
  for (const acc of DEFAULT_ACCOUNTS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO accounts (id, name, account_type, currency_code, opening_balance_minor, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [acc.id, acc.name, acc.accountType, acc.currencyCode, acc.openingBalanceMinor, now, now]
    );
  }

  // Insert default payment methods
  for (const pm of DEFAULT_PAYMENT_METHODS) {
    await db.runAsync(
      `INSERT OR IGNORE INTO payment_methods (id, name, type, icon_key, is_default)
       VALUES (?, ?, ?, ?, ?)`,
      [pm.id, pm.name, pm.type, pm.iconKey, pm.isDefault]
    );
  }
}
