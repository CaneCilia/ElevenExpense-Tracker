import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text, Spacer, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatRegionalCurrency } from '@/utils';
import { PurchaseBudgetImpact, SupportedCurrency } from '@/types';
import { Target, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react-native';

interface Props {
  impact: PurchaseBudgetImpact;
  currencyCode: SupportedCurrency;
  isPostShopping?: boolean;
  actualTotalMinor?: number;
}

export const PurchaseBudgetPreviewCard: React.FC<Props> = ({
  impact,
  currencyCode,
  isPostShopping = false,
  actualTotalMinor,
}) => {
  const { theme, isDark } = useTheme();

  // If no category budget exists for this list, show informational card
  if (!impact.categoryLimitMinor || impact.categoryLimitMinor <= 0) {
    return (
      <Card variant="flat" padding="md" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.titleWithIcon}>
            <Target size={16} color={theme.colors.textSecondary} />
            <Text variant="captionMedium" weight="600" color="secondary">
              CATEGORY BUDGET INSIGHT
            </Text>
          </View>
          <Badge label="No Limit Set" variant="outline" size="sm" />
        </View>
        <Spacer y="xs" />
        <Text variant="captionMedium" color="muted">
          No active budget found for {impact.categoryName}. Set a category budget in the Budgets tab to track shopping limits.
        </Text>
      </Card>
    );
  }

  const costMinor = isPostShopping && actualTotalMinor !== undefined
    ? actualTotalMinor
    : impact.estimatedPurchaseMinor;

  const postShoppingRemaining = impact.availableBeforePurchaseMinor - costMinor;
  const isOverrun = postShoppingRemaining < 0;
  const overrunMinor = isOverrun ? Math.abs(postShoppingRemaining) : 0;

  return (
    <Card
      variant="outlined"
      padding="md"
      style={[
        styles.card,
        isOverrun && {
          borderColor: theme.colors.warning,
          backgroundColor: theme.colors.warning + '08',
        },
      ]}
    >
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleWithIcon}>
          <Target size={16} color={isOverrun ? theme.colors.warning : theme.colors.primary} />
          <Text variant="captionMedium" weight="700" color="secondary">
            {impact.categoryName.toUpperCase()} BUDGET INTEGRATION
          </Text>
        </View>

        <Badge
          label={isOverrun ? 'Potential Overrun' : 'Within Budget'}
          variant={isOverrun ? 'warning' : 'income'}
          size="sm"
        />
      </View>

      <Spacer y="sm" />

      {/* Grid of metrics: Available vs Cost vs Remaining */}
      <View style={styles.metricsGrid}>
        <View style={styles.metricItem}>
          <Text variant="captionSmall" color="muted">
            Available Budget
          </Text>
          <Spacer y="xs" />
          <Text variant="bodyMedium" weight="700">
            {formatRegionalCurrency(impact.availableBeforePurchaseMinor, currencyCode)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text variant="captionSmall" color="muted">
            {isPostShopping ? 'Actual Cost' : 'Estimated Cost'}
          </Text>
          <Spacer y="xs" />
          <Text variant="bodyMedium" weight="700" color={isOverrun ? 'expense' : 'secondary'}>
            {formatRegionalCurrency(costMinor, currencyCode)}
          </Text>
        </View>

        <View style={styles.metricItem}>
          <Text variant="captionSmall" color="muted">
            Remaining After
          </Text>
          <Spacer y="xs" />
          <Text
            variant="bodyMedium"
            weight="700"
            color={isOverrun ? 'expense' : 'income'}
          >
            {isOverrun
              ? `-${formatRegionalCurrency(overrunMinor, currencyCode)}`
              : formatRegionalCurrency(postShoppingRemaining, currencyCode)}
          </Text>
        </View>
      </View>

      {/* Overrun Warning Notice */}
      {isOverrun && (
        <>
          <Spacer y="sm" />
          <View style={[styles.alertNotice, { backgroundColor: theme.colors.warning + '18' }]}>
            <AlertTriangle size={15} color={theme.colors.warning} />
            <Text variant="captionSmall" weight="600" color="secondary" style={{ flex: 1, marginLeft: 6 }}>
              Warning: This purchase will exceed your {impact.categoryName} budget by {formatRegionalCurrency(overrunMinor, currencyCode)}.
            </Text>
          </View>
        </>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
  },
  alertNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderRadius: 8,
  },
});
