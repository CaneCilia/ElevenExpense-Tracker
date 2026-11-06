import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text, Card, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { DailyExpenseReport, DailyExpenseItem, formatRegionalCurrency } from '@/utils';
import { SupportedCurrency, NumberFormatStyle } from '@/types';
import { BarChart3, TrendingUp, Calendar, Zap } from 'lucide-react-native';

interface DailyExpenseGraphProps {
  report: DailyExpenseReport;
  currencyCode?: string;
  numberFormat?: NumberFormatStyle;
}

const BAR_MAX_HEIGHT = 110;
const BAR_MIN_HEIGHT = 4;
const BAR_WIDTH = 28;
const BAR_GAP = 10;

export const DailyExpenseGraph: React.FC<DailyExpenseGraphProps> = ({
  report,
  currencyCode = 'INR',
  numberFormat = 'indian',
}) => {
  const { theme, isDark } = useTheme();
  const scrollViewRef = useRef<any>(null);

  // Default selection to current date (today) or active period day
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  useEffect(() => {
    if (report.days.length > 0) {
      // Prioritize current date (today) whenever it is present in the period
      const todayIndex = report.days.findIndex((d) => d.isToday);
      if (todayIndex >= 0) {
        setSelectedDayKey(report.days[todayIndex].dateKey);
      } else {
        const lastActiveIndex = [...report.days].reverse().findIndex((d) => d.totalMinor > 0);
        if (lastActiveIndex >= 0) {
          const originalIndex = report.days.length - 1 - lastActiveIndex;
          setSelectedDayKey(report.days[originalIndex].dateKey);
        } else {
          setSelectedDayKey(report.days[report.days.length - 1].dateKey);
        }
      }

      // Scroll to current date (today) or target day
      setTimeout(() => {
        const targetIdx = todayIndex >= 0 ? todayIndex : report.days.length - 1;
        if (targetIdx >= 0 && scrollViewRef.current) {
          const scrollX = Math.max(0, targetIdx * (BAR_WIDTH + BAR_GAP) - 80);
          scrollViewRef.current?.scrollTo({ x: scrollX, animated: false });
        }
      }, 100);
    }
  }, [report]);

  const todayItem = report.days.find((d) => d.isToday);
  const selectedItem =
    report.days.find((d) => d.dateKey === selectedDayKey) ||
    todayItem ||
    report.days[report.days.length - 1];

  const peakDayItem = report.peakDate ? report.days.find((d) => d.dateKey === report.peakDate) : null;

  if (report.days.length === 0 || report.totalExpenseMinor === 0) {
    return (
      <Card variant="flat" padding="lg" style={styles.emptyCard}>
        <View style={[styles.emptyIconBox, { backgroundColor: theme.colors.surfaceSubtle }]}>
          <BarChart3 size={24} color={theme.colors.textMuted} />
        </View>
        <Spacer y="sm" />
        <Text variant="bodyMedium" weight="600" align="center">
          No Daily Spending Recorded
        </Text>
        <Text variant="caption" color="muted" align="center">
          Expense transactions in this period will generate daily trend activity.
        </Text>
      </Card>
    );
  }

  return (
    <Card variant="elevated" padding="md" style={styles.container}>
      {/* Header and Summary Metrics */}
      <View style={styles.headerRow}>
        <View>
          <Text variant="captionMedium" color="muted">
            DAILY SPENDING PATTERNS
          </Text>
          <Text variant="h3" weight="700">
            Daily Trend
          </Text>
        </View>

        <View style={styles.statsBadges}>
          <View style={[styles.miniStatBadge, { backgroundColor: theme.colors.surfaceSubtle }]}>
            <Text variant="caption" color="muted">Avg: </Text>
            <Text variant="captionMedium" weight="700" color="primary">
              {formatRegionalCurrency(report.averageDailyExpenseMinor, currencyCode as SupportedCurrency, {
                numberFormat,
              })}
            </Text>
          </View>
        </View>
      </View>

      {/* Selected Day Inspect Callout */}
      {selectedItem && (
        <View
          style={[
            styles.inspectCallout,
            { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.inspectLeft}>
            <View style={styles.inspectDateRow}>
              <Calendar size={13} color={theme.colors.textSecondary} />
              <Text variant="captionMedium" weight="600" color="secondary">
                {selectedItem.label} ({selectedItem.shortDay})
              </Text>
              {selectedItem.isToday && (
                <View style={[styles.todayTag, { backgroundColor: theme.colors.primary }]}>
                  <Text variant="caption" weight="700" color="inverse" style={styles.todayTagText}>
                    TODAY
                  </Text>
                </View>
              )}
            </View>
            <Text variant="caption" color="muted">
              {selectedItem.count} {selectedItem.count === 1 ? 'transaction' : 'transactions'}
            </Text>
          </View>

          <View style={styles.inspectRight}>
            <Text variant="bodyMedium" weight="700" color={selectedItem.totalMinor > 0 ? 'expense' : 'secondary'}>
              {formatRegionalCurrency(selectedItem.totalMinor, currencyCode as SupportedCurrency, {
                numberFormat,
              })}
            </Text>
            {report.averageDailyExpenseMinor > 0 && selectedItem.totalMinor > 0 && (
              <Text variant="caption" color={selectedItem.totalMinor > report.averageDailyExpenseMinor ? 'expense' : 'success'}>
                {selectedItem.totalMinor > report.averageDailyExpenseMinor
                  ? `+${Math.round(((selectedItem.totalMinor - report.averageDailyExpenseMinor) / report.averageDailyExpenseMinor) * 100)}% vs avg`
                  : `${Math.round(((selectedItem.totalMinor - report.averageDailyExpenseMinor) / report.averageDailyExpenseMinor) * 100)}% vs avg`}
              </Text>
            )}
          </View>
        </View>
      )}

      <Spacer y="md" />

      {/* Horizontal Scrollable Daily Bar Graph */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chartScrollContent}
      >
        {report.days.map((item) => {
          const isSelected = item.dateKey === selectedDayKey;
          const isPeak = report.peakDate === item.dateKey && item.totalMinor > 0;
          const barHeight =
            report.maxDailyExpenseMinor > 0 && item.totalMinor > 0
              ? Math.max(BAR_MIN_HEIGHT, Math.round((item.totalMinor / report.maxDailyExpenseMinor) * BAR_MAX_HEIGHT))
              : BAR_MIN_HEIGHT;

          const dayNumber = item.dateKey.split('-')[2];

          return (
            <TouchableOpacity
              key={item.dateKey}
              activeOpacity={0.7}
              onPress={() => setSelectedDayKey(item.dateKey)}
              style={styles.barColumn}
            >
              {/* Peak indicator dot */}
              <View style={styles.peakSlot}>
                {isPeak && (
                  <View style={[styles.peakDot, { backgroundColor: theme.colors.expense }]} />
                )}
              </View>

              {/* Bar track and bar fill */}
              <View style={[styles.barSlot, { height: BAR_MAX_HEIGHT }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      height: barHeight,
                      backgroundColor: isSelected
                        ? theme.colors.expense
                        : item.totalMinor > 0
                        ? isDark ? '#EF4444' : '#DC2626'
                        : theme.colors.borderSubtle,
                      opacity: isSelected ? 1 : item.totalMinor > 0 ? 0.8 : 0.4,
                      borderRadius: 4,
                    },
                  ]}
                />
              </View>

              <Spacer y="xs" />

              {/* Day Number */}
              <View
                style={[
                  styles.dayLabelWrap,
                  isSelected && { backgroundColor: theme.colors.primary, borderRadius: 6 },
                ]}
              >
                <Text
                  variant="caption"
                  weight={isSelected || item.isToday ? '700' : '500'}
                  color={isSelected ? 'inverse' : item.isToday ? 'primary' : 'muted'}
                  style={styles.dayText}
                >
                  {dayNumber}
                </Text>
              </View>

              {/* Weekday abbreviation */}
              <Text variant="caption" color="muted" style={styles.shortDayText}>
                {item.shortDay.charAt(0)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Peak Day Footer Note if Available */}
      {peakDayItem && (
        <View style={styles.footerNoteRow}>
          <Zap size={12} color={theme.colors.expense} />
          <Text variant="caption" color="muted">
            Highest spending day:{' '}
            <Text variant="caption" weight="600" color="expense">
              {formatRegionalCurrency(peakDayItem.totalMinor, currencyCode as SupportedCurrency, {
                numberFormat,
              })}
            </Text>{' '}
            on {peakDayItem.label}
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statsBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  miniStatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  inspectCallout: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  inspectLeft: {
    gap: 2,
  },
  inspectDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  todayTag: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 4,
  },
  todayTagText: {
    fontSize: 9,
    lineHeight: 11,
  },
  inspectRight: {
    alignItems: 'flex-end',
    gap: 2,
  },
  chartScrollContent: {
    paddingHorizontal: 4,
    paddingBottom: 4,
    alignItems: 'flex-end',
  },
  barColumn: {
    width: BAR_WIDTH,
    marginRight: BAR_GAP,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  peakSlot: {
    height: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  peakDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  barSlot: {
    width: BAR_WIDTH,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: BAR_WIDTH - 6,
  },
  dayLabelWrap: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 22,
  },
  dayText: {
    fontSize: 11,
    lineHeight: 13,
  },
  shortDayText: {
    fontSize: 9,
    lineHeight: 11,
    marginTop: 1,
  },
  footerNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(0,0,0,0.06)',
  },
  emptyCard: {
    borderRadius: 14,
    alignItems: 'center',
    paddingVertical: 28,
  },
  emptyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
