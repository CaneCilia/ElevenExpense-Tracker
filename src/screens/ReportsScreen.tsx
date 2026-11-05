import React, { useState, useEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Screen, Text, Card, Spacer, Divider, Badge } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useTransactionStore, useCategoryStore, useSettingsStore } from '@/stores';
import { DailyExpenseGraph } from '@/components/reports';
import {
  formatCurrency,
  getPeriodBounds,
  calculateCategoryBreakdown,
  calculateSavingsRate,
  calculateDailyExpenseBreakdown,
  PeriodType,
} from '@/utils';
import {
  PieChart as PieIcon,
  TrendingUp,
  TrendingDown,
  Percent,
  Calendar,
} from 'lucide-react-native';

export const ReportsScreen: React.FC = () => {
  const { theme } = useTheme();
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

  const totalReportAmountMinor = useMemo(() => {
    return reportType === 'expense' ? summary.totalExpenseMinor : summary.totalIncomeMinor;
  }, [reportType, summary]);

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

        {/* Period Filter Badges */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodRow}
        >
          <Badge
            label="This Month"
            variant="neutral"
            selected={period === 'this_month'}
            onPress={() => setPeriod('this_month')}
          />
          <Badge
            label="Last Month"
            variant="neutral"
            selected={period === 'last_month'}
            onPress={() => setPeriod('last_month')}
          />
          <Badge
            label="This Year"
            variant="neutral"
            selected={period === 'this_year'}
            onPress={() => setPeriod('this_year')}
          />
          <Badge
            label="All Time"
            variant="neutral"
            selected={period === 'all'}
            onPress={() => setPeriod('all')}
          />
        </ScrollView>

        <Spacer y="md" />

        {/* Cash Flow & Savings Summary Card */}
        <Card variant="elevated" padding="lg">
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
              <Percent size={24} color={theme.colors.income} />
            </View>
          </View>

          <Spacer y="md" />
          <Divider subtle />
          <Spacer y="md" />

          {/* Income vs Expense Comparison Bar */}
          <Text variant="captionMedium" color="muted">
            INCOME VS EXPENSE CASH FLOW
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
                No activity recorded in this period
              </Text>
            </View>
          )}

          <Spacer y="sm" />

          <View style={styles.flowMetricsRow}>
            <View style={styles.flowItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.income }]} />
              <Text variant="caption" color="secondary">
                Income: {formatCurrency(summary.totalIncomeMinor)}
              </Text>
            </View>
            <View style={styles.flowItem}>
              <View style={[styles.dot, { backgroundColor: theme.colors.expense }]} />
              <Text variant="caption" color="secondary">
                Expense: {formatCurrency(summary.totalExpenseMinor)}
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
          <Text variant="h3" weight="600">
            Category Breakdown
          </Text>

          {/* Type Switcher */}
          <View style={[styles.typeToggle, { backgroundColor: theme.colors.surfaceSubtle }]}>
            <TouchableOpacity
              style={[
                styles.typeToggleBtn,
                reportType === 'expense' && { backgroundColor: theme.colors.expense },
              ]}
              onPress={() => setReportType('expense')}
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
            <PieIcon size={40} color={theme.colors.textMuted} />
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
                      <View style={[styles.catIconWrap, { backgroundColor: catColor + '25' }]}>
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
                      <Text variant="bodyMedium" weight="600">
                        {formatCurrency(item.totalMinor)}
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
  },
  header: {
    paddingVertical: 4,
  },
  periodRow: {
    gap: 8,
    paddingVertical: 4,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savingsIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  barContainer: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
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
  },
  typeToggle: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
  },
  typeToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  breakdownCard: {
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
    width: 20,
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
