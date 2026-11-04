# Phase 3: Multi-Currency and Regional Configuration — Architecture & Execution Plan

Based on [Product Enhancement Roadmap.md](file:///D:/GitDesk/ExpenseTracker/Docs/Product%20Enhancement%20Roadmap.md), this document defines the multi-currency data model, exchange rate service, regional formatters, and phased implementation checklist for **Phase 3**.

---

## 1. Regional Philosophy & Target Regions
Support users who live, study, travel, or work across **India, Ireland, the UK, Europe, and the US** without maintaining separate codebases.

| Region | Primary Currency | Default Date Format | Numbering Convention | Default Payment Methods |
| :--- | :--- | :--- | :--- | :--- |
| **India (`IN`)** | INR (₹) | `DD/MM/YYYY` | Indian (`₹1,25,000.00` lakhs/crores) | UPI, Net Banking, Cards, Cash |
| **Ireland (`IE`)** | EUR (€) | `DD/MM/YYYY` | European (`€1,250.00`) | Cards, SEPA Transfer, Apple/Google Pay, Cash |
| **United Kingdom (`GB`)**| GBP (£) | `DD/MM/YYYY` | Standard (`£1,250.00`) | Cards, Faster Payments, Apple Pay, Cash |
| **United States (`US`)** | USD ($) | `MM/DD/YYYY` | Standard (`$1,250.00`) | Cards, ACH, Apple Pay, Cash |
| **Europe (`EU`)** | EUR (€) | `DD/MM/YYYY` | European (`€1,250.00`) | Cards, SEPA, Cash |

---

## 2. Core Data Models

### 2.1 Regional Settings
```typescript
export type SupportedCountry = 'IN' | 'IE' | 'GB' | 'US' | 'EU';
export type SupportedCurrency = 'INR' | 'EUR' | 'GBP' | 'USD';
export type DateFormatPattern = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type NumberFormatStyle = 'indian' | 'standard';

export interface RegionalPreferences {
  country: SupportedCountry;
  baseCurrency: SupportedCurrency;
  dateFormat: DateFormatPattern;
  numberFormat: NumberFormatStyle;
}
```

### 2.2 Currency Rate
```typescript
export interface ExchangeRate {
  baseCurrency: SupportedCurrency;
  targetCurrency: SupportedCurrency;
  rate: number; // e.g. 1 EUR = 90.25 INR
  updatedAt: string;
}
```

---

## 3. Database Migration V4
- Added columns to `transactions`:
  - `original_amount_minor INTEGER`
  - `original_currency TEXT DEFAULT 'INR'`
  - `exchange_rate REAL DEFAULT 1.0`
- Table `exchange_rates`:
  - `base_currency TEXT NOT NULL`
  - `target_currency TEXT NOT NULL`
  - `rate REAL NOT NULL`
  - `updated_at TEXT NOT NULL`
  - `PRIMARY KEY (base_currency, target_currency)`
- Table `user_preferences`:
  - `key TEXT PRIMARY KEY`
  - `value TEXT NOT NULL`
  - `updated_at TEXT NOT NULL`

---

## 4. Phase 3 Phased Step-by-Step Execution Plan

- [x] **Step 1: Domain Types & Config Constants** (`src/types/currency.ts`, `src/types/index.ts`) [Commit: `9c04df9`]
- [x] **Step 2: Database Schema & Migration V4** (`src/db/schema.ts`, `src/db/migrations.ts`) [Commit: `ef22d10`]
- [x] **Step 3: Currency Rates Repository & Service** (`src/db/repositories/currencyRepository.ts`) [Commit: `20023f4`]
- [x] **Step 4: Currency Calculations, Formatting Utilities & Unit Tests** (`src/utils/multiCurrency.ts`, `test/currency_logic.test.ts`) [Commit: `9ab6a86`]
- [x] **Step 5: Zustand Settings & Regional Preferences Store** (`src/stores/settingsStore.ts`) [Commit: `8b35e47`]
- [x] **Step 6: UI Component - Currency Selector & Regional Preferences Picker** (`src/components/currency/...`) [Commit: `8fdd799`]
- [x] **Step 7: Update SettingsScreen with Regional Configuration** (`src/screens/SettingsScreen.tsx`) [Commit: `44b85ed`]
- [x] **Step 8: Multi-Currency Transaction Entry in AddTransactionScreen** (`src/screens/AddTransactionScreen.tsx`) [Commit: `41c166a`]
- [x] **Step 9: Multi-Currency Display in Transaction Ledger & Details** (`src/screens/LedgerScreen.tsx`, `src/screens/TransactionDetailScreen.tsx`, `src/screens/HomeScreen.tsx`) [Commit: `0045964`]
- [x] **Step 10: Full Verification & Checklist Completion** (`Docs/phase3.md`)
