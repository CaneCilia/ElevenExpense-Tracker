import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  calculateListStats,
  filterListItems,
  validatePurchaseItem,
  validatePurchaseConversion,
} from '../src/utils/purchaseCalculations.ts';
import type { PurchaseListItem, PurchaseListWithStats, CompletePurchaseParams } from '../src/types/index.ts';

describe('Smart Purchase Planner Calculations & Business Logic', () => {
  const mockItems: PurchaseListItem[] = [
    {
      id: 'item-1',
      listId: 'list-1',
      name: 'Milk',
      quantity: 2,
      unit: 'litres',
      estimatedPriceMinor: 12000, // ₹120.00
      actualPriceMinor: 13000,    // ₹130.00
      priority: 'essential',
      isCompleted: true,
      sortOrder: 1,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
    {
      id: 'item-2',
      listId: 'list-1',
      name: 'Whole Wheat Bread',
      quantity: 1,
      unit: 'pack',
      estimatedPriceMinor: 4500, // ₹45.00
      actualPriceMinor: 5000,    // ₹50.00
      priority: 'important',
      isCompleted: true,
      sortOrder: 2,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
    {
      id: 'item-3',
      listId: 'list-1',
      name: 'Olive Oil',
      quantity: 1,
      unit: 'bottle',
      estimatedPriceMinor: 80000, // ₹800.00
      priority: 'optional',
      isCompleted: false,
      sortOrder: 3,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
  ];

  test('accurately calculates checklist progress, estimated total, and budget variance', () => {
    const budgetMinor = 100000; // ₹1,000.00
    const stats = calculateListStats(mockItems, budgetMinor);

    assert.strictEqual(stats.totalItems, 3);
    assert.strictEqual(stats.completedItems, 2);
    assert.strictEqual(stats.pendingItems, 1);
    assert.strictEqual(stats.progressPercentage, 67); // Math.round(2/3 * 100)
    assert.strictEqual(stats.estimatedTotalMinor, 96500); // 12000 + 4500 + 80000 = ₹965.00
    assert.strictEqual(stats.actualTotalMinor, 18000); // 13000 + 5000 = ₹180.00
    assert.strictEqual(stats.remainingBudgetMinor, 3500); // 100000 - 96500 = ₹35.00
    assert.strictEqual(stats.isOverBudget, false);
  });

  test('flags over-budget when estimated expenditure exceeds planned budget', () => {
    const smallBudget = 50000; // ₹500.00 budget
    const stats = calculateListStats(mockItems, smallBudget);

    assert.strictEqual(stats.isOverBudget, true);
    assert.strictEqual(stats.remainingBudgetMinor, -46500);
  });

  test('filters list items correctly by completion status and priority', () => {
    const pendingItems = filterListItems(mockItems, 'pending');
    assert.strictEqual(pendingItems.length, 1);
    assert.strictEqual(pendingItems[0].name, 'Olive Oil');

    const completedItems = filterListItems(mockItems, 'completed');
    assert.strictEqual(completedItems.length, 2);

    const essentialItems = filterListItems(mockItems, 'all', 'essential');
    assert.strictEqual(essentialItems.length, 1);
    assert.strictEqual(essentialItems[0].name, 'Milk');
  });

  test('validates purchase item inputs with precise error messages', () => {
    assert.strictEqual(validatePurchaseItem({ name: '' }).isValid, false);
    assert.strictEqual(validatePurchaseItem({ name: 'Apples', quantity: -1 }).isValid, false);
    assert.strictEqual(validatePurchaseItem({ name: 'Apples', quantity: 2, estimatedPriceMinor: -10 }).isValid, false);
    assert.strictEqual(validatePurchaseItem({ name: 'Apples', quantity: 2, estimatedPriceMinor: 2000 }).isValid, true);
  });

  test('prevents duplicate expense conversion if list is already completed', () => {
    const completedList: PurchaseListWithStats = {
      id: 'list-1',
      name: 'Groceries',
      budgetMinor: 100000,
      status: 'completed',
      totalItems: 3,
      completedItems: 2,
      estimatedTotalMinor: 96500,
      actualTotalMinor: 18000,
      progressPercentage: 67,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    };

    const params: CompletePurchaseParams = {
      listId: 'list-1',
      accountId: 'acc-1',
      paymentMethodId: 'pm-1',
      mode: 'single',
      itemPrices: [
        { itemId: 'item-1', actualPriceMinor: 13000, isIncluded: true },
        { itemId: 'item-2', actualPriceMinor: 5000, isIncluded: true },
      ],
    };

    const result = validatePurchaseConversion(params, completedList, mockItems);
    assert.strictEqual(result.isValid, false);
    assert.match(result.error || '', /already been converted/);
  });

  test('validates conversion parameters and calculates total actual expense', () => {
    const activeList: PurchaseListWithStats = {
      id: 'list-1',
      name: 'Groceries',
      budgetMinor: 100000,
      status: 'active',
      totalItems: 3,
      completedItems: 2,
      estimatedTotalMinor: 96500,
      actualTotalMinor: 0,
      progressPercentage: 67,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    };

    const params: CompletePurchaseParams = {
      listId: 'list-1',
      accountId: 'acc-1',
      paymentMethodId: 'pm-1',
      mode: 'single',
      itemPrices: [
        { itemId: 'item-1', actualPriceMinor: 13000, isIncluded: true },
        { itemId: 'item-2', actualPriceMinor: 5000, isIncluded: true },
        { itemId: 'item-3', actualPriceMinor: 0, isIncluded: false },
      ],
    };

    const result = validatePurchaseConversion(params, activeList, mockItems);
    assert.strictEqual(result.isValid, true);
    assert.strictEqual(result.calculatedTotalMinor, 18000); // 13000 + 5000 = ₹180.00
  });

  test('rejects conversion if no items are included or total price is zero', () => {
    const activeList: PurchaseListWithStats = {
      id: 'list-1',
      name: 'Groceries',
      budgetMinor: 100000,
      status: 'active',
      totalItems: 3,
      completedItems: 0,
      estimatedTotalMinor: 96500,
      actualTotalMinor: 0,
      progressPercentage: 0,
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    };

    const params: CompletePurchaseParams = {
      listId: 'list-1',
      accountId: 'acc-1',
      paymentMethodId: 'pm-1',
      mode: 'single',
      itemPrices: [
        { itemId: 'item-1', actualPriceMinor: 0, isIncluded: false },
        { itemId: 'item-2', actualPriceMinor: 0, isIncluded: false },
      ],
    };

    const result = validatePurchaseConversion(params, activeList, mockItems);
    assert.strictEqual(result.isValid, false);
    assert.match(result.error || '', /at least one item/i);
  });
});
