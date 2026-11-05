# Phase 6 Architecture Specification: Recurring Expenses and Subscription Manager

## 1. Overview & Objectives

The goal of **Phase 6** is to empower users to monitor and control their recurring financial commitments across India, Ireland, and Europe. Recurring financial obligations (such as streaming platforms, utility bills, gym memberships, rent, insurance, cloud subscriptions, and mobile plans) often lead to silent financial drain when unmonitored.

Phase 6 provides:
1. **Recurring Expense Creation**: Configurable schedules for daily, weekly, monthly, quarterly, yearly, and custom intervals.
2. **Subscription Management**: Specialized tracking for services (Netflix, Spotify, iCloud, ChatGPT Plus, Prime, Broadband, Gym, Mobile recharge, etc.) with tier/plan details, payment methods, active/paused/cancelled statuses, and cancellation URLs.
3. **Payment Reminders & Financial Analytics**:
   - Monthly normalized cost calculations (e.g., yearly subscriptions converted to their true monthly financial burden).
   - Annual projected commitments.
   - Due date reminders (overdue, due today, due within next 7 days).
   - Upcoming payment calendar timeline.
4. **Recurring Transaction Pattern Detection**:
   - Heuristics analyzing past transaction records to automatically identify periodic repeat payments.
   - Non-destructive suggestion and confirmation workflow.
5. **Strict Financial Isolation**:
   - Projected/upcoming recurring payments are never recorded as actual ledger expenses until user confirmation ("Mark as Paid" or "Record Expense"), preventing balance or budget corruption.

---

## 2. Data Models & Database Schema (Migration V7)

### 2.1 Table: `recurring_expenses`

```sql
CREATE TABLE IF NOT EXISTS recurring_expenses (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  currency_code TEXT NOT NULL DEFAULT 'INR',
  category_id TEXT,
  account_id TEXT,
  payment_method_id TEXT,
  frequency TEXT NOT NULL DEFAULT 'monthly', -- 'daily', 'weekly', 'monthly', 'quarterly', 'yearly', 'custom'
  interval_count INTEGER NOT NULL DEFAULT 1,
  interval_unit TEXT DEFAULT 'month',        -- 'day', 'week', 'month', 'year'
  start_date TEXT NOT NULL,                  -- ISO YYYY-MM-DD
  next_due_date TEXT NOT NULL,               -- ISO YYYY-MM-DD
  end_date TEXT,                             -- Optional ISO YYYY-MM-DD
  is_subscription INTEGER NOT NULL DEFAULT 0, -- 1 for subscription service, 0 for generic recurring bill
  subscription_tier TEXT,                    -- e.g., 'Premium 4K', 'Family Plan'
  cancellation_url TEXT,
  reminder_days_before INTEGER NOT NULL DEFAULT 3,
  auto_record INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',     -- 'active', 'paused', 'cancelled'
  last_paid_at TEXT,                         -- ISO YYYY-MM-DD
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (category_id) REFERENCES categories (id) ON DELETE SET NULL,
  FOREIGN KEY (account_id) REFERENCES accounts (id) ON DELETE SET NULL,
  FOREIGN KEY (payment_method_id) REFERENCES payment_methods (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_recurring_status ON recurring_expenses (status);
CREATE INDEX IF NOT EXISTS idx_recurring_next_due ON recurring_expenses (next_due_date);
CREATE INDEX IF NOT EXISTS idx_recurring_subscription ON recurring_expenses (is_subscription);
```

### 2.2 Table: `recurring_logs`

Records execution history when a recurring rule creates or links a real transaction:

```sql
CREATE TABLE IF NOT EXISTS recurring_logs (
  id TEXT PRIMARY KEY,
  recurring_id TEXT NOT NULL,
  transaction_id TEXT,
  due_date TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  currency_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'confirmed', -- 'confirmed', 'skipped'
  FOREIGN KEY (recurring_id) REFERENCES recurring_expenses (id) ON DELETE CASCADE,
  FOREIGN KEY (transaction_id) REFERENCES transactions (id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_recurring_logs_recurring_id ON recurring_logs (recurring_id);
```

---

## 3. Business Logic & Calculation Engine

### 3.1 Next Due Date Calculation
Given a base date and frequency:
- `daily`: `+1 day`
- `weekly`: `+7 days`
- `monthly`: `+1 month` (safely handling month-end dates like Jan 31 -> Feb 28)
- `quarterly`: `+3 months`
- `yearly`: `+1 year`
- `custom`: `+interval_count * interval_unit`

### 3.2 Normalized Cost Calculations
- **Monthly Normalized Cost**:
  - `daily`: `amount * (365 / 12)`
  - `weekly`: `amount * (52 / 12)`
  - `monthly`: `amount * 1`
  - `quarterly`: `amount / 3`
  - `yearly`: `amount / 12`
  - `custom (days)`: `amount * (365 / 12) / interval_count`
  - `custom (weeks)`: `amount * (52 / 12) / interval_count`
  - `custom (months)`: `amount / interval_count`
  - `custom (years)`: `amount / (12 * interval_count)`
- **Annual Normalized Cost**:
  - `monthly_normalized * 12`

### 3.3 Reminder Status
For a given `today` (YYYY-MM-DD):
- `overdue`: `next_due_date < today`
- `today`: `next_due_date === today`
- `upcoming`: `next_due_date > today && next_due_date <= today + reminder_days_before`
- `scheduled`: `next_due_date > today + reminder_days_before`

### 3.4 Recurring Detection Heuristics
Analyzes transactions looking for:
1. Same `merchant` or `note` (normalized).
2. Recurring amounts within a 5% difference margin (or exact for fixed subscriptions).
3. Occurrence count >= 2.
4. Interval between occurrences roughly clustered around ~28-32 days (monthly) or ~6-8 days (weekly).
5. Confidence scoring (High >= 85%, Medium >= 70%).

---

## 4. UI Architecture & User Workflows

1. **Subscriptions & Recurring Screen (`SubscriptionsScreen`)**:
   - Header metrics: Active Subscriptions Count, Monthly Burn, Annual Commitment.
   - Filter tabs: `Active`, `Paused`, `Cancelled`, `All`.
   - Reminders Banner: Highlights overdue and due-soon items.
   - Subscription Cards: Displays logo/icon, tier, billing frequency, monthly normalized price, and next payment date.
   - Quick action to "Scan Recurring Expenses" from transaction history.
2. **Add/Edit Recurring Modal (`AddRecurringModal`)**:
   - Quick templates for popular subscriptions (Netflix, Spotify, YouTube Premium, Disney+, iCloud, ChatGPT Plus, Prime, Broadband, Gym).
   - Frequency selector: Daily, Weekly, Monthly, Quarterly, Yearly, Custom.
   - Amount, Currency, Category, Account, and Payment Method pickers.
   - Optional Subscription Tier, Cancellation URL, and Notes.
3. **Execution Workflow ("Record Expense")**:
   - Prompts confirmation with date, account, and payment method.
   - Inserts transaction into `transactions` table.
   - Inserts log into `recurring_logs`.
   - Advances `next_due_date` automatically to the subsequent cycle.

---

## 5. Phase 6 Implementation Checklist

- [ ] **Step 1: Architecture Specification** (`Docs/phase6.md`)
- [ ] **Step 2: Domain Types & Config Constants** (`src/types/recurring.ts`, `src/types/index.ts`)
- [ ] **Step 3: Database Migration V7** (`src/db/schema.ts`, `src/db/migrations.ts`)
- [ ] **Step 4: Recurring Repository** (`src/db/repositories/recurringRepository.ts`)
- [ ] **Step 5: Recurring Calculations, Projection, Detection & Unit Tests** (`src/utils/recurringCalculations.ts`, `test/recurring_subscriptions.test.ts`)
- [ ] **Step 6: Zustand Recurring Store** (`src/stores/recurringStore.ts`)
- [ ] **Step 7: UI Components for Subscriptions** (`src/components/recurring/...`)
- [ ] **Step 8: SubscriptionsScreen & AddRecurringModal** (`src/screens/SubscriptionsScreen.tsx`, `src/screens/AddRecurringModal.tsx`)
- [ ] **Step 9: Navigation & HomeScreen Reminder Integration** (`src/navigation/RootNavigator.tsx`, `src/screens/HomeScreen.tsx`)
- [ ] **Step 10: Docs & Roadmap Completion**
