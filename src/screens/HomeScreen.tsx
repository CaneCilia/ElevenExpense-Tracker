import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView, RefreshControl } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Card, Spacer, Divider, Button } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import {
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  usePurchaseStore,
  useSettingsStore,
  useRecurringStore,
  useBudgetStore,
} from '@/stores';
import { RecurringReminderBanner } from '@/components/recurring';
import { BudgetProgressBar } from '@/components/budget';
import {
  formatRegionalCurrency,
  formatTime,
  getPeriodBounds,
  evaluateBudget,
} from '@/utils';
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
  Repeat,
  Globe,
  Target,
} from 'lucide-react-native';
import { SupportedCurrency } from '@/types';

export const HomeScreen: React.FC = () => {
  const { theme, isDark, toggleMode } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { transactions, summary, fetchTransactions, isLoading } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { lists, fetchLists } = usePurchaseStore();
  const { preferences, loadSettings } = useSettingsStore();
  const { fetchRecurring, getReminders } = useRecurringStore();
  const { budgets, fetchBudgets } = useBudgetStore();

  const bounds = useMemo(() => getPeriodBounds('this_month'), []);

  useEffect(() => {
    fetchTransactions({ startDate: bounds.start, endDate: bounds.end });
    fetchCategories();
    fetchAccountsAndMethods();
    fetchLists();
    fetchRecurring();
    fetchBudgets();
    loadSettings();
  }, []);

  const handleRefresh = async () => {
    await Promise.all([
      fetchTransactions({ startDate: bounds.start, endDate: bounds.end }),
      fetchCategories(),
      fetchAccountsAndMethods(),
      fetchLists(),
      fetchRecurring(),
      fetchBudgets(),
      loadSettings(),
    ]);
  };

  const recurringReminders = getReminders();

  // Active Monthly Budget & Real-time Evaluation
  const monthlyBudget = useMemo(() => {
    return (
      budgets.find((b) => b.period === 'monthly' && !b.categoryId) ||
      budgets.find((b) => !b.categoryId) ||
      budgets[0]
    );
  }, [budgets]);

  const monthlyEvaluation = useMemo(() => {
    if (!monthlyBudget) return null;
    return evaluateBudget(monthlyBudget, transactions);
  }, [monthlyBudget, transactions]);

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
            {formatRegionalCurrency(summary.netMinor, preferences.baseCurrency, {
              showSign: true,
              numberFormat: preferences.numberFormat,
            })}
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
                  +{formatRegionalCurrency(summary.totalIncomeMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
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
                  -{formatRegionalCurrency(summary.totalExpenseMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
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
            <Text variant="bodyMedium" color="secondary">
              Today's Outflow
            </Text>
          </View>
          <Text variant="subtitle" weight="700" color="expense">
            {formatRegionalCurrency(todaySpendingMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
          </Text>
        </View>

        <Spacer y="lg" />

        {/* Quick Action Buttons Row */}
        <View style={styles.quickActionsRow}>
          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'expense' })}
            activeOpacity={0.7}
          >
            <MinusCircle size={20} color={theme.colors.expense} />
            <Spacer y="xs" />
            <Text variant="captionMedium" color="primary" weight="600">
              Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'income' })}
            activeOpacity={0.7}
          >
            <PlusCircle size={20} color={theme.colors.income} />
            <Spacer y="xs" />
            <Text variant="captionMedium" color="primary" weight="600">
              Income
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
            onPress={() => navigation.navigate('Subscriptions')}
            activeOpacity={0.7}
          >
            <Repeat size={20} color={theme.colors.textSecondary} />
            <Spacer y="xs" />
            <Text variant="captionMedium" color="primary" weight="600">
              Recurring
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
            onPress={() => navigation.navigate('OnlinePurchases')}
            activeOpacity={0.7}
          >
            <Globe size={20} color={theme.colors.textSecondary} />
            <Spacer y="xs" />
            <Text variant="captionMedium" color="primary" weight="600">
              Online
            </Text>
          </TouchableOpacity>
        </View>

        {/* Urgent Recurring Reminders (Only displays when items are due or overdue) */}
        <RecurringReminderBanner
          reminders={recurringReminders}
          currencyCode={preferences.baseCurrency}
          onPressViewAll={() => navigation.navigate('Subscriptions')}
        />

        {/* Monthly Budget Cap & Navigation Card */}
        <Card variant="flat" padding="md" style={styles.budgetCard}>
          <View style={styles.budgetHeaderRow}>
            <View style={styles.budgetTitleLeft}>
              <View style={[styles.budgetIconBox, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <Target size={16} color={theme.colors.textPrimary} />
              </View>
              <View>
                <Text variant="captionMedium" color="muted">
                  MONTHLY BUDGET CAP
                </Text>
                <Text variant="bodyMedium" weight="700">
                  {monthlyBudget ? monthlyBudget.name || 'Monthly Spending Target' : 'Spending Target'}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate('Budgets')}
              style={styles.manageBudgetBtn}
              activeOpacity={0.7}
            >
              <Text variant="captionMedium" color="brand" weight="600">
                Manage
              </Text>
              <ArrowRight size={13} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <Spacer y="sm" />

          {monthlyEvaluation ? (
            <BudgetProgressBar
              spentMinor={monthlyEvaluation.spentMinor}
              limitMinor={monthlyEvaluation.budget.limitMinor}
              percentageUsed={monthlyEvaluation.percentageUsed}
              tier={monthlyEvaluation.tier}
              currencyCode={preferences.baseCurrency}
              showDetails={true}
            />
          ) : (
            <View style={styles.noBudgetRow}>
              <Text variant="caption" color="muted" style={styles.noBudgetText}>
                Set a monthly budget cap to monitor spending limits and track thresholds.
              </Text>
              <Button
                title="Set Budget"
                size="sm"
                variant="outline"
                onPress={() => navigation.navigate('Budgets')}
              />
            </View>
          )}
        </Card>

        <Spacer y="lg" />

        {/* Recent Transactions Section */}
        <View style={styles.sectionHeader}>
          <Text variant="h3" weight="600">
            Recent Transactions
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'Ledger' })}
            style={styles.seeAllBtn}
          >
            <Text variant="captionMedium" color="brand" weight="600">
              See All
            </Text>
            <ArrowRight size={14} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {recentTransactions.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Text variant="bodyMedium" color="muted" align="center">
              No transactions recorded yet this month.
            </Text>
            <Spacer y="xs" />
            <Text variant="caption" color="muted" align="center">
              Tap "Add Expense" or "Add Income" above to get started.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none">
            {recentTransactions.map((tx, idx) => {
              const category = categories.find((c) => c.id === tx.categoryId);
              const isExpense = tx.type === 'expense';
              const isLast = idx === recentTransactions.length - 1;
              const txCurrency = (tx.currencyCode as SupportedCurrency) || preferences.baseCurrency;
              const hasForeign = Boolean(
                tx.originalCurrency &&
                tx.originalCurrency !== tx.currencyCode &&
                tx.originalAmountMinor
              );

              return (
                <View key={tx.id}>
                  <TouchableOpacity
                    style={styles.txRow}
                    activeOpacity={0.7}
                    onPress={() =>
                      navigation.navigate('TransactionDetail', { transactionId: tx.id })
                    }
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
                        {formatRegionalCurrency(tx.amountMinor, txCurrency, {
                          numberFormat: preferences.numberFormat,
                        })}
                      </Text>
                      {hasForeign ? (
                        <View style={styles.foreignTagRow}>
                          <Repeat size={10} color="#16A34A" />
                          <Text variant="caption" weight="600" style={{ color: '#16A34A', marginLeft: 2 }}>
                            {formatRegionalCurrency(
                              tx.originalAmountMinor!,
                              tx.originalCurrency as SupportedCurrency
                            )}
                          </Text>
                        </View>
                      ) : (
                        <Text variant="caption" color="muted">
                          {formatTime(tx.occurredAt)}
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
    borderRadius: 16,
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
    borderRadius: 12,
    borderWidth: 1,
  },
  subscriptionBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  todayLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickActionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    height: 68,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  emptyCard: {
    borderRadius: 14,
    alignItems: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  catIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  txAmountCol: {
    alignItems: 'flex-end',
  },
  foreignTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  budgetCard: {
    borderRadius: 14,
    marginTop: 12,
  },
  budgetHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  budgetTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  budgetIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manageBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  noBudgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  noBudgetText: {
    flex: 1,
  },
});
