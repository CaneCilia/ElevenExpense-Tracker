import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Target, PiggyBank, Calendar, TrendingUp } from 'lucide-react-native';
import { useTheme } from '@/theme';
import { WishlistInsights } from '@/types';
import { formatCurrency } from '@/utils';
import { Card, Text, Spacer } from '@/components/ui';

interface WishlistInsightsBannerProps {
  insights: WishlistInsights | null;
}

export const WishlistInsightsBanner: React.FC<WishlistInsightsBannerProps> = ({ insights }) => {
  const { theme } = useTheme();

  if (!insights) return null;

  return (
    <Card variant="elevated" style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconCircle}>
            <Target size={18} color={theme.colors.primary} />
          </View>
          <Text variant="caption" weight="bold" color="textMuted">
            WISHLIST & SAVINGS INTELLIGENCE
          </Text>
        </View>

        <View style={styles.fundingBadge}>
          <Text style={[styles.fundingBadgeText, { color: theme.colors.primary }]}>
            {insights.overallFundingPercentage}% Funded
          </Text>
        </View>
      </View>

      <Spacer size="sm" />

      {/* Metrics Row */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text variant="caption" color="textMuted">
            Total Target Value
          </Text>
          <Text variant="body" weight="bold">
            {formatCurrency(insights.totalWishlistValueMinor)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text variant="caption" color="textMuted">
            Current Saved
          </Text>
          <Text variant="body" weight="bold" style={{ color: theme.colors.income }}>
            {formatCurrency(insights.totalSavedAmountMinor)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text variant="caption" color="textMuted">
            Due in 30 Days
          </Text>
          <Text variant="body" weight="bold">
            {insights.upcomingPurchasesCount} items
          </Text>
        </View>
      </View>

      {insights.monthlySavingsRequiredMinor > 0 && (
        <View style={[styles.recommendationBanner, { borderTopColor: theme.colors.borderSubtle }]}>
          <PiggyBank size={15} color={theme.colors.primary} />
          <Text style={[styles.recommendationText, { color: theme.colors.textSecondary }]}>
            Recommended: Save{' '}
            <Text style={{ fontWeight: '700', color: theme.colors.primary }}>
              {formatCurrency(insights.monthlySavingsRequiredMinor)}/mo
            </Text>{' '}
            to achieve remaining active goals.
          </Text>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fundingBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
  },
  fundingBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  metricItem: {
    flex: 1,
  },
  recommendationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  recommendationText: {
    fontSize: 12,
    flex: 1,
    lineHeight: 16,
  },
});
