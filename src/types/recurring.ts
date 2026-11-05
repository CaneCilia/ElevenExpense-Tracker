/**
 * Recurring Expense and Subscription Types & Constants
 */

export type RecurrenceFrequency =
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'quarterly'
  | 'yearly'
  | 'custom';

export type IntervalUnit = 'day' | 'week' | 'month' | 'year';

export type RecurringStatus = 'active' | 'paused' | 'cancelled';

export interface RecurringExpense {
  id: string;
  name: string;
  amountMinor: number;
  currencyCode: string;
  categoryId?: string | null;
  accountId?: string | null;
  paymentMethodId?: string | null;
  frequency: RecurrenceFrequency;
  intervalCount: number;
  intervalUnit: IntervalUnit;
  startDate: string; // ISO YYYY-MM-DD
  nextDueDate: string; // ISO YYYY-MM-DD
  endDate?: string | null; // ISO YYYY-MM-DD
  isSubscription: boolean;
  subscriptionTier?: string | null;
  cancellationUrl?: string | null;
  reminderDaysBefore: number;
  autoRecord: boolean;
  status: RecurringStatus;
  lastPaidAt?: string | null; // ISO YYYY-MM-DD
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRecurringInput {
  name: string;
  amountMinor: number;
  currencyCode?: string;
  categoryId?: string | null;
  accountId?: string | null;
  paymentMethodId?: string | null;
  frequency: RecurrenceFrequency;
  intervalCount?: number;
  intervalUnit?: IntervalUnit;
  startDate: string;
  nextDueDate?: string;
  endDate?: string | null;
  isSubscription?: boolean;
  subscriptionTier?: string | null;
  cancellationUrl?: string | null;
  reminderDaysBefore?: number;
  autoRecord?: boolean;
  notes?: string | null;
}

export interface UpdateRecurringInput {
  name?: string;
  amountMinor?: number;
  currencyCode?: string;
  categoryId?: string | null;
  accountId?: string | null;
  paymentMethodId?: string | null;
  frequency?: RecurrenceFrequency;
  intervalCount?: number;
  intervalUnit?: IntervalUnit;
  startDate?: string;
  nextDueDate?: string;
  endDate?: string | null;
  isSubscription?: boolean;
  subscriptionTier?: string | null;
  cancellationUrl?: string | null;
  reminderDaysBefore?: number;
  autoRecord?: boolean;
  status?: RecurringStatus;
  lastPaidAt?: string | null;
  notes?: string | null;
}

export interface RecurringLog {
  id: string;
  recurringId: string;
  transactionId?: string | null;
  dueDate: string;
  recordedAt: string;
  amountMinor: number;
  currencyCode: string;
  status: 'confirmed' | 'skipped';
}

export type ReminderUrgency = 'overdue' | 'today' | 'upcoming_soon' | 'scheduled';

export interface RecurringReminder {
  recurringId: string;
  name: string;
  amountMinor: number;
  currencyCode: string;
  dueDate: string;
  urgency: ReminderUrgency;
  daysDifference: number; // Negative for overdue, 0 for today, positive for future
  isSubscription: boolean;
  subscriptionTier?: string | null;
  categoryId?: string | null;
  categoryName?: string;
  paymentMethodId?: string | null;
}

export interface RecurringSummary {
  activeCount: number;
  pausedCount: number;
  totalMonthlyCommitmentMinor: number;
  totalAnnualCommitmentMinor: number;
  upcomingDueCount: number;
  overdueCount: number;
}

export interface DetectedRecurringPattern {
  merchant: string;
  averageAmountMinor: number;
  currencyCode: string;
  frequency: RecurrenceFrequency;
  occurrences: number;
  confidence: number; // 0 - 100
  detectedDates: string[];
  suggestedCategoryId?: string | null;
  suggestedPaymentMethodId?: string | null;
}

export interface SubscriptionTemplate {
  name: string;
  categoryName: string;
  defaultFrequency: RecurrenceFrequency;
  suggestedTier?: string;
  iconName: string;
  color: string;
}

export const POPULAR_SUBSCRIPTION_TEMPLATES: SubscriptionTemplate[] = [
  { name: 'Netflix', categoryName: 'Entertainment', defaultFrequency: 'monthly', suggestedTier: 'Standard HD', iconName: 'Film', color: '#E50914' },
  { name: 'Spotify', categoryName: 'Entertainment', defaultFrequency: 'monthly', suggestedTier: 'Premium Individual', iconName: 'Music', color: '#1DB954' },
  { name: 'Amazon Prime', categoryName: 'Shopping', defaultFrequency: 'yearly', suggestedTier: 'Prime Annual', iconName: 'ShoppingBag', color: '#FF9900' },
  { name: 'YouTube Premium', categoryName: 'Entertainment', defaultFrequency: 'monthly', suggestedTier: 'Individual', iconName: 'Youtube', color: '#FF0000' },
  { name: 'Apple One / iCloud', categoryName: 'Subscriptions', defaultFrequency: 'monthly', suggestedTier: 'iCloud+ 50GB', iconName: 'Cloud', color: '#0070C9' },
  { name: 'Google One', categoryName: 'Subscriptions', defaultFrequency: 'monthly', suggestedTier: '100GB Basic', iconName: 'Cloud', color: '#4285F4' },
  { name: 'Productivity Software', categoryName: 'Subscriptions', defaultFrequency: 'monthly', suggestedTier: 'Professional', iconName: 'Cpu', color: '#10A37F' },
  { name: 'Disney+ / Hotstar', categoryName: 'Entertainment', defaultFrequency: 'yearly', suggestedTier: 'Super Plan', iconName: 'Tv', color: '#113CCF' },
  { name: 'Broadband / WiFi', categoryName: 'Bills', defaultFrequency: 'monthly', suggestedTier: 'Fiber 100 Mbps', iconName: 'Wifi', color: '#8B5CF6' },
  { name: 'Gym / Fitness', categoryName: 'Healthcare', defaultFrequency: 'monthly', suggestedTier: 'Monthly Pass', iconName: 'Dumbbell', color: '#EC4899' },
  { name: 'Mobile Recharge', categoryName: 'Bills', defaultFrequency: 'monthly', suggestedTier: 'Prepaid 84 Days', iconName: 'Smartphone', color: '#06B6D4' },
];
