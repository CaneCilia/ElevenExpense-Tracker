import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Text, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { AlertTriangle, AlertCircle, CheckCircle2, X } from 'lucide-react-native';
import { BudgetEvaluation } from '@/types';

interface Props {
  evaluation: BudgetEvaluation;
  onDismiss?: () => void;
}

export const BudgetAlertBanner: React.FC<Props> = ({ evaluation, onDismiss }) => {
  const { theme, isDark } = useTheme();

  if (evaluation.tier === 'safe') return null;

  const isExceeded = evaluation.isExceeded;
  const isHighWarning = evaluation.percentageUsed >= 90;
  const isWarning = evaluation.percentageUsed >= 75;

  const bannerColor = isExceeded
    ? '#EF4444'
    : isHighWarning
    ? '#EA580C'
    : isWarning
    ? '#F59E0B'
    : '#3B82F6';

  const title = isExceeded
    ? `Budget Exceeded (${evaluation.percentageUsed}%)`
    : `${evaluation.percentageUsed}% of Budget Utilised`;

  const description = isExceeded
    ? `Spending on ${evaluation.budget.name || 'this budget'} has exceeded its allocated limit.`
    : `You have reached ${evaluation.percentageUsed}% of ${evaluation.budget.name || 'your budget'}.`;

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: bannerColor + '18',
          borderColor: bannerColor + '50',
        },
      ]}
    >
      <View style={styles.iconWrap}>
        {isExceeded ? (
          <AlertCircle size={20} color={bannerColor} />
        ) : (
          <AlertTriangle size={20} color={bannerColor} />
        )}
      </View>

      <View style={styles.contentWrap}>
        <Text variant="captionMedium" weight="700" style={{ color: bannerColor }}>
          {title}
        </Text>
        <Text variant="captionSmall" color="secondary">
          {description}
        </Text>
      </View>

      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} style={styles.dismissBtn}>
          <X size={16} color={theme.colors.textMuted} />
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginVertical: 4,
    gap: 10,
  },
  iconWrap: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentWrap: {
    flex: 1,
  },
  dismissBtn: {
    padding: 4,
  },
});
