import { test, describe } from 'node:test';
import assert from 'node:assert';
import {
  calculateWishlistProgress,
  calculateDaysRemaining,
  filterWishlistItems,
  validateWishlistItem,
  validateWishlistToExpenseConversion,
} from '../src/utils/wishlistCalculations.ts';
import type { WishlistItem, ConvertWishlistToExpenseParams } from '../src/types/index.ts';

describe('Wishlist and Buy Later Calculations & Business Rules', () => {
  const mockItems: WishlistItem[] = [
    {
      id: 'wish-1',
      name: 'Sony WH-1000XM5 Headphones',
      description: 'Noise cancelling headphones for work and travel',
      estimatedPriceMinor: 2800000, // ₹28,000.00
      savedAmountMinor: 1400000,    // ₹14,000.00 (50%)
      priority: 'essential',
      status: 'active',
      targetDate: '2026-11-20',
      categoryName: 'Electronics',
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
    {
      id: 'wish-2',
      name: 'Ergonomic Desk Chair',
      description: 'Mesh lumbar support chair',
      estimatedPriceMinor: 1500000, // ₹15,000.00
      savedAmountMinor: 1500000,    // ₹15,000.00 (100% funded)
      priority: 'important',
      status: 'active',
      categoryName: 'Furniture',
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
    {
      id: 'wish-3',
      name: 'Mechanical Keyboard',
      description: 'Custom keycaps and switches',
      estimatedPriceMinor: 900000, // ₹9,000.00
      savedAmountMinor: 0,
      priority: 'optional',
      status: 'purchased',
      categoryName: 'Electronics',
      actualPriceMinor: 850000,
      expenseTransactionId: 'tx-kb-1',
      createdAt: '2026-11-04T00:00:00.000Z',
      updatedAt: '2026-11-04T00:00:00.000Z',
    },
  ];

  test('accurately calculates savings progress percentage and remaining target amount', () => {
    // 50% funded
    const res1 = calculateWishlistProgress(2800000, 1400000);
    assert.strictEqual(res1.fundingPercentage, 50);
    assert.strictEqual(res1.remainingMinor, 1400000);
    assert.strictEqual(res1.isFullyFunded, false);

    // 100% funded
    const res2 = calculateWishlistProgress(1500000, 1500000);
    assert.strictEqual(res2.fundingPercentage, 100);
    assert.strictEqual(res2.remainingMinor, 0);
    assert.strictEqual(res2.isFullyFunded, true);

    // 0% funded
    const res3 = calculateWishlistProgress(900000, 0);
    assert.strictEqual(res3.fundingPercentage, 0);
    assert.strictEqual(res3.remainingMinor, 900000);
    assert.strictEqual(res3.isFullyFunded, false);
  });

  test('calculates days remaining until target purchase date or flags overdue', () => {
    const today = new Date();
    const todayIso = today.toISOString().split('T')[0];
    const resToday = calculateDaysRemaining(todayIso);
    assert.strictEqual(resToday.statusText, 'Due today');
    assert.strictEqual(resToday.isOverdue, false);

    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const pastIso = pastDate.toISOString().split('T')[0];
    const resPast = calculateDaysRemaining(pastIso);
    assert.strictEqual(resPast.isOverdue, true);
    assert.match(resPast.statusText, /5d overdue/);
  });

  test('filters wishlist items by status, priority, and search keyword', () => {
    const activeItems = filterWishlistItems(mockItems, 'active');
    assert.strictEqual(activeItems.length, 2);

    const essentialItems = filterWishlistItems(mockItems, undefined, 'essential');
    assert.strictEqual(essentialItems.length, 1);
    assert.strictEqual(essentialItems[0].name, 'Sony WH-1000XM5 Headphones');

    const searchResults = filterWishlistItems(mockItems, undefined, undefined, 'headphones');
    assert.strictEqual(searchResults.length, 1);
    assert.strictEqual(searchResults[0].id, 'wish-1');
  });

  test('validates wishlist item payload with appropriate errors', () => {
    assert.strictEqual(validateWishlistItem({ name: '', estimatedPriceMinor: 1000 }).isValid, false);
    assert.strictEqual(validateWishlistItem({ name: 'Book', estimatedPriceMinor: 0 }).isValid, false);
    assert.strictEqual(validateWishlistItem({ name: 'Book', estimatedPriceMinor: -500 }).isValid, false);
    assert.strictEqual(validateWishlistItem({ name: 'Book', estimatedPriceMinor: 50000, savedAmountMinor: -10 }).isValid, false);
    assert.strictEqual(validateWishlistItem({ name: 'Book', estimatedPriceMinor: 50000, savedAmountMinor: 10000 }).isValid, true);
  });

  test('prevents duplicate expense conversion if item is already purchased', () => {
    const purchasedItem = mockItems[2]; // wish-3 is purchased
    const params: ConvertWishlistToExpenseParams = {
      itemId: 'wish-3',
      actualPriceMinor: 850000,
      accountId: 'acc-1',
      paymentMethodId: 'pm-1',
    };

    const res = validateWishlistToExpenseConversion(params, purchasedItem);
    assert.strictEqual(res.isValid, false);
    assert.match(res.error || '', /already been marked as purchased/i);
  });

  test('validates conversion parameters for valid unpurchased item', () => {
    const activeItem = mockItems[0];
    const params: ConvertWishlistToExpenseParams = {
      itemId: 'wish-1',
      actualPriceMinor: 2750000,
      accountId: 'acc-1',
      paymentMethodId: 'pm-1',
    };

    const res = validateWishlistToExpenseConversion(params, activeItem);
    assert.strictEqual(res.isValid, true);
  });
});
