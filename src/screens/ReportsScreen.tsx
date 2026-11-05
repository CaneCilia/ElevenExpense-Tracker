import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Screen, Text, Card, Spacer, Divider } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useTransactionStore, useCategoryStore, useSettingsStore } from '@/stores';
import { DailyExpenseGraph } from '@/components/reports';
import {
  formatCurrency,
  formatRegionalCurrency,
  getPeriodBounds,
  calculateCategoryBreakdown,
  calculateSavingsRate,
  calculateDailyExpenseBreakdown,
  PeriodType,
} from '@/utils';
import {
  PieChart as PieIcon,
  Percent,
} from 'lucide-react-native';

export const ReportsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const { transactions, summary, fetchTransactions } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [period, setPeriod] = useState<PeriodType>('this_month');
  const [reportType, setReportType] = useState<'expense' | 'income'>('expense');

  useEffect(() => {
    fetchCategories();
    loadSettings();
  }, []);

  useEffect(() => {
    const bounds = getPeriodBounds(period);
    fetchTransactions({
      startDate: period === 'all' ? undefined : bounds.start,
      endDate: period === 'all' ? undefined : bounds.end,
    });
  }, [period]);

  const bounds = useMemo(() => getPeriodBounds(period), [period]);

  const categoryBreakdown = useMemo(() => {
    return calculateCategoryBreakdown(transactions, reportType);
  }, [transactions, reportType]);

  const dailyExpenseReport = useMemo(() => {
    return calculateDailyExpenseBreakdown(
      transactions,
      period === 'all' ? undefined : bounds.start,
      period === 'all' ? undefined : bounds.end
    );
  }, [transactions, bounds, period]);

  const savingsRate = useMemo(() => {
    return calculateSavingsRate(summary.totalIncomeMinor, summary.totalExpenseMinor);
  }, [summary]);

  return (
    <Screen padding="none" scrollable>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Title */}
        <View style={styles.header}>
          <Text variant="captionMedium" color="muted">
            FINANCIAL INSIGHTS
          </Text>
          <Text variant="h2" weight="700">
            Reports & Analysis
          </Text>
        </View>

        <Spacer y="sm" />

        {/* Period Selector Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodRow}
        >
          {(
            [
              { id: 'this_month', label: 'This Month' },
              { id: 'last_month', label: 'Last Month' },
              { id: 'this_year', label: 'This Year' },
              { id: 'all', label: 'All Time' },
            ] as const
          ).map((p) => {
            const isSelected = period === p.id;
            return (
              <TouchableOpacity
                key={p.id}
                onPress={() => setPeriod(p.id)}
                style={[
                  styles.periodTab,
                  isSelected
                    ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                    : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  variant="captionMedium"
                  weight={isSelected ? '600' : '400'}
                  color={isSelected ? 'inverse' : 'secondary'}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Spacer y="md" />

        {/* Cash Flow & Savings Summary Card */}
        <Card variant="flat" padding="lg" style={styles.summaryCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text variant="captionMedium" color="muted">
                SAVINGS RATE
              </Text>
              <Text variant="display" weight="700" color="income">
                {savingsRate}%
              </Text>
            </View>
            <View style={[styles.savingsIconCircle, { backgroundColor: theme.colors.incomeSubtle }]}>
              <Percent size={22} color={theme.colors.income} />
            </View>
          </View>

          <Spacer y="md" />
          <Divider subtle />
          <Spacer y="md" />

          {/* Income vs Expense Comparison Bar */}
          <Text variant="captionMedium" color="muted">
            CASH FLOW COMPARISON
          </Text>
          <Spacer y="xs" />

          {summary.totalIncomeMinor + summary.totalExpenseMinor > 0 ? (
            <View style={styles.barContainer}>
              <View
                style={[
                  styles.barSegment,
                  {
                    backgroundColor: theme.colors.income,
                    flex: Math.max(summary.totalIncomeMinor, 1),
                    borderTopLeftRadius: 6,
                    borderBottomLeftRadius: 6,
                  },
                ]}
              />
              <View
                style={[
                  styles.barSegment,
                  {
                    backgroundColor: theme.colors.expense,
                    flex: Math.max(summary.totalExpenseMinor, 1),
                    borderTopRightRadius: 6,
                    borderBottomRightRadius: 6,
                  },
                ]}
              />
            </View>
          ) : (
            <View style={[styles.barEmpty, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <Text variant="caption" color="muted">
                No transactions recorded in this period
              </Text>
            </View>
          )}

          <Spacer y="sm" />

          <View style={styles.flowMetricsRow}>
            <View style={styles.flowItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.income }]} />
              <Text variant="caption" color="secondary">
                Income: {formatRegionalCurrency(summary.totalIncomeMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
              </Text>
            </View>
            <View style={styles.flowItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.expense }]} />
              <Text variant="caption" color="secondary">
                Expenses: {formatRegionalCurrency(summary.totalExpenseMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
              </Text>
            </View>
          </View>
        </Card>

        <Spacer y="lg" />

        {/* Daily Expense Activity Graph */}
        <DailyExpenseGraph
          report={dailyExpenseReport}
          currencyCode={preferences.baseCurrency}
          numberFormat={preferences.numberFormat}
        />

        <Spacer y="xl" />

        {/* Category Breakdown Section */}
        <View style={styles.sectionHeader}>
          <Text variant="h3" weight="700">
            Category Breakdown
          </Text>

          {/* Type Switcher */}
          <View style={[styles.typeToggle, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
            <TouchableOpacity
              style={[
                styles.typeToggleBtn,
                reportType === 'expense' && { backgroundColor: theme.colors.expense },
              ]}
              onPress={() => setReportType('expense')}
              activeOpacity={0.8}
            >
              <Text
                variant="captionMedium"
                weight="600"
                color={reportType === 'expense' ? 'inverse' : 'secondary'}
              >
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeToggleBtn,
                reportType === 'income' && { backgroundColor: theme.colors.income },
              ]}
              onPress={() => setReportType('income')}
              activeOpacity={0.8}
            >
              <Text
                variant="captionMedium"
                weight="600"
                color={reportType === 'income' ? 'inverse' : 'secondary'}
              >
                Income
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Spacer y="sm" />

        {categoryBreakdown.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <PieIcon size={36} color={theme.colors.textMuted} />
            <Spacer y="sm" />
            <Text variant="body" color="secondary" align="center">
              No {reportType} transactions for {bounds.label}.
            </Text>
          </Card>
        ) : (
          <Card variant="flat" padding="none" style={styles.breakdownCard}>
            {categoryBreakdown.map((item, idx) => {
              const category = categories.find((c) => c.id === item.categoryId);
              const isLast = idx === categoryBreakdown.length - 1;
              const catColor = category?.colorKey || theme.colors.primary;

              return (
                <View key={item.categoryId}>
                  <View style={styles.categoryItem}>
                    {/* Rank & Icon */}
                    <View style={styles.catLeft}>
                      <Text variant="captionMedium" color="muted" style={styles.rankText}>
                        #{idx + 1}
                      </Text>
                      <View style={[styles.catIconWrap, { backgroundColor: catColor + '18' }]}>
                        <CategoryIcon
                          iconKey={category?.iconKey || 'MoreHorizontal'}
                          size={18}
                          color={catColor}
                        />
                      </View>
                      <View>
                        <Text variant="bodyMedium" weight="600">
                          {category?.name || 'General'}
                        </Text>
                        <Text variant="caption" color="muted">
                          {item.count} {item.count === 1 ? 'transaction' : 'transactions'}
                        </Text>
                      </View>
                    </View>

                    {/* Amount & Percentage */}
                    <View style={styles.catRight}>
                      <Text variant="bodyMedium" weight="700">
                        {formatRegionalCurrency(item.totalMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
                      </Text>
                      <Text variant="caption" color="secondary">
                        {item.percentage}%
                      </Text>
                    </View>
                  </View>

                  {/* Visual Progress Bar */}
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${Math.min(item.percentage, 100)}%`,
                          backgroundColor: catColor,
                        },
                      ]}
                    />
                  </View>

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
    paddingBottom: 24,
  },
  header: {
    paddingVertical: 2,
  },
  periodRow: {
    gap: 8,
    paddingVertical: 4,
  },
  periodTab: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  summaryCard: {
    borderRadius: 16,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barContainer: {
    flexDirection: 'row',
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginTop: 6,
  },
  barSegment: {
    height: '100%',
  },
  barEmpty: {
    height: 28,
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  flowMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  flowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  typeToggle: {
    flexDirection: 'row',
    borderRadius: 10,
    borderWidth: 1,
    padding: 2,
  },
  typeToggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
  },
  emptyCard: {
    borderRadius: 16,
    alignItems: 'center',
    paddingVertical: 36,
  },
  breakdownCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rankText: {
    width: 22,
  },
  catIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catRight: {
    alignItems: 'flex-end',
  },
  progressTrack: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.05)',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 2,
  },
});
