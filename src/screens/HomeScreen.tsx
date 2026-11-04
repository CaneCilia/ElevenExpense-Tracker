import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Card, Spacer, Divider } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useTransactionStore, useCategoryStore, useAccountStore, usePurchaseStore } from '@/stores';
import { formatCurrency, formatTime, getPeriodBounds } from '@/utils';
import {
  TrendingUp,
  TrendingDown,
  PlusCircle,
  MinusCircle,
  Clock,
  ArrowRight,
  Sun,
  Moon,
  ShoppingBag,
} from 'lucide-react-native';

export const HomeScreen: React.FC = () => {
  const { theme, isDark, toggleMode } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { transactions, summary, fetchTransactions, isLoading } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { lists, fetchLists } = usePurchaseStore();

  const bounds = useMemo(() => getPeriodBounds('this_month'), []);

  useEffect(() => {
    fetchTransactions({ startDate: bounds.start, endDate: bounds.end });
    fetchCategories();
    fetchAccountsAndMethods();
    fetchLists();
  }, []);

  const handleRefresh = async () => {
    await Promise.all([
      fetchTransactions({ startDate: bounds.start, endDate: bounds.end }),
      fetchCategories(),
      fetchAccountsAndMethods(),
      fetchLists(),
    ]);
  };

  // Calculate Today's Spending
  const todaySpendingMinor = useMemo(() => {
    const today = new Date().toDateString();
    return transactions
      .filter((t) => t.type === 'expense' && new Date(t.occurredAt).toDateString() === today)
      .reduce((sum, t) => sum + t.amountMinor, 0);
  }, [transactions]);

  // Top 5 recent transactions
  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  const currentDateString = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  return (
    <Screen padding="none" scrollable>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={handleRefresh} />}
      >
        {/* Header Greeting & Theme Switcher */}
        <View style={styles.topBar}>
          <View>
            <Text variant="captionMedium" color="muted">
              {currentDateString.toUpperCase()}
            </Text>
            <Text variant="h2" weight="700">
              Overview
            </Text>
          </View>
          <TouchableOpacity
            onPress={toggleMode}
            style={[styles.themeBtn, { backgroundColor: theme.colors.surface }]}
          >
            {isDark ? (
              <Sun size={20} color={theme.colors.warning} />
            ) : (
              <Moon size={20} color={theme.colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <Spacer y="md" />

        {/* Hero Net Balance Card */}
        <Card variant="elevated" padding="lg" style={styles.heroCard}>
          <Text variant="captionMedium" color="muted">
            TOTAL NET CASH FLOW ({bounds.label.toUpperCase()})
          </Text>
          <Spacer y="xs" />
          <Text
            variant="display"
            weight="700"
            color={summary.netMinor >= 0 ? 'primary' : 'expense'}
          >
            {formatCurrency(summary.netMinor, { showSign: true })}
          </Text>

          <Spacer y="md" />
          <Divider subtle />
          <Spacer y="md" />

          {/* Income & Expense Metrics */}
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <View style={[styles.iconBadge, { backgroundColor: theme.colors.incomeSubtle }]}>
                <TrendingUp size={18} color={theme.colors.income} />
              </View>
              <View>
                <Text variant="caption" color="muted">
                  Total Income
                </Text>
                <Text variant="amountMedium" color="income">
                  +{formatCurrency(summary.totalIncomeMinor)}
                </Text>
              </View>
            </View>

            <Divider orientation="vertical" />

            <View style={styles.summaryItem}>
              <View style={[styles.iconBadge, { backgroundColor: theme.colors.expenseSubtle }]}>
                <TrendingDown size={18} color={theme.colors.expense} />
              </View>
              <View>
                <Text variant="caption" color="muted">
                  Total Expenses
                </Text>
                <Text variant="amountMedium" color="expense">
                  -{formatCurrency(summary.totalExpenseMinor)}
                </Text>
              </View>
            </View>
          </View>
        </Card>

        <Spacer y="md" />

        {/* Today's Spending Pill */}
        <View
          style={[
            styles.todayPill,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.todayLeft}>
            <Clock size={16} color={theme.colors.textSecondary} />
            <Text variant="bodyMedium">Spent Today</Text>
          </View>
          <Text variant="amountMedium" color="expense">
            {formatCurrency(todaySpendingMinor)}
          </Text>
        </View>

        <Spacer y="lg" />

        {/* Quick Action CTAs */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.colors.expense }]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'expense' })}
          >
            <MinusCircle size={20} color="#FFFFFF" />
            <Text variant="bodyMedium" weight="600" color="inverse">
              Add Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: theme.colors.income }]}
            activeOpacity={0.8}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'income' })}
          >
            <PlusCircle size={20} color="#FFFFFF" />
            <Text variant="bodyMedium" weight="600" color="inverse">
              Add Income
            </Text>
          </TouchableOpacity>
        </View>

        <Spacer y="md" />

        {/* Smart Purchase Planner Banner */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => navigation.navigate('MainTabs', { screen: 'Planner' })}
        >
          <Card
            variant="elevated"
            padding="md"
            style={{
              backgroundColor: theme.colors.surface,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: 'rgba(99, 102, 241, 0.25)',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  backgroundColor: 'rgba(99, 102, 241, 0.12)',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: 12,
                }}
              >
                <ShoppingBag size={20} color={theme.colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="bodyMedium" weight="700">
                  Purchase Planner
                </Text>
                <Text variant="caption" color="muted">
                  {lists.filter((l) => l.status === 'active').length > 0
                    ? `${lists.filter((l) => l.status === 'active').length} active shopping lists`
                    : 'Plan purchases & auto-record expenses'}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text variant="captionMedium" color="brand">
                Open
              </Text>
              <ArrowRight size={14} color={theme.colors.primary} />
            </View>
          </Card>
        </TouchableOpacity>

        <Spacer y="lg" />

        {/* Recent Transactions Section */}
        <View style={styles.sectionHeader}>
          <Text variant="h3" weight="600">
            Recent Activity
          </Text>
          {transactions.length > 0 && (
            <TouchableOpacity
              style={styles.seeAllBtn}
              onPress={() => navigation.navigate('MainTabs', { screen: 'Ledger' })}
            >
              <Text variant="captionMedium" color="brand">
                View All
              </Text>
              <ArrowRight size={14} color={theme.colors.primary} />
            </TouchableOpacity>
          )}
        </View>

        <Spacer y="sm" />

        {recentTransactions.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Text variant="body" color="secondary" align="center">
              No transactions recorded this month.
            </Text>
            <Spacer y="xs" />
            <Text variant="caption" color="muted" align="center">
              Tap "Add Expense" or "Add Income" above to get started.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none" style={styles.txListCard}>
            {recentTransactions.map((tx, index) => {
              const category = categories.find((c) => c.id === tx.categoryId);
              const isExpense = tx.type === 'expense';
              const isLast = index === recentTransactions.length - 1;

              return (
                <View key={tx.id}>
                  <TouchableOpacity
                    style={styles.txRow}
                    activeOpacity={0.7}
                    onPress={() => navigation.navigate('TransactionDetail', { transactionId: tx.id })}
                  >
                    <View
                      style={[
                        styles.catIconCircle,
                        { backgroundColor: (category?.colorKey || '#64748B') + '20' },
                      ]}
                    >
                      <CategoryIcon
                        iconKey={category?.iconKey || 'MoreHorizontal'}
                        size={20}
                        color={category?.colorKey || '#64748B'}
                      />
                    </View>

                    <View style={styles.txDetails}>
                      <Text variant="bodyMedium" weight="600" numberOfLines={1}>
                        {category?.name || 'General'}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {tx.note || formatTime(tx.occurredAt)}
                      </Text>
                    </View>

                    <View style={styles.txAmountCol}>
                      <Text
                        variant="amountMedium"
                        weight="600"
                        color={isExpense ? 'expense' : 'income'}
                      >
                        {isExpense ? '-' : '+'}
                        {formatCurrency(tx.amountMinor)}
                      </Text>
                      <Text variant="caption" color="muted">
                        {formatTime(tx.occurredAt)}
                      </Text>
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
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  themeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCard: {
    width: '100%',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  todayPill: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  todayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  txListCard: {
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  catIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txDetails: {
    flex: 1,
    marginRight: 8,
  },
  txAmountCol: {
    alignItems: 'flex-end',
  },
});
