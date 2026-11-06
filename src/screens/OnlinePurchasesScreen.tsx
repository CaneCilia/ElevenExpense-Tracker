import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Card, Spacer, Divider, Badge, Button } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { OnlineSpendingCard } from '@/components/payment';
import { useTheme } from '@/theme';
import {
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  useSettingsStore,
} from '@/stores';
import {
  formatRegionalCurrency,
  formatRegionalDate,
  formatTime,
  getPeriodBounds,
  PeriodType,
} from '@/utils';
import {
  ArrowLeft,
  Globe,
  Store,
  Plus,
  TrendingUp,
  Receipt,
  ShoppingCart,
  Calendar,
} from 'lucide-react-native';
import { SupportedCurrency } from '@/types';

export const OnlinePurchasesScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    transactions,
    paymentAnalytics,
    fetchTransactions,
    fetchPaymentAnalytics,
    isLoading,
  } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [period, setPeriod] = useState<PeriodType>('this_month');

  useEffect(() => {
    loadData();
  }, [period]);

  const loadData = async () => {
    const bounds = getPeriodBounds(period);
    await Promise.all([
      fetchTransactions({
        startDate: period === 'all' ? undefined : bounds.start,
        endDate: period === 'all' ? undefined : bounds.end,
        isOnline: true,
      }),
      fetchPaymentAnalytics(
        period === 'all' ? undefined : bounds.start,
        period === 'all' ? undefined : bounds.end
      ),
      fetchCategories(),
      fetchAccountsAndMethods(),
      loadSettings(),
    ]);
  };

  // Online only transactions
  const onlineTransactions = useMemo(() => {
    return transactions.filter((t) => t.isOnline && t.type === 'expense');
  }, [transactions]);

  // Aggregate top online merchants
  const topOnlineMerchants = useMemo(() => {
    const map = new Map<string, { totalMinor: number; count: number }>();
    for (const tx of onlineTransactions) {
      const name = tx.merchant?.trim() || 'Online Merchant';
      const existing = map.get(name) || { totalMinor: 0, count: 0 };
      existing.totalMinor += tx.amountMinor;
      existing.count += 1;
      map.set(name, existing);
    }
    return Array.from(map.entries())
      .map(([merchant, val]) => ({ merchant, ...val }))
      .sort((a, b) => b.totalMinor - a.totalMinor);
  }, [onlineTransactions]);

  const totalOnlineSpendMinor = useMemo(() => {
    return onlineTransactions.reduce((sum, tx) => sum + tx.amountMinor, 0);
  }, [onlineTransactions]);

  const baseCurrency = preferences.baseCurrency;

  return (
    <Screen padding="none" scrollable>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Globe size={20} color={theme.colors.primary} />
            <Text variant="h3" weight="700">
              Online Purchases
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('AddTransaction')}
            style={[styles.addHeaderBtn, { backgroundColor: theme.colors.primary }]}
            activeOpacity={0.8}
          >
            <Plus size={18} color={theme.colors.textInverse} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {/* Period Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodScroll}>
          {(
            [
              { id: 'this_month', label: 'This Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'this_year', label: 'This Year' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((p) => (
            <TouchableOpacity
              key={p.id}
              onPress={() => setPeriod(p.id)}
              style={[
                styles.periodPill,
                period === p.id && {
                  backgroundColor: theme.colors.primary,
                  borderColor: theme.colors.primary,
                },
                { borderColor: theme.colors.border },
              ]}
            >
              <Text
                variant="caption"
                color={period === p.id ? 'inverse' : 'secondary'}
                weight={period === p.id ? '600' : '400'}
              >
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={loadData} />}
      >
        {/* Channel Breakdown Split Card */}
        {paymentAnalytics && (
          <OnlineSpendingCard
            onlineExpenseMinor={paymentAnalytics.onlineExpenseMinor}
            offlineExpenseMinor={paymentAnalytics.offlineExpenseMinor}
            onlinePercentage={paymentAnalytics.onlinePercentage}
            currencyCode={baseCurrency}
          />
        )}

        <Spacer y="lg" />

        {/* Top Online Merchants Leaderboard */}
        <View style={styles.sectionTitleRow}>
          <ShoppingCart size={18} color={theme.colors.textSecondary} />
          <Text variant="h3" weight="700">
            Top Online Merchants
          </Text>
        </View>

        <Spacer y="xs" />

        {topOnlineMerchants.length === 0 ? (
          <Card variant="flat" padding="md">
            <Text variant="body" color="muted" align="center">
              No online purchases recorded for this period.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none" style={styles.merchantCard}>
            {topOnlineMerchants.slice(0, 5).map((m, idx) => {
              const isLast = idx === Math.min(topOnlineMerchants.length, 5) - 1;
              const pct = totalOnlineSpendMinor > 0 ? Math.round((m.totalMinor / totalOnlineSpendMinor) * 100) : 0;

              return (
                <View key={m.merchant}>
                  <View style={styles.merchantRow}>
                    <View style={styles.rankBadge}>
                      <Text variant="captionMedium" weight="700" color="muted">
                        #{idx + 1}
                      </Text>
                    </View>
                    <View style={styles.merchantInfo}>
                      <Text variant="bodyMedium" weight="600">
                        {m.merchant}
                      </Text>
                      <Text variant="caption" color="muted">
                        {m.count} purchase{m.count > 1 ? 's' : ''} • {pct}% of online spend
                      </Text>
                    </View>
                    <Text variant="bodyMedium" weight="700" color="expense">
                      {formatRegionalCurrency(m.totalMinor, baseCurrency, {
                        numberFormat: preferences.numberFormat,
                      })}
                    </Text>
                  </View>
                  {!isLast && <Divider subtle />}
                </View>
              );
            })}
          </Card>
        )}

        <Spacer y="lg" />

        {/* Online Transactions Feed */}
        <View style={styles.sectionTitleRow}>
          <Receipt size={18} color={theme.colors.textSecondary} />
          <Text variant="h3" weight="700">
            Online Orders & Expenses
          </Text>
          <Badge label={`${onlineTransactions.length}`} size="sm" variant="primary" />
        </View>

        <Spacer y="xs" />

        {onlineTransactions.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Globe size={40} color={theme.colors.textMuted} />
            <Spacer y="sm" />
            <Text variant="h3" color="secondary" align="center">
              No online orders recorded
            </Text>
            <Spacer y="xs" />
            <Text variant="callout" color="muted" align="center">
              When adding an expense, toggle "Online Purchase" to view it here.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none" style={styles.txCard}>
            {onlineTransactions.map((tx, idx) => {
              const cat = categories.find((c) => c.id === tx.categoryId);
              const isLast = idx === onlineTransactions.length - 1;

              return (
                <View key={tx.id}>
                  <TouchableOpacity
                    style={styles.txRow}
                    activeOpacity={0.7}
                    onPress={() => navigation.navigate('TransactionDetail', { transactionId: tx.id })}
                  >
                    <View
                      style={[
                        styles.catIconWrap,
                        { backgroundColor: (cat?.colorKey || '#64748B') + '20' },
                      ]}
                    >
                      <CategoryIcon
                        iconKey={cat?.iconKey || 'ShoppingBag'}
                        size={20}
                        color={cat?.colorKey || '#64748B'}
                      />
                    </View>

                    <View style={styles.txInfo}>
                      <Text variant="bodyMedium" weight="600" numberOfLines={1}>
                        {tx.merchant || cat?.name || 'Online Order'}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {formatRegionalDate(tx.occurredAt, preferences.dateFormat)} • {cat?.name || 'General'}
                      </Text>
                    </View>

                    <View style={styles.amountWrap}>
                      <Text variant="bodyMedium" weight="700" color="expense">
                        -{formatRegionalCurrency(tx.amountMinor, baseCurrency, {
                          numberFormat: preferences.numberFormat,
                        })}
                      </Text>
                      {tx.referenceNumber && (
                        <Text variant="caption" color="muted">
                          Ref: {tx.referenceNumber}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                  {!isLast && <Divider subtle />}
                </View>
              );
            })}
          </Card>
        )}

        <Spacer y="3xl" />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 4,
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  addHeaderBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodScroll: {
    marginTop: 8,
  },
  periodPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 6,
  },
  scrollContent: {
    padding: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  merchantCard: {
    borderRadius: 14,
  },
  merchantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rankBadge: {
    width: 24,
  },
  merchantInfo: {
    flex: 1,
    marginLeft: 8,
  },
  emptyCard: {
    alignItems: 'center',
    borderRadius: 14,
  },
  txCard: {
    borderRadius: 14,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  catIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txInfo: {
    flex: 1,
    marginLeft: 12,
  },
  amountWrap: {
    alignItems: 'flex-end',
  },
});
