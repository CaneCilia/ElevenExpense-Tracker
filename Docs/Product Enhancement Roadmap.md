# Product Enhancement Roadmap
## Smart Personal Finance & Purchase Planner

**Project Objective**

Evolve the existing standard expense tracker into a comprehensive, country-aware personal finance management application focused on India, Ireland and Europe.

The application will extend beyond manual expense recording by introducing purchase planning, shopping lists, online payment tracking, multi-currency management, recurring expense monitoring, financial insights and intelligent expense automation.

The core product philosophy is:

**Plan → Purchase → Record → Analyse → Improve**

---

# 1. Product Vision and Objectives

### 1.1 Vision

Build a unified personal finance application that enables users to plan purchases, monitor expenses, manage online and offline payments, track financial commitments and make informed spending decisions.

### 1.2 Primary Objectives

- Enhance the existing expense management functionality.
- Introduce a Smart Purchase Planner with shopping checklists.
- Automatically convert completed purchase lists into expense records.
- Support multiple currencies and country-specific configurations.
- Track online and offline payment methods.
- Introduce recurring expense and subscription management.
- Provide budget planning and actual-versus-planned spending analysis.
- Integrate receipt scanning and transaction imports.
- Introduce AI-assisted spending analysis in later development phases.

### 1.3 Target Regions

| Region | Primary configuration |
|---|---|
| India | INR, UPI, cards, cash, net banking |
| Ireland | EUR, cards, SEPA, cash |
| Europe | EUR and supported local currencies, cards, SEPA and local payment methods |

The application must support regional configurations without maintaining separate application codebases.

---

# 2. Development Execution Strategy

Development will follow an incremental, iterative approach.

Each phase will include:

1. Requirement definition.
2. Technical planning.
3. UI/UX design.
4. Backend implementation.
5. Frontend implementation.
6. Integration.
7. Testing and validation.
8. Review and iteration.
9. Release approval.

### Development principles

- Preserve the existing expense tracker functionality.
- Implement new modules independently where possible.
- Reuse existing transaction and category management services.
- Maintain consistent data models.
- Avoid duplicate expense records.
- Prioritise data security and financial accuracy.
- Build features incrementally rather than implementing everything simultaneously.

---

# 3. Phase-wise Execution Roadmap

## PHASE 0 – Existing Application Assessment and Foundation

**Objective:** Evaluate the current application and establish a stable foundation for future enhancements.

### Execution

**Step 1: Existing application audit**
- Review current application modules.
- Evaluate dashboard and expense management.
- Review existing income and expense workflows.
- Inspect category management.
- Review authentication and user management.
- Examine database schema and API architecture.
- Identify reusable components and technical limitations.

**Step 2: Architecture assessment**
- Identify dependencies between modules.
- Review transaction creation and update operations.
- Evaluate data validation and error handling.
- Identify required database migrations.
- Establish API conventions.

**Step 3: Enhancement planning**
- Define new modules.
- Create technical specifications.
- Prepare UI/UX wireframes.
- Establish development milestones.

### Deliverables
- Existing application assessment.
- Updated system architecture.
- Feature requirement document.
- Database modification plan.
- Development backlog.

### Acceptance criteria
- Existing application functionality remains unaffected.
- All new features have documented requirements.
- Database changes are planned and reviewed.

---

## PHASE 1 – Smart Purchase Planner

**Priority:** Critical  
**Objective:** Introduce a purchase planning system that connects shopping activities with expense management.

### 1.1 Purchase List Management

Users should be able to create multiple purchase lists.

Examples:
- Weekly groceries.
- Monthly household purchases.
- Electronics shopping.
- Travel essentials.
- Personal shopping.
- Office supplies.

### 1.2 Shopping Checklist

Each purchase list should support:

- Item name.
- Quantity.
- Unit of measurement.
- Estimated price.
- Priority.
- Item notes.
- Completion status.
- Optional product category.

Example:

| Item | Quantity | Estimated price |
|---|---:|---:|
| Milk | 2 litres | ₹60 |
| Cheese | 1 pack | ₹120 |
| Bread | 1 pack | ₹45 |
| Eggs | 12 | ₹70 |

### 1.3 Purchase Progress

Implement:
- Item completion checkboxes.
- Pending item tracking.
- Completed item tracking.
- Overall purchase progress.
- Estimated shopping budget.
- Remaining estimated budget.

### 1.4 Purchase Completion Workflow

Once the user finishes shopping:

1. User opens the purchase list.
2. Marks purchased items as completed.
3. Selects Complete Purchase.
4. Application opens the purchase confirmation screen.
5. User enters actual item prices.
6. Application calculates the total.
7. User selects payment method.
8. User confirms the purchase.
9. Application creates expense records.
10. Dashboard and budget calculations are updated.

### 1.5 Expense Generation

Provide two recording options:

**Option A – Single transaction**

Create one expense for the entire shopping list.

**Option B – Item-level transactions**

Create individual expenses for each purchased item.

Both options must preserve the original purchase list and its item details.

### 1.6 Additional Purchase Controls

- Edit purchase lists.
- Duplicate existing lists.
- Archive completed lists.
- Remove cancelled items.
- Record partially completed purchases.
- Support item returns and refunds.
- Prevent duplicate expense generation.

### Deliverables
- Purchase list management module.
- Shopping checklist.
- Purchase completion workflow.
- Actual price entry.
- Expense integration.
- Purchase history.

### Acceptance criteria
- Users can create and manage multiple lists.
- Completed items can be converted into expenses.
- Purchase totals are calculated correctly.
- Cancelled items are excluded.
- Repeated confirmation does not generate duplicate expenses.

---

## PHASE 2 – Wishlist and Buy Later Management

**Objective:** Allow users to plan future purchases instead of immediately recording them as expenses.

### Execution

**2.1 Wishlist Management**
- Add products or custom items.
- Product name and description.
- Estimated purchase price.
- Priority level.
- Target purchase date.
- Product category.
- Product image (optional).

**2.2 Purchase Planning**
- Set a target budget.
- Set a planned purchase date.
- Track savings progress.
- Mark items as purchased.
- Convert purchased wishlist items into expense records.

**2.3 Purchase Priority**

Support:
- Essential.
- Important.
- Optional.
- Low priority.

**2.4 Wishlist Insights**
- Total wishlist value.
- Upcoming planned purchases.
- Highest-priority items.
- Estimated savings required.

### Deliverables
- Wishlist module.
- Buy Later functionality.
- Purchase priority management.
- Wishlist-to-expense integration.

### Acceptance criteria
- Wishlist items must not be counted as actual expenses.
- Purchased items must be converted into expenses only after confirmation.
- Users must be able to update or remove planned purchases.

---

## PHASE 3 – Multi-Currency and Regional Configuration

**Objective:** Support users who live, study, travel or work across India, Ireland and Europe.

### Execution

**3.1 Country Configuration**

Allow users to select:
- Country.
- Default currency.
- Preferred date format.
- Number formatting.
- Regional payment methods.
- Financial display preferences.

**3.2 Currency Support**

Initial currencies:
- INR – Indian Rupee.
- EUR – Euro.
- GBP – British Pound.
- USD – US Dollar.

Additional currencies can be introduced later.

**3.3 Transaction Currency Management**

Each transaction should preserve:
- Original transaction amount.
- Original currency.
- Base currency.
- Exchange rate used.
- Converted amount.
- Transaction date.

**3.4 Currency Conversion**

Implement:
- Currency conversion service.
- Exchange-rate retrieval.
- Conversion history.
- Historical transaction preservation.
- Manual exchange-rate correction where appropriate.

Never overwrite historical transaction values when exchange rates change.

**3.5 Regional Formatting**

Examples:

India:
- ₹1,25,000.00

Ireland:
- €1,250.00

### Deliverables
- Country configuration.
- Currency management service.
- Exchange-rate integration.
- Multi-currency transaction support.
- Regional formatting.

### Acceptance criteria
- Transactions can be recorded in different currencies.
- Dashboard totals use the selected base currency.
- Historical transaction amounts remain unchanged.
- Currency conversion is traceable.

---

## PHASE 4 – Online and Offline Payment Tracking

**Status:** ✅ Completed (Specification: Docs/phase4.md)
**Objective:** Provide a unified view of how users spend money across different payment methods.

### Execution

**4.1 Payment Method Management**

India:
- UPI.
- UPI QR.
- Debit card.
- Credit card.
- Net banking.
- Wallet.
- Cash.

Ireland and Europe:
- Debit card.
- Credit card.
- Apple Pay.
- Google Pay.
- SEPA Credit Transfer.
- SEPA Direct Debit.
- Cash.
- Supported local payment methods.

**4.2 Transaction Information**

Each transaction should support:
- Merchant name.
- Transaction amount.
- Currency.
- Payment method.
- Transaction date.
- Expense category.
- Online/offline indicator.
- Reference number, if available.
- Notes.
- Receipt attachment.

**4.3 Online Purchase Management**

Introduce a dedicated online purchase section.

Example merchants:
- Amazon.
- Grocery delivery services.
- Food delivery platforms.
- Entertainment subscriptions.
- Travel booking platforms.

Users should be able to view online spending separately from offline spending.

**4.4 Transaction Classification**

Automatically or manually classify transactions into:
- Shopping.
- Groceries.
- Food.
- Travel.
- Entertainment.
- Bills.
- Subscriptions.
- Healthcare.
- Education.

**4.5 Duplicate Transaction Detection**

Detect potentially duplicated expenses using:
- Amount.
- Merchant.
- Transaction date.
- Payment reference.
- Imported transaction identifiers.

Allow users to review and confirm potential duplicates.

### Deliverables
- [x] Payment method management (src/types/payment.ts, src/db/repositories/paymentMethodRepository.ts, src/components/payment/PaymentMethodSelector.tsx).
- [x] Online purchase tracker (src/screens/OnlinePurchasesScreen.tsx, src/components/payment/OnlineSpendingCard.tsx).
- [x] Transaction classification (src/utils/paymentClassification.ts).
- [x] Duplicate detection (src/utils/paymentClassification.ts, src/components/payment/DuplicateReviewModal.tsx).
- [x] Payment analytics (src/stores/accountStore.ts, src/stores/transactionStore.ts).

### Acceptance criteria
- Every expense can be associated with a payment method.
- Online and offline expenses can be filtered separately.
- Duplicate detection does not automatically delete transactions.
- Imported and manually created records can be reconciled.

---

## PHASE 5 – Smart Budget Planner

**Status:** ✅ Completed (Specification: Docs/phase5.md)
**Objective:** Help users control their spending before and after purchases.

### Execution

**5.1 Budget Creation**

Allow budgets for:
- Daily spending.
- Weekly spending.
- Monthly spending.
- Custom periods.

**5.2 Category Budgets**

Examples:
- Groceries: ₹5,000.
- Shopping: ₹3,000.
- Transportation: ₹2,000.
- Entertainment: ₹1,500.

**5.3 Purchase Budget Integration**

Connect purchase lists with budget categories.

Before shopping:
- Display estimated purchase cost.
- Show available category budget.
- Identify potential budget overruns.

After shopping:
- Compare estimated and actual expenses.
- Calculate remaining budget.
- Update financial dashboards.

**5.4 Budget Notifications**

Introduce alerts for:
- 50% budget utilisation.
- 75% budget utilisation.
- 90% budget utilisation.
- Budget exceeded.

Thresholds must be configurable.

### Deliverables
- [x] Budget creation and management (src/types/budget.ts, src/db/repositories/budgetRepository.ts, src/screens/BudgetsScreen.tsx).
- [x] Category-based budgets (src/components/budget/BudgetProgressBar.tsx, src/stores/budgetStore.ts).
- [x] Purchase budget integration (src/components/budget/PurchaseBudgetPreviewCard.tsx, src/screens/PurchaseListDetailScreen.tsx, src/screens/CompletePurchaseScreen.tsx).
- [x] Budget notifications (src/components/budget/BudgetAlertBanner.tsx, src/utils/budgetCalculations.ts).
- [x] Budget analytics (src/utils/budgetCalculations.ts, test/budget_planner.test.ts).

### Acceptance criteria
- Budget calculations reflect confirmed expenses.
- Planned purchases are not counted as actual spending.
- Users can compare planned and actual expenditure.
- Budget thresholds can be customised.

---

## PHASE 6 – Recurring Expenses and Subscription Manager

**Status:** ✅ Completed (Specification: Docs/phase6.md)
**Objective:** Help users monitor recurring financial commitments.

### Execution

**6.1 Recurring Expense Creation**

Support:
- Daily.
- Weekly.
- Monthly.
- Quarterly.
- Yearly.
- Custom recurrence.

**6.2 Subscription Management**

Examples:
- Netflix.
- Spotify.
- Cloud storage.
- Internet.
- Mobile plans.
- Gym memberships.
- Software subscriptions.

**6.3 Payment Reminders**

Provide:
- Upcoming payment reminders.
- Renewal reminders.
- Expected monthly expenditure.
- Annual subscription cost.

**6.4 Recurring Transaction Detection**

Identify potential recurring payments from imported transaction history.

Require user confirmation before creating recurring expense rules.

### Deliverables
- [x] Recurring expense manager (src/types/recurring.ts, src/db/repositories/recurringRepository.ts, src/screens/AddRecurringModal.tsx).
- [x] Subscription tracking (src/components/recurring/SubscriptionCard.tsx, src/screens/SubscriptionsScreen.tsx).
- [x] Payment calendar (src/components/recurring/UpcomingCalendarCard.tsx, src/utils/recurringCalculations.ts).
- [x] Renewal notifications (src/components/recurring/RecurringReminderBanner.tsx, src/stores/recurringStore.ts).
- [x] Recurring pattern detection (src/components/recurring/RecurringDetectionModal.tsx, test/recurring_subscriptions.test.ts).

### Acceptance criteria
- Users can create, update and cancel recurring expense rules.
- Upcoming payments are displayed accurately.
- Expected payments are not treated as confirmed transactions.

---

## PHASE 7 – Receipt Scanner and Document Processing

**Objective:** Reduce manual expense entry through receipt recognition.

### Execution

**7.1 Receipt Upload**
- Camera capture.
- Gallery upload.
- PDF receipt upload.
- Document attachment.

**7.2 OCR Processing**

Extract:
- Merchant.
- Transaction date.
- Item descriptions.
- Item quantities.
- Individual prices.
- Taxes.
- Total amount.
- Currency.

**7.3 Data Validation**

Display extracted information for user review.

Allow correction of:
- Merchant details.
- Item descriptions.
- Amounts.
- Tax information.
- Expense categories.

**7.4 Expense Creation**

Once verified:
- Save receipt.
- Generate expense transaction.
- Optionally create item-level expenses.
- Update purchase history.

### Deliverables
- Receipt upload.
- OCR processing.
- Data extraction.
- Manual verification.
- Expense creation integration.

### Acceptance criteria
- OCR results are reviewed before financial records are created.
- Unsupported or unclear receipts can be entered manually.
- Receipt images are associated with their respective transactions.

---

## PHASE 8 – Transaction Import and Financial Integration

**Objective:** Reduce manual transaction entry through secure financial data integrations.

### Execution

**8.1 Initial Import Support**
- CSV import.
- Bank statement import.
- Supported PDF statement processing.
- Transaction history import.

**8.2 Transaction Normalisation**

Standardise:
- Date.
- Description.
- Merchant.
- Amount.
- Currency.
- Transaction type.
- Payment reference.

**8.3 Reconciliation**

Compare imported records with existing expenses.

Identify:
- Existing transactions.
- Potential duplicates.
- Unmatched records.
- Uncategorised transactions.

**8.4 Regional Integration Research**

India:
- Investigate the Account Aggregator ecosystem and applicable consent requirements.
- Evaluate authorised financial data providers.

Ireland and Europe:
- Investigate PSD2/open banking-compatible providers.
- Evaluate supported banks and geographic coverage.
- Review consent, authentication and data retention requirements.

**8.5 Integration Security**

- Explicit user consent.
- Secure authentication.
- Encrypted communication.
- Restricted access.
- Consent withdrawal.
- Secure token handling.

The initial release should use file-based imports before introducing live bank connectivity.

### Deliverables
- Statement import service.
- Transaction normalisation.
- Reconciliation engine.
- Financial integration architecture.
- Provider feasibility assessment.

### Acceptance criteria
- Imported transactions can be reviewed before saving.
- Duplicate transactions are identified.
- Import errors are reported clearly.
- Financial access requires explicit user consent.

---

## PHASE 9 – AI-Powered Financial Insights

**Objective:** Introduce intelligent assistance to help users understand and improve spending habits.

### Execution

**9.1 Spending Analysis**

Analyse:
- Monthly expenditure.
- Category spending.
- Online versus offline purchases.
- Recurring expenses.
- Purchase patterns.
- Budget utilisation.

**9.2 Smart Recommendations**

Examples:
- Your grocery expenditure increased compared with last month.
- You have several upcoming subscription payments.
- You spent more than your planned shopping budget.
- Your transportation expenses are increasing.

**9.3 Purchase Insights**

Compare:
- Estimated purchase cost.
- Actual purchase cost.
- Previous purchase cost.
- Monthly purchase trends.

**9.4 Natural Language Queries**

Allow users to ask:

- How much did I spend on groceries this month?
- What are my highest expenses?
- How much did I spend online?
- What subscriptions are due next month?
- How much money did I save against my shopping budget?

**9.5 Privacy and Accuracy**

- Use only authorised user financial data.
- Do not expose personal transactions to unauthorised services.
- Clearly distinguish calculations from AI-generated suggestions.
- Never allow AI to create financial transactions without user confirmation.

### Deliverables
- Spending insights engine.
- Financial analytics.
- Natural language query interface.
- AI-assisted recommendations.

### Acceptance criteria
- Financial calculations are derived from actual transaction data.
- AI recommendations are explainable and traceable.
- AI cannot silently modify financial records.

---

# 4. Iterative Development and Release Strategy

Each feature will pass through multiple iterations.

| Iteration | Execution | Expected outcome |
|---|---|---|
| Iteration 1 | Requirements and wireframes | Approved specifications |
| Iteration 2 | Database and backend | Working APIs and data models |
| Iteration 3 | Frontend implementation | Functional user interface |
| Iteration 4 | Integration | Connected application modules |
| Iteration 5 | Testing and validation | Verified functionality |
| Iteration 6 | Improvements | Refined user experience |
| Iteration 7 | Release | Production-ready feature |

### Iteration review criteria

For every iteration, review:

- Functional correctness.
- UI/UX consistency.
- API reliability.
- Data integrity.
- Performance.
- Security.
- Error handling.
- User feedback.

A feature should not progress to production merely because the UI is complete. Backend integration, validation and testing are mandatory.

---

# 5. Suggested Release Milestones

### Release 1 – Purchase Planning Foundation

Includes:
- Smart Purchase Planner.
- Shopping checklist.
- Purchase completion.
- Actual price entry.
- Expense generation.
- Wishlist management.

**Goal:** Establish the connection between purchase planning and expense management.

### Release 2 – Financial Management Enhancement

Includes:
- Multi-currency support.
- Regional configurations.
- Payment method tracking.
- Online purchase management.
- Budget planner.
- Purchase-versus-actual analytics.

**Goal:** Deliver a comprehensive personal finance experience.

### Release 3 – Automation

Includes:
- Recurring expenses.
- Subscription manager.
- Receipt scanning.
- Transaction imports.
- Duplicate detection.

**Goal:** Reduce manual data entry.

### Release 4 – Intelligent Financial Platform

Includes:
- Open banking integrations.
- Advanced reconciliation.
- AI-powered spending insights.
- Natural language financial queries.
- Personalised recommendations.

**Goal:** Evolve the application into an intelligent financial management platform.

---

# 6. Quality Assurance and Testing Strategy

Testing must be performed throughout development.

### Functional testing
- Purchase list creation.
- Item completion.
- Price calculation.
- Expense generation.
- Budget calculation.
- Currency conversion.
- Transaction imports.

### Integration testing
- Purchase Planner and Expenses.
- Wishlist and Expenses.
- Payment Tracking and Transactions.
- Budgets and Dashboard.
- Receipt Scanner and Expenses.
- Import Engine and Reconciliation.

### Financial accuracy testing
- Decimal precision.
- Currency rounding.
- Refund handling.
- Duplicate prevention.
- Historical exchange rates.
- Partial purchase handling.
- Transaction editing and deletion.

### Security testing
- Authentication.
- Authorisation.
- User data isolation.
- Secure API access.
- File upload validation.
- Sensitive financial data protection.

### Performance testing
- Large transaction histories.
- Multiple purchase lists.
- Dashboard aggregation.
- Receipt processing.
- Transaction imports.

---

# 7. Product Success Metrics

Measure the effectiveness of the enhancements through:

- Number of purchase lists created.
- Percentage of completed lists converted into expenses.
- Manual expense entry reduction.
- Budget utilisation accuracy.
- Transaction categorisation accuracy.
- Duplicate detection accuracy.
- Receipt extraction accuracy.
- Monthly active users.
- Feature adoption.
- User retention.

---

# 8. Final Product Direction

The application should evolve from a conventional expense tracker into a unified personal finance and purchase management platform.

Its defining capabilities will be:

1. **Plan:** Create shopping lists, wishlists and future purchase budgets.
2. **Purchase:** Record actual item prices and payment methods.
3. **Track:** Maintain online and offline expense records.
4. **Manage:** Handle budgets, subscriptions and recurring payments.
5. **Understand:** Analyse spending patterns and financial commitments.
6. **Improve:** Use intelligent insights to make better purchasing decisions.

The initial development focus should remain on the Smart Purchase Planner, actual price entry and automated expense generation. These capabilities provide immediate user value while creating a foundation for the remaining financial modules.

**Development principle: Build a reliable financial foundation first, introduce automation second, and introduce AI intelligence after sufficient structured financial data is available.**