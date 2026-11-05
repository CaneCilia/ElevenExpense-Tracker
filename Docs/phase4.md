# Phase 4: Online and Offline Payment Tracking — Architecture & Execution Plan

Based on [Product Enhancement Roadmap.md](file:///D:/GitDesk/ExpenseTracker/Docs/Product%20Enhancement%20Roadmap.md), this document establishes the architecture, database schema, payment method definitions, merchant classification rules, duplicate detection engine, and step-by-step implementation checklist for **Phase 4**.

---

## 1. Regional Payment Methods Matrix

The application provides first-class support for region-tailored payment channels across **India, Ireland, Europe, the UK, and the US**:

| Region | Supported Payment Methods | Default Type | Online / Offline |
| :--- | :--- | :--- | :--- |
| **India (`IN`)** | UPI (GPay, PhonePe, Paytm), UPI QR, Debit Card, Credit Card, Net Banking, Wallet, Cash | UPI | Both |
| **Ireland (`IE`)** | Debit Card, Credit Card, Apple Pay, Google Pay, SEPA Credit Transfer, SEPA Direct Debit, Cash | Debit Card | Both |
| **Europe (`EU`)** | Debit Card, Credit Card, Apple Pay, Google Pay, SEPA Transfer, Cash, Local Bank Transfer | Debit Card | Both |
| **United Kingdom (`GB`)** | Debit Card, Credit Card, Apple Pay, Google Pay, Faster Payments, Cash | Debit Card | Both |
| **United States (`US`)** | Debit Card, Credit Card, Apple Pay, Google Pay, ACH Transfer, Cash | Debit Card | Both |

---

## 2. Core Domain Models

### 2.1 Transaction Enhancements
Transactions support enriched metadata for multi-channel commerce:
```typescript
export interface Transaction {
  id: string;
  type: TransactionType;
  amountMinor: number;
  currencyCode: string;
  originalAmountMinor?: number;
  originalCurrency?: string;
  exchangeRate?: number;
  categoryId: string;
  accountId: string;
  paymentMethodId: string;
  occurredAt: string;
  note?: string;

  // Phase 4 additions:
  merchant?: string;          // e.g. Amazon, Tesco, Swiggy, Uber
  isOnline: boolean;          // true = online, false = offline
  referenceNumber?: string;   // UPI Ref ID, Card Auth Code, Transaction ID
  receiptUri?: string;        // Receipt file path or image URI

  createdAt: string;
  updatedAt: string;
}
```

### 2.2 Payment Method Model
```typescript
export type PaymentChannel = 
  | 'upi' 
  | 'upi_qr' 
  | 'debit_card' 
  | 'credit_card' 
  | 'net_banking' 
  | 'wallet' 
  | 'cash' 
  | 'apple_pay' 
  | 'google_pay' 
  | 'sepa_credit' 
  | 'sepa_debit' 
  | 'other';

export interface PaymentMethod {
  id: string;
  name: string;
  type: PaymentChannel;
  iconKey: string;
  region: 'IN' | 'IE' | 'EU' | 'GB' | 'US' | 'ALL';
  isOnlineSupported: boolean;
  isOfflineSupported: boolean;
  isDefault: boolean;
}
```

### 2.3 Duplicate Transaction Detection
```typescript
export interface DuplicateCandidate {
  transaction: Transaction;
  matchedTransaction: Transaction;
  confidenceScore: number; // 0 - 100%
  reason: string;
}
```

---

## 3. Merchant Classification & Online Detection Heuristics

1. **Auto-Categorization Rules**:
   - `Amazon`, `Flipkart`, `ASOS`, `Zara`, `eBay` ➔ **Shopping** (`isOnline = true`)
   - `Blinkit`, `Zepto`, `BigBasket`, `Tesco`, `SuperValu`, `Dunnes`, `Aldi`, `Lidl` ➔ **Groceries**
   - `Swiggy`, `Zomato`, `Deliveroo`, `Uber Eats`, `Starbucks`, `McDonalds` ➔ **Food & Dining**
   - `Uber`, `Ola`, `Bolt`, `Ryanair`, `Aer Lingus`, `IRCTC` ➔ **Transport & Travel**
   - `Netflix`, `Spotify`, `Disney+`, `YouTube`, `Prime Video` ➔ **Entertainment** (`isOnline = true`)
   - `Electricity`, `Airtel`, `Jio`, `Vodafone`, `Electric Ireland`, `Bord Gais` ➔ **Bills & Utilities**
   - `Apollo Pharmacy`, `Boots`, `CarePlus` ➔ **Health & Medical**
   - `Coursera`, `Udemy`, `Trinity College`, `UCD` ➔ **Education**

2. **Duplicate Detection Rules**:
   - Exact match on `reference_number` (UPI ref / transaction ID) ➔ 100% confidence.
   - Same `amountMinor` AND same `merchant` (case-insensitive) within ±48 hours ➔ 90% confidence.
   - Same `amountMinor` AND same `categoryId` on same date ➔ 70% confidence.

---

## 4. Database Schema Migration V5
- Add columns to `transactions`:
  - `merchant TEXT`
  - `is_online INTEGER NOT NULL DEFAULT 0`
  - `reference_number TEXT`
  - `receipt_uri TEXT`
- Add columns to `payment_methods`:
  - `region TEXT DEFAULT 'ALL'`
  - `channel TEXT DEFAULT 'other'`
  - `is_online_supported INTEGER DEFAULT 1`
  - `is_offline_supported INTEGER DEFAULT 1`
- Seed regional payment methods for India, Ireland, Europe, and Global.

---

## 5. Phase 4 Implementation Checklist

- [ ] **Step 1: Architecture Specification** (`Docs/phase4.md`)
- [ ] **Step 2: Domain Types & Config Constants** (`src/types/payment.ts`, `src/types/index.ts`)
- [ ] **Step 3: Database Migration V5** (`src/db/schema.ts`, `src/db/migrations.ts`)
- [ ] **Step 4: Payment Method & Transaction Repositories** (`src/db/repositories/paymentMethodRepository.ts`, `src/db/repositories/transactionRepository.ts`)
- [ ] **Step 5: Classification, Duplicate Detection Utilities & Unit Tests** (`src/utils/paymentClassification.ts`, `test/payment_tracking.test.ts`)
- [ ] **Step 6: Account Store & Transaction Store Enhancements** (`src/stores/accountStore.ts`, `src/stores/transactionStore.ts`)
- [ ] **Step 7: UI Components for Payment & Online Tracking** (`src/components/payment/...`)
- [ ] **Step 8: AddTransactionScreen Enhancement** (Merchant input, online toggle, ref number, duplicate alerts)
- [ ] **Step 9: LedgerScreen & TransactionDetailScreen Enhancements** (Online/offline filtering, merchant & ref display)
- [ ] **Step 10: Dedicated Online Purchase Tracker Screen** (`src/screens/OnlinePurchasesScreen.tsx`)
- [ ] **Step 11: Full Verification & Checklist Completion**
