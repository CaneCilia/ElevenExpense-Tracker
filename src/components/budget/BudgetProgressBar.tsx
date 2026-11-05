import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatRegionalCurrency } from '@/utils';
import { SupportedCurrency, BudgetTierLevel } from '@/types';

interface Props {
  spentMinor: number;
  limitMinor: number;
  percentageUsed: number;
  tier: BudgetTierLevel;
  currencyCode: SupportedCurrency;
  showDetails?: boolean;
}

export const BudgetProgressBar: React.FC<Props> = ({
  spentMinor,
  limitMinor,
  percentageUsed,
  tier,
  currencyCode,
  showDetails = true,
}) => {
  const { theme, isDark } = useTheme();

  const getTierColor = () => {
    switch (tier) {
      case 'safe':
        return '#10B981'; // Green
      case 'caution':
        return '#F59E0B'; // Yellow/Amber (50%)
      case 'warning':
        return '#F97316'; // Orange (75-90%)
      case 'exceeded':
        return '#EF4444'; // Red (100%+)
      default:
        return theme.colors.primary;
    }
  };

  const barColor = getTierColor();
  const cappedPercentage = Math.min(percentageUsed, 100);
  const remainingMinor = Math.max(0, limitMinor - spentMinor);

  return (
    <View style={styles.container}>
      {/* Track bar */}
      <View style={[styles.track, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${cappedPercentage}%`,
              backgroundColor: barColor,
            },
          ]}
        />
        {/* Threshold indicator tick at 50% */}
        <View style={[styles.tick, { left: '50%' }]} />
        {/* Threshold indicator tick at 75% */}
        <View style={[styles.tick, { left: '75%' }]} />
        {/* Threshold indicator tick at 90% */}
        <View style={[styles.tick, { left: '90%' }]} />
      </View>

      {showDetails && (
        <>
          <Spacer y="xs" />
          <View style={styles.detailsRow}>
            <Text variant="captionMedium" color="secondary">
              {formatRegionalCurrency(spentMinor, currencyCode)} spent ({percentageUsed}%)
            </Text>
            <Text
              variant="captionMedium"
              weight="600"
              style={{ color: tier === 'exceeded' ? '#EF4444' : theme.colors.textSecondary }}
            >
              {tier === 'exceeded'
                ? `Exceeded by ${formatRegionalCurrency(spentMinor - limitMinor, currencyCode)}`
                : `${formatRegionalCurrency(remainingMinor, currencyCode)} left`}
            </Text>
          </View>
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  track: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    position: 'relative',
  },
  fill: {
    height: '100%',
    borderRadius: 5,
  },
  tick: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
