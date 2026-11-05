# Phase 5: Smart Budget Planner — Architecture & Execution Plan

Based on [Product Enhancement Roadmap.md](file:///D:/GitDesk/ExpenseTracker/Docs/Product%20Enhancement%20Roadmap.md), this document establishes the architecture, database schema, multi-period budget model, purchase list budget integration rules, configurable alert thresholds, and implementation checklist for **Phase 5**.

---

## 1. Objectives & Budgeting Philosophy

The Smart Budget Planner enables users to control spending proactively before purchases occur and review variances retrospectively after purchases are made:

1. **Multi-Period Budgets**: Daily, Weekly, Monthly, and Custom date ranges.
2. **Category-Specific & Overall Budgets**: Granular limits for Groceries, Dining, Shopping, Utilities, etc.
3. **Pre-Shopping Integration**: Evaluates active purchase lists against remaining category budgets, warning users of potential budget overruns *before* they spend money.
4. **Post-Shopping Reconciliation**: Compares estimated shopping costs with actual confirmed checkout totals and updates remaining category balances.
5. **Configurable Alert Thresholds**: Multi-tier notifications at 50%, 75%, 90%, and 100%+ (exceeded).

---

## 2. Core Domain Models

### 2.1 Budget Model
```typescript
export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'custom';

export type BudgetTierLevel = 'safe' | 'caution' | 'warning' | 'exceeded';

export interface Budget {
  id: string;
  name?: string;
  categoryId?: string; // undefined/null = overall budget
  period: BudgetPeriod;
  limitMinor: number;
  startDate: string;   // ISO 8601 string
  endDate: string;     // ISO 8601 string
  alertThresholds?: number[]; // e.g. [50, 75, 90, 100]
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}
```

### 2.2 Budget Status & Analytics
```typescript
export interface BudgetEvaluation {
  budget: Budget;
  spentMinor: number;
  remainingMinor: number;
  percentageUsed: number;
  tier: BudgetTierLevel;
  isExceeded: boolean;
  triggeredAlert?: number; // 50, 75, 90, 100
}

export interface PurchaseBudgetImpact {
  categoryId?: string;
  categoryName: string;
  categoryLimitMinor: number;
  currentSpentMinor: number;
  availableBeforePurchaseMinor: number;
  estimatedPurchaseMinor: number;
  projectedRemainingMinor: number;
  willOverrun: boolean;
  projectedOverrunMinor: number;
}
```

---

## 3. Pre-Shopping and Post-Shopping Integration

- **Before Shopping**:
  When a user opens a purchase list, the app retrieves the budget for that list's category. It computes:
  $$\text{Available Budget} = \text{Category Limit} - \text{Current Month Spent}$$
  $$\text{Projected Remaining} = \text{Available Budget} - \text{List Estimated Total}$$
  If $\text{Projected Remaining} < 0$, a clear warning badge alerts the user before they visit the store.

- **After Shopping**:
  On the `CompletePurchaseScreen`, the app displays the actual total vs estimated total and confirms how much budget remains post-checkout.

---

## 4. Database Schema Migration V6

- Alter `budgets` table:
  - Add `name TEXT`
  - Add `period TEXT DEFAULT 'monthly'`
  - Add `alert_thresholds TEXT DEFAULT '50,75,90,100'`
  - Add `is_active INTEGER NOT NULL DEFAULT 1`
- Table `budget_alerts`:
  - `id TEXT PRIMARY KEY`
  - `budget_id TEXT NOT NULL`
  - `threshold INTEGER NOT NULL`
  - `triggered_at TEXT NOT NULL`
  - `is_acknowledged INTEGER NOT NULL DEFAULT 0`
  - `FOREIGN KEY (budget_id) REFERENCES budgets (id) ON DELETE CASCADE`

---

## 5. Phase 5 Implementation Checklist

- [x] **Step 1: Architecture Specification** (`Docs/phase5.md`)
- [x] **Step 2: Domain Types & Config Constants** (`src/types/budget.ts`, `src/types/index.ts`)
- [x] **Step 3: Database Migration V6** (`src/db/schema.ts`, `src/db/migrations.ts`)
- [x] **Step 4: Budget Repository Enhancements** (`src/db/repositories/budgetRepository.ts`)
- [x] **Step 5: Budget Calculations, Multi-Tier Alerts, Purchase Integration & Unit Tests** (`src/utils/budgetCalculations.ts`, `test/budget_planner.test.ts`)
- [x] **Step 6: Zustand Budget Store Enhancement** (`src/stores/budgetStore.ts`)
- [x] **Step 7: UI Components for Budgeting** (`src/components/budget/...`)
- [x] **Step 8: BudgetsScreen Enhancement** (Periods, categories, alert thresholds, planned vs actual variance)
- [x] **Step 9: Purchase Budget Pre & Post Shopping Integration** (`src/screens/PurchaseListDetailScreen.tsx`, `src/screens/CompletePurchaseScreen.tsx`)
- [x] **Step 10: Docs & Roadmap Completion**
