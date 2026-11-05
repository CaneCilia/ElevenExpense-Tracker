import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { formatRegionalCurrency } from '@/utils';
import { SupportedCurrency } from '@/types';
import { Globe, Store, ArrowRight } from 'lucide-react-native';

interface Props {
  onlineExpenseMinor: number;
  offlineExpenseMinor: number;
  onlinePercentage: number;
  currencyCode: SupportedCurrency;
  onPressViewDetails?: () => void;
}

export const OnlineSpendingCard: React.FC<Props> = ({
  onlineExpenseMinor,
  offlineExpenseMinor,
  onlinePercentage,
  currencyCode,
  onPressViewDetails,
}) => {
  const { theme } = useTheme();

  const total = onlineExpenseMinor + offlineExpenseMinor;

  return (
    <Card variant="elevated" padding="md" style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Globe size={18} color={theme.colors.primary} />
          <Text variant="captionMedium" weight="600" color="secondary">
            CHANNEL BREAKDOWN
          </Text>
        </View>

        {onPressViewDetails && (
          <TouchableOpacity onPress={onPressViewDetails} style={styles.actionBtn}>
            <Text variant="captionMedium" color="primary" weight="600">
              Online Tracker
            </Text>
            <ArrowRight size={14} color={theme.colors.primary} />
          </TouchableOpacity>
        )}
      </View>

      <Spacer y="sm" />

      {/* Progress Bar Split */}
      <View style={[styles.barBackground, { backgroundColor: theme.colors.surfaceSubtle }]}>
        <View
          style={[
            styles.onlineFill,
            {
              width: `${Math.min(Math.max(onlinePercentage, 0), 100)}%`,
              backgroundColor: theme.colors.primary,
            },
          ]}
        />
      </View>

      <Spacer y="sm" />

      {/* Metrics Row */}
      <View style={styles.metricsRow}>
        {/* Online metric */}
        <View style={styles.metricItem}>
          <View style={styles.labelWithDot}>
            <View style={[styles.dot, { backgroundColor: theme.colors.primary }]} />
            <Text variant="captionMedium" color="muted">
              Online ({onlinePercentage}%)
            </Text>
          </View>
          <Spacer y="xs" />
          <Text variant="h3" weight="700">
            {formatRegionalCurrency(onlineExpenseMinor, currencyCode)}
          </Text>
        </View>

        {/* Offline metric */}
        <View style={styles.metricItem}>
          <View style={styles.labelWithDot}>
            <View style={[styles.dot, { backgroundColor: theme.colors.border }]} />
            <Text variant="captionMedium" color="muted">
              In-Store ({100 - onlinePercentage}%)
            </Text>
          </View>
          <Spacer y="xs" />
          <Text variant="h3" weight="700">
            {formatRegionalCurrency(offlineExpenseMinor, currencyCode)}
          </Text>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    borderRadius: 16,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  barBackground: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  onlineFill: {
    height: '100%',
    borderRadius: 5,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
  },
  labelWithDot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
