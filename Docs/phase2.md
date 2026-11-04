# Phase 1 & Phase 2: Architecture & Phased Execution Plan

Based on the [Product Enhancement Roadmap](file:///D:/GitDesk/ExpenseTracker/Docs/Product%20Enhancement%20Roadmap.md), this document details the implementation milestones for the Personal Finance Evolution.

---

## Phase 1: Smart Purchase Planner — [COMPLETED & DEPLOYED]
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

---

## Phase 2: Wishlist and Buy Later Management — [COMPLETED & DEPLOYED]

**Objective:** Allow users to plan future purchases and goal-based savings instead of immediately recording them as expenses.

### Core Philosophy
**Plan Ahead → Save Systematically → Procure & Record**

Wishlist items represent aspirational and future purchases. They do NOT decrement balances or appear in actual monthly expenses until explicitly converted upon purchase confirmation.

### 1. Data Model
```typescript
export type WishlistPriority = 'essential' | 'important' | 'optional' | 'low';
export type WishlistStatus = 'active' | 'purchased' | 'archived';

export interface WishlistItem {
  id: string;
  name: string;
  description?: string;
  estimatedPriceMinor: number;
  savedAmountMinor: number; // Allocated savings towards target
  priority: WishlistPriority;
  targetDate?: string;      // ISO 8601 target purchase date
  categoryId?: string;
  productUrl?: string;
  status: WishlistStatus;
  purchasedAt?: string;
  actualPriceMinor?: number;
  expenseTransactionId?: string; // Link to confirmed expense
  createdAt: string;
  updatedAt: string;
}
```

### 2. Phase 2 Execution Checklist
- [x] **Step 1: Domain Models & Types** (`src/types/wishlist.ts`, `src/types/index.ts`)
- [x] **Step 2: Database Schema & Migration V3** (`src/db/schema.ts`, `src/db/migrations.ts`)
- [x] **Step 3: Repository Layer** (`src/db/repositories/wishlistRepository.ts`, `src/db/repositories/index.ts`)
- [x] **Step 4: Wishlist Calculations, Insights & Unit Tests** (`src/utils/wishlistCalculations.ts`, `test/wishlist_logic.test.ts`)
- [x] **Step 5: Zustand Reactive State Store** (`src/stores/wishlistStore.ts`, `src/stores/index.ts`)
- [x] **Step 6: UI Components - Wishlist Card & Savings Allocator** (`src/components/wishlist/...`)
- [x] **Step 7: Wishlist Screen** (`src/screens/WishlistScreen.tsx`)
- [x] **Step 8: Wishlist Item Detail Screen** (`src/screens/WishlistDetailScreen.tsx`)
- [x] **Step 9: Wishlist-to-Expense Converter Flow** (records transaction with duplicate protection)
- [x] **Step 10: Navigation Integration & Segmented Switching in Planner** (`src/navigation/...`)

