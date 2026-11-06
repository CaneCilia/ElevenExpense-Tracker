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
  Plus,
  ArrowRight,
  Sun,
  Moon,
  Repeat,
  Globe,
  Target,
  Clock,
  ChevronRight,
  Sparkles,
} from 'lucide-react-native';
import { SupportedCurrency, CURRENCIES } from '@/types';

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
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });

  const currencySymbol = CURRENCIES[preferences.baseCurrency]?.symbol || '₹';

  return (
    <Screen padding="none" scrollable>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Top Header Bar */}
        <View style={styles.topBar}>
          <View>
            <Text variant="captionMedium" color="muted">
              {currentDateString.toUpperCase()}
            </Text>
            <Text variant="h2" weight="700">
              Overview
            </Text>
          </View>
          <View style={styles.topActions}>
            <View style={[styles.currencyChip, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
              <Text variant="caption" weight="700" color="brand">
                {preferences.baseCurrency}
              </Text>
            </View>
            <TouchableOpacity
              onPress={toggleMode}
              style={[styles.themeBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
              activeOpacity={0.7}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              {isDark ? (
                <Sun size={18} color={theme.colors.warning} />
              ) : (
                <Moon size={18} color={theme.colors.primary} />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Spacer y="md" />

        {/* Hero Financial Health Card */}
        <Card variant="flat" padding="lg" style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <Text variant="captionMedium" color="muted">
              NET CASH FLOW
            </Text>
            <View style={[styles.periodBadge, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <Text variant="caption" weight="600" color="secondary">
                {bounds.label}
              </Text>
            </View>
          </View>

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

          {/* Metrics Trio: Income, Expense & Today's Outflow */}
          <View style={styles.metricsTrioRow}>
            <View style={styles.trioCol}>
              <View style={styles.trioLabelRow}>
                <View style={[styles.trioDot, { backgroundColor: theme.colors.income }]} />
                <Text variant="caption" color="muted">
                  Income
                </Text>
              </View>
              <Text variant="bodyMedium" weight="700" color="income">
                +{formatRegionalCurrency(summary.totalIncomeMinor, preferences.baseCurrency, {
                  numberFormat: preferences.numberFormat,
                })}
              </Text>
            </View>

            <Divider orientation="vertical" />

            <View style={styles.trioCol}>
              <View style={styles.trioLabelRow}>
                <View style={[styles.trioDot, { backgroundColor: theme.colors.expense }]} />
                <Text variant="caption" color="muted">
                  Expenses
                </Text>
              </View>
              <Text variant="bodyMedium" weight="700" color="expense">
                -{formatRegionalCurrency(summary.totalExpenseMinor, preferences.baseCurrency, {
                  numberFormat: preferences.numberFormat,
                })}
              </Text>
            </View>

            <Divider orientation="vertical" />

            <View style={styles.trioCol}>
              <View style={styles.trioLabelRow}>
                <Clock size={11} color={theme.colors.textMuted} />
                <Text variant="caption" color="muted">
                  Today
                </Text>
              </View>
              <Text variant="bodyMedium" weight="700" color="secondary">
                {formatRegionalCurrency(todaySpendingMinor, preferences.baseCurrency, {
                  numberFormat: preferences.numberFormat,
                })}
              </Text>
            </View>
          </View>
        </Card>

        <Spacer y="md" />

        {/* Action Shortcuts Pill Row */}
        <View style={styles.actionShortcutsRow}>
          <TouchableOpacity
            style={[styles.primaryActionBtn, { backgroundColor: theme.colors.primary }]}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'expense' })}
            activeOpacity={0.8}
          >
            <Plus size={16} color={theme.colors.textInverse} strokeWidth={2.5} />
            <Text variant="captionMedium" weight="700" color="inverse" style={{ marginLeft: 4 }}>
              Add Expense
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.secondaryActionBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => navigation.navigate('AddTransaction', { defaultType: 'income' })}
            activeOpacity={0.7}
          >
            <Plus size={16} color={theme.colors.income} />
            <Text variant="captionMedium" weight="600" color="primary" style={{ marginLeft: 4 }}>
              Income
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconActionBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => navigation.navigate('Subscriptions')}
            activeOpacity={0.7}
          >
            <Repeat size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.iconActionBtn, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}
            onPress={() => navigation.navigate('OnlinePurchases')}
            activeOpacity={0.7}
          >
            <Globe size={16} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Urgent Recurring Reminders */}
        {recurringReminders.length > 0 && (
          <>
            <Spacer y="sm" />
            <RecurringReminderBanner
              reminders={recurringReminders}
              currencyCode={preferences.baseCurrency}
              onPressViewAll={() => navigation.navigate('Subscriptions')}
            />
          </>
        )}

        <Spacer y="md" />

        {/* Monthly Budget Cap Progress Card */}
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
              <ChevronRight size={14} color={theme.colors.primary} />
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
          <Text variant="h3" weight="700">
            Recent Transactions
          </Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('MainTabs', { screen: 'Ledger' })}
            style={styles.seeAllBtn}
            activeOpacity={0.7}
          >
            <Text variant="captionMedium" color="brand" weight="600">
              See All
            </Text>
            <ArrowRight size={13} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>

        <Spacer y="xs" />

        {recentTransactions.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Text variant="bodyMedium" color="muted" align="center">
              No transactions recorded yet this month.
            </Text>
            <Spacer y="xs" />
            <Text variant="caption" color="muted" align="center">
              Tap "Add Expense" above to start logging.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none" style={styles.transactionsCard}>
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
                        { backgroundColor: (category?.colorKey || '#64748B') + '15' },
                      ]}
                    >
                      <CategoryIcon
                        iconKey={category?.iconKey || 'MoreHorizontal'}
                        size={18}
                        color={category?.colorKey || '#64748B'}
                      />
                    </View>

                    <View style={styles.txDetails}>
                      <Text variant="bodyMedium" weight="600" numberOfLines={1}>
                        {tx.merchant || category?.name || 'General'}
                      </Text>
                      <Text variant="caption" color="muted" numberOfLines={1}>
                        {category?.name ? `${category.name} · ` : ''}{formatTime(tx.occurredAt)}
                      </Text>
                    </View>

                    <View style={styles.txAmountCol}>
                      <Text
                        variant="amountMedium"
                        weight="700"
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
                      ) : null}
                    </View>
                  </TouchableOpacity>
                  {!isLast && <Divider subtle />}
                </View>
              );
            })}
          </Card>
        )}

        <Spacer y="2xl" />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currencyChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroCard: {
    borderRadius: 16,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  periodBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  metricsTrioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trioCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  trioLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  trioDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  actionShortcutsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryActionBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
  },
  secondaryActionBtn: {
    flex: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  budgetCard: {
    borderRadius: 16,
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
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manageBudgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 6,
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
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  emptyCard: {
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 32,
  },
  transactionsCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  catIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
});
