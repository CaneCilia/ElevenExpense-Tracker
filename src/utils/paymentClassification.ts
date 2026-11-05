import type {
  Transaction,
  PaymentMethod,
  DuplicateCandidate,
  PaymentAnalytics,
  PaymentMethodBreakdown,
  MerchantSpendingSummary,
} from '../types';

export interface MerchantClassificationRule {
  keywords: string[];
  categoryId: string;
  categoryName: string;
  isOnline: boolean;
}

export const KNOWN_MERCHANT_RULES: MerchantClassificationRule[] = [
  // Shopping
  {
    keywords: ['amazon', 'flipkart', 'myntra', 'asos', 'zara', 'h&m', 'ebay', 'etsy', 'temu', 'shein', 'aliexpress', 'ikea'],
    categoryId: 'cat_shopping',
    categoryName: 'Shopping',
    isOnline: true,
  },
  // Groceries
  {
    keywords: ['blinkit', 'zepto', 'instamart', 'bigbasket', 'tesco', 'supervalu', 'dunnes', 'aldi', 'lidl', 'marks & spencer', 'm&s', 'whole foods', 'trader joe', 'grocery', 'supermarket'],
    categoryId: 'cat_groceries',
    categoryName: 'Groceries',
    isOnline: false,
  },
  // Food & Dining
  {
    keywords: ['swiggy', 'zomato', 'deliveroo', 'uber eats', 'just eat', 'starbucks', 'costa', 'mcdonald', 'domino', 'kfc', 'subway', 'pizza', 'burger', 'cafe', 'restaurant'],
    categoryId: 'cat_food',
    categoryName: 'Food & Dining',
    isOnline: false,
  },
  // Transport & Travel
  {
    keywords: ['uber', 'ola', 'bolt', 'freenow', 'lyft', 'ryanair', 'aer lingus', 'british airways', 'air india', 'irctc', 'trainline', 'leap card', 'metro', 'fastag', 'shell', 'bp', 'petrol', 'fuel'],
    categoryId: 'cat_transport',
    categoryName: 'Transport',
    isOnline: false,
  },
  // Entertainment & Subscriptions
  {
    keywords: ['netflix', 'spotify', 'disney', 'prime video', 'youtube', 'hotstar', 'apple tv', 'audible', 'steam', 'playstation', 'xbox', 'cinema', 'odeon', 'bookmyshow'],
    categoryId: 'cat_entertainment',
    categoryName: 'Entertainment',
    isOnline: true,
  },
  // Bills & Utilities
  {
    keywords: ['electricity', 'electric ireland', 'bord gais', 'airtel', 'jio', 'vodafone', 'three', 'ee', 'o2', 'water', 'gas', 'broadband', 'wifi', 'utility', 'bill'],
    categoryId: 'cat_bills',
    categoryName: 'Bills & Utilities',
    isOnline: true,
  },
  // Health & Medical
  {
    keywords: ['apollo', 'boots', 'careplus', 'lloyds', 'pharmacy', 'chemist', 'hospital', 'clinic', 'dentist', 'medical'],
    categoryId: 'cat_health',
    categoryName: 'Health & Medical',
    isOnline: false,
  },
  // Education
  {
    keywords: ['coursera', 'udemy', 'edx', 'trinity college', 'ucd', 'tu dublin', 'university', 'college', 'tuition', 'school', 'books'],
    categoryId: 'cat_education',
    categoryName: 'Education',
    isOnline: true,
  },
];

/**
 * Classifies merchant name and suggests category and online/offline mode.
 */
export function classifyMerchant(merchantName?: string): {
  categoryId?: string;
  categoryName?: string;
  isOnline: boolean;
} {
  if (!merchantName || !merchantName.trim()) {
    return { isOnline: false };
  }

  const query = merchantName.toLowerCase().trim();

  // Purely online merchant keywords
  const pureOnlineKeywords = ['amazon', 'flipkart', 'myntra', 'netflix', 'spotify', 'coursera', 'udemy', 'prime video', 'youtube', 'steam', 'audible', 'deliveroo', 'swiggy', 'zomato', 'uber eats'];
  const matchesPureOnline = pureOnlineKeywords.some((k) => query.includes(k));

  for (const rule of KNOWN_MERCHANT_RULES) {
    if (rule.keywords.some((k) => query.includes(k))) {
      return {
        categoryId: rule.categoryId,
        categoryName: rule.categoryName,
        isOnline: matchesPureOnline || rule.isOnline,
      };
    }
  }

  return { isOnline: false };
}

/**
 * Duplicate Transaction Detection Engine:
 * Analyzes a new or candidate transaction against an existing transaction list.
 * Flags potential duplicates with a confidence score and explanation.
 */
export function detectDuplicateTransactions(
  candidate: {
    id?: string;
    amountMinor: number;
    occurredAt: string;
    merchant?: string;
    referenceNumber?: string;
    categoryId?: string;
  },
  existingTransactions: Transaction[]
): DuplicateCandidate[] {
  if (!candidate.amountMinor || candidate.amountMinor <= 0) {
    return [];
  }

  const candidateDate = new Date(candidate.occurredAt).getTime();
  const duplicates: DuplicateCandidate[] = [];

  for (const tx of existingTransactions) {
    // Skip same record when editing
    if (candidate.id && tx.id === candidate.id) {
      continue;
    }

    const txDate = new Date(tx.occurredAt).getTime();
    const diffHours = Math.abs(candidateDate - txDate) / (1000 * 3600);

    // Rule 1: Exact reference number match -> 100% confidence
    if (
      candidate.referenceNumber &&
      candidate.referenceNumber.trim().length > 0 &&
      tx.referenceNumber &&
      candidate.referenceNumber.trim().toLowerCase() === tx.referenceNumber.trim().toLowerCase()
    ) {
      duplicates.push({
        candidateId: candidate.id || 'new_transaction',
        matchedId: tx.id,
        amountMinor: tx.amountMinor,
        merchant: tx.merchant,
        candidateDate: candidate.occurredAt,
        matchedDate: tx.occurredAt,
        confidenceScore: 100,
        reason: `Exact payment reference number match (${tx.referenceNumber})`,
      });
      continue;
    }

    // Rule 2: Same amount AND same merchant within 48 hours -> 90% confidence
    const sameMerchant =
      candidate.merchant &&
      tx.merchant &&
      candidate.merchant.trim().toLowerCase() === tx.merchant.trim().toLowerCase();

    if (candidate.amountMinor === tx.amountMinor && sameMerchant && diffHours <= 48) {
      duplicates.push({
        candidateId: candidate.id || 'new_transaction',
        matchedId: tx.id,
        amountMinor: tx.amountMinor,
        merchant: tx.merchant,
        candidateDate: candidate.occurredAt,
        matchedDate: tx.occurredAt,
        confidenceScore: 90,
        reason: `Identical amount and merchant (${tx.merchant}) within ${Math.round(diffHours)}h`,
      });
      continue;
    }

    // Rule 3: Same amount and category on the exact same calendar day -> 75% confidence
    const isSameDay = new Date(candidate.occurredAt).toDateString() === new Date(tx.occurredAt).toDateString();
    if (
      candidate.amountMinor === tx.amountMinor &&
      candidate.categoryId &&
      candidate.categoryId === tx.categoryId &&
      isSameDay
    ) {
      duplicates.push({
        candidateId: candidate.id || 'new_transaction',
        matchedId: tx.id,
        amountMinor: tx.amountMinor,
        merchant: tx.merchant,
        candidateDate: candidate.occurredAt,
        matchedDate: tx.occurredAt,
        confidenceScore: 75,
        reason: `Identical amount in the same category on the same date`,
      });
      continue;
    }

    // Rule 4: Same amount within 24 hours -> 60% confidence
    if (candidate.amountMinor === tx.amountMinor && diffHours <= 24) {
      duplicates.push({
        candidateId: candidate.id || 'new_transaction',
        matchedId: tx.id,
        amountMinor: tx.amountMinor,
        merchant: tx.merchant,
        candidateDate: candidate.occurredAt,
        matchedDate: tx.occurredAt,
        confidenceScore: 60,
        reason: `Identical amount recorded within ${Math.round(diffHours)}h`,
      });
    }
  }

  return duplicates.sort((a, b) => b.confidenceScore - a.confidenceScore);
}

/**
 * Calculates in-memory payment analytics for offline vs online split, payment channels, and merchants.
 */
export function calculatePaymentAnalytics(
  transactions: Transaction[],
  paymentMethods: PaymentMethod[]
): PaymentAnalytics {
  const expenseTxs = transactions.filter((t) => t.type === 'expense');

  let totalExpenseMinor = 0;
  let onlineExpenseMinor = 0;
  let offlineExpenseMinor = 0;

  const methodMap = new Map<string, { amountMinor: number; count: number }>();
  const merchantMap = new Map<string, { totalMinor: number; count: number; isOnline: boolean }>();

  for (const tx of expenseTxs) {
    totalExpenseMinor += tx.amountMinor;
    if (tx.isOnline) {
      onlineExpenseMinor += tx.amountMinor;
    } else {
      offlineExpenseMinor += tx.amountMinor;
    }

    // Payment method grouping
    const currentMethod = methodMap.get(tx.paymentMethodId) || { amountMinor: 0, count: 0 };
    currentMethod.amountMinor += tx.amountMinor;
    currentMethod.count += 1;
    methodMap.set(tx.paymentMethodId, currentMethod);

    // Merchant grouping
    const merchantKey = (tx.merchant && tx.merchant.trim()) || (tx.isOnline ? 'Online Purchase' : 'In-Store Purchase');
    const currentMerchant = merchantMap.get(merchantKey) || {
      totalMinor: 0,
      count: 0,
      isOnline: Boolean(tx.isOnline),
    };
    currentMerchant.totalMinor += tx.amountMinor;
    currentMerchant.count += 1;
    merchantMap.set(merchantKey, currentMerchant);
  }

  const onlinePercentage = totalExpenseMinor > 0 ? Math.round((onlineExpenseMinor / totalExpenseMinor) * 100) : 0;
  const offlinePercentage = totalExpenseMinor > 0 ? 100 - onlinePercentage : 0;

  const methods: PaymentMethodBreakdown[] = Array.from(methodMap.entries()).map(([pmId, data]) => {
    const meta = paymentMethods.find((p) => p.id === pmId);
    return {
      paymentMethodId: pmId,
      name: meta?.name || 'Other',
      type: meta?.type || 'other',
      iconKey: meta?.iconKey || 'CreditCard',
      amountMinor: data.amountMinor,
      count: data.count,
      percentage: totalExpenseMinor > 0 ? Math.round((data.amountMinor / totalExpenseMinor) * 100) : 0,
    };
  }).sort((a, b) => b.amountMinor - a.amountMinor);

  const topMerchants: MerchantSpendingSummary[] = Array.from(merchantMap.entries())
    .map(([merchant, data]) => ({
      merchant,
      totalMinor: data.totalMinor,
      count: data.count,
      isOnline: data.isOnline,
    }))
    .sort((a, b) => b.totalMinor - a.totalMinor)
    .slice(0, 10);

  return {
    totalExpenseMinor,
    onlineExpenseMinor,
    offlineExpenseMinor,
    onlinePercentage,
    offlinePercentage,
    methods,
    topMerchants,
  };
}
