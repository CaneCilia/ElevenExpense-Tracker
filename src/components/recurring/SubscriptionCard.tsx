import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Spacer, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  RecurringExpense,
  SupportedCurrency,
} from '@/types';
import {
  formatRegionalCurrency,
  evaluateRecurringReminder,
  normalizeMonthlyAmount,
} from '@/utils';
import {
  Calendar,
  CheckCircle2,
  PauseCircle,
  PlayCircle,
  Trash2,
  Edit2,
  Tv,
  Repeat,
} from 'lucide-react-native';

interface Props {
  item: RecurringExpense;
  categoryName?: string;
  accountName?: string;
  currencyCode?: string;
  onPressPay?: () => void;
  onPressEdit?: () => void;
  onPressToggleStatus?: () => void;
  onPressDelete?: () => void;
}

export const SubscriptionCard: React.FC<Props> = ({
  item,
  categoryName,
  currencyCode = 'INR',
  onPressPay,
  onPressEdit,
  onPressToggleStatus,
  onPressDelete,
}) => {
  const { theme, isDark } = useTheme();
  const reminder = evaluateRecurringReminder(item);
  const monthlyNormalized = normalizeMonthlyAmount(
    item.amountMinor,
    item.frequency,
    item.intervalCount,
    item.intervalUnit
  );

  const getUrgencyBadge = () => {
    if (item.status === 'paused') {
      return { label: 'PAUSED', bg: isDark ? '#3E2A12' : '#FEF3C7', color: '#D97706' };
    }
    if (item.status === 'cancelled') {
      return { label: 'CANCELLED', bg: theme.colors.surfaceSubtle, color: theme.colors.textMuted };
    }

    switch (reminder.urgency) {
      case 'overdue':
        return {
          label: `OVERDUE (${Math.abs(reminder.daysDifference)}d)`,
          bg: theme.colors.expenseSubtle,
          color: theme.colors.expense,
        };
      case 'today':
        return { label: 'DUE TODAY', bg: theme.colors.expenseSubtle, color: theme.colors.expense };
      case 'upcoming_soon':
        return {
          label: `DUE IN ${reminder.daysDifference}d`,
          bg: isDark ? '#1C2E4A' : '#EFF6FF',
          color: theme.colors.primary,
        };
      default:
        return {
          label: reminder.dueDate,
          bg: theme.colors.surfaceSubtle,
          color: theme.colors.textMuted,
        };
    }
  };

  const badge = getUrgencyBadge();

  return (
    <Card variant="elevated" padding="md" style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.leftInfo}>
          <View
            style={[
              styles.iconWrapper,
              { backgroundColor: item.isSubscription ? (isDark ? '#2D1F3D' : '#F3E8FF') : (isDark ? '#1E293B' : '#EEF2FF') },
            ]}
          >
            {item.isSubscription ? (
              <Tv size={20} color={isDark ? '#C084FC' : '#9333EA'} />
            ) : (
              <Repeat size={20} color={theme.colors.primary} />
            )}
          </View>
          <View style={styles.titleContainer}>
            <View style={styles.nameRow}>
              <Text variant="body" weight="600" numberOfLines={1}>
                {item.name}
              </Text>
              {item.subscriptionTier && (
                <Text variant="caption" color="muted" style={styles.tierText}>
                  • {item.subscriptionTier}
                </Text>
              )}
            </View>
            <Text variant="caption" color="muted">
              {categoryName ? `${categoryName} • ` : ''}
              {item.frequency.toUpperCase()}
              {item.frequency === 'custom' ? ` (${item.intervalCount} ${item.intervalUnit})` : ''}
            </Text>
          </View>
        </View>

        {/* Status / Urgency Badge */}
        <View style={[styles.badgePill, { backgroundColor: badge.bg }]}>
          <Text variant="caption" weight="700" style={{ color: badge.color, fontSize: 10 }}>
            {badge.label}
          </Text>
        </View>
      </View>

      <Spacer y="sm" />

      {/* Amount and Normalized Row */}
      <View style={styles.amountRow}>
        <View>
          <Text variant="amountLarge" weight="700">
            {formatRegionalCurrency(item.amountMinor, (item.currencyCode || currencyCode) as SupportedCurrency)}
          </Text>
          {item.frequency !== 'monthly' && (
            <Text variant="caption" color="muted">
              ~{formatRegionalCurrency(monthlyNormalized, (item.currencyCode || currencyCode) as SupportedCurrency)}/mo
            </Text>
          )}
        </View>

        <View style={styles.dueContainer}>
          <Calendar size={14} color={theme.colors.textMuted} />
          <Spacer x="xs" />
          <Text variant="caption" color="secondary">
            Next: {item.nextDueDate}
          </Text>
        </View>
      </View>

      <Spacer y="md" />

      {/* Action Footer */}
      <View style={[styles.actionsRow, { borderTopColor: theme.colors.borderSubtle }]}>
        <View style={styles.leftActions}>
          {onPressToggleStatus && (
            <TouchableOpacity onPress={onPressToggleStatus} style={styles.iconBtn}>
              {item.status === 'active' ? (
                <PauseCircle size={18} color="#D97706" />
              ) : (
                <PlayCircle size={18} color={theme.colors.income} />
              )}
              <Spacer x="xs" />
              <Text variant="caption" color={item.status === 'active' ? 'secondary' : 'income'}>
                {item.status === 'active' ? 'Pause' : 'Resume'}
              </Text>
            </TouchableOpacity>
          )}

          {onPressEdit && (
            <TouchableOpacity onPress={onPressEdit} style={styles.iconBtn}>
              <Edit2 size={16} color={theme.colors.textMuted} />
              <Spacer x="xs" />
              <Text variant="caption" color="muted">
                Edit
              </Text>
            </TouchableOpacity>
          )}

          {onPressDelete && (
            <TouchableOpacity onPress={onPressDelete} style={styles.iconBtn}>
              <Trash2 size={16} color={theme.colors.expense} />
            </TouchableOpacity>
          )}
        </View>

        {item.status === 'active' && onPressPay && (
          <TouchableOpacity
            onPress={onPressPay}
            style={[styles.payBtn, { backgroundColor: theme.colors.primary }]}
            activeOpacity={0.8}
          >
            <CheckCircle2 size={15} color={theme.colors.textInverse} strokeWidth={2} />
            <Spacer x="xs" />
            <Text variant="captionMedium" weight="600" color="inverse">
              Mark Paid
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leftInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconWrapper: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  titleContainer: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  tierText: {
    marginLeft: 4,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  dueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  leftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 6,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
});
