import { SupportedCountry } from './currency';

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
  region: SupportedCountry | 'ALL';
  isOnlineSupported: boolean;
  isOfflineSupported: boolean;
  isDefault: boolean;
}

export interface DuplicateCandidate {
  candidateId: string;
  matchedId: string;
  amountMinor: number;
  merchant?: string;
  candidateDate: string;
  matchedDate: string;
  confidenceScore: number; // 0 to 100
  reason: string;
}

export interface PaymentMethodBreakdown {
  paymentMethodId: string;
  name: string;
  type: PaymentChannel;
  iconKey: string;
  amountMinor: number;
  count: number;
  percentage: number;
}

export interface MerchantSpendingSummary {
  merchant: string;
  totalMinor: number;
  count: number;
  isOnline: boolean;
}

export interface PaymentAnalytics {
  totalExpenseMinor: number;
  onlineExpenseMinor: number;
  offlineExpenseMinor: number;
  onlinePercentage: number;
  offlinePercentage: number;
  methods: PaymentMethodBreakdown[];
  topMerchants: MerchantSpendingSummary[];
}
