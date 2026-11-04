# Phase 1: Smart Purchase Planner — Architecture & Execution Plan

Based on the [Product Enhancement Roadmap](file:///D:/GitDesk/ExpenseTracker/Docs/Product%20Enhancement%20Roadmap.md), this document outlines the architecture, data models, and step-by-step implementation milestones for **Phase 1: Smart Purchase Planner**.

---

## 1. Product Philosophy
**Plan → Purchase → Record → Analyse → Improve**

The Smart Purchase Planner connects upcoming shopping planning directly to the core ledger and expense tracking engine without creating duplicate entries or phantom expenses.

---

## 2. Core Data Models

### 2.1 Purchase List
```typescript
export type PurchaseListStatus = 'active' | 'completed' | 'archived';

export interface PurchaseList {
  id: string;
  name: string;
  categoryId?: string;
  budgetMinor: number; // Planned budget ceiling (in minor units)
  status: PurchaseListStatus;
  completedAt?: string;
  expenseTransactionId?: string; // Set when converted as a single transaction
  createdAt: string;
  updatedAt: string;
}
```

### 2.2 Purchase List Item
```typescript
export type PurchasePriority = 'essential' | 'important' | 'optional' | 'low';

export interface PurchaseListItem {
  id: string;
  listId: string;
  name: string;
  quantity: number;
  unit: string; // e.g. 'kg', 'litres', 'pack', 'pcs'
  estimatedPriceMinor: number;
  actualPriceMinor?: number;
  priority: PurchasePriority;
  categoryId?: string;
  notes?: string;
  isCompleted: boolean;
  expenseTransactionId?: string; // Set when converted as an itemized transaction
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
```

---

## 3. Database Migration V2
- Schema table: `purchase_lists`
- Schema table: `purchase_list_items`
- Indexes on `list_id`, `status`
- Foreign keys with cascading deletions where appropriate.

---

## 4. Phased Step-by-Step Execution Plan

- [x] **Step 1: Domain Models & Types** (`src/types/purchase.ts`, `src/types/index.ts`)
- [x] **Step 2: Database Schema & Migration V2** (`src/db/schema.ts`, `src/db/migrations.ts`)
- [x] **Step 3: Repository Layer** (`src/db/repositories/purchaseListRepository.ts`)
- [x] **Step 4: Calculations & Business Logic with Unit Tests** (`src/utils/purchaseCalculations.ts`, `test/purchase_logic.test.ts`)
- [x] **Step 5: Zustand Reactive State Store** (`src/stores/purchaseStore.ts`)
- [x] **Step 6: UI Component - Purchase List Card & Item Checklist Row** (`src/components/purchase/...`)
- [x] **Step 7: Purchase Lists Overview Screen** (`src/screens/PurchaseListsScreen.tsx`)
- [x] **Step 8: Purchase List Detail & Checklist Screen** (`src/screens/PurchaseListDetailScreen.tsx`)
- [x] **Step 9: Purchase Completion & Expense Converter Modal** (`src/screens/CompletePurchaseScreen.tsx`)
- [x] **Step 10: Navigation Integration & Quick Access** (`src/navigation/MainTabs.tsx`, `src/navigation/RootNavigator.tsx`)
