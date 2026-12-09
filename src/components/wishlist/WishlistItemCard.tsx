import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import {
  Target,
  Calendar,
  PiggyBank,
  CheckCircle2,
  Trash2,
  Edit2,
  ChevronRight,
  ExternalLink,
} from 'lucide-react-native';
import { useTheme } from '@/theme';
import { WishlistItem, WishlistPriority } from '@/types';
import { formatCurrency, calculateWishlistProgress, calculateDaysRemaining } from '@/utils';
import { Card, Badge, Button } from '@/components/ui';

interface WishlistItemCardProps {
  item: WishlistItem;
  onPress: (id: string) => void;
  onAddSavings?: (item: WishlistItem) => void;
  onConvertToExpense?: (item: WishlistItem) => void;
  onDelete?: (id: string) => void;
}

const PRIORITY_CONFIG: Record<WishlistPriority, { label: string; color: string; bg: string }> = {
  essential: { label: 'Essential', color: '#EF4444', bg: '#FEE2E2' },
  important: { label: 'Important', color: '#F59E0B', bg: '#FEF3C7' },
  optional: { label: 'Optional', color: '#3B82F6', bg: '#DBEAFE' },
  low: { label: 'Low', color: '#6B7280', bg: '#F3F4F6' },
};

export const WishlistItemCard: React.FC<WishlistItemCardProps> = ({
  item,
  onPress,
  onAddSavings,
  onConvertToExpense,
  onDelete,
}) => {
  const { theme, isDark } = useTheme();

  const isPurchased = item.status === 'purchased';
  const progress = calculateWishlistProgress(item.estimatedPriceMinor, item.savedAmountMinor);
  const goalStatus = isPurchased || progress.isFullyFunded
    ? 'Achieved'
    : item.savedAmountMinor > 0
      ? 'Saved'
      : 'Planned';
  const dateInfo = calculateDaysRemaining(item.targetDate);
  const priority = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG.important;

  return (
    <Card
      variant="elevated"
      padding="none"
      style={styles.card}
      onPress={() => onPress(item.id)}
    >
      <View style={styles.container}>
        {/* Header: Title + Priority + Status */}
        <View style={styles.headerRow}>
          <View style={styles.titleInfo}>
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor: isPurchased
                    ? 'rgba(16, 185, 129, 0.12)'
                    : progress.isFullyFunded
                    ? 'rgba(99, 102, 241, 0.15)'
                    : 'rgba(245, 158, 11, 0.12)',
                },
              ]}
            >
              {isPurchased ? (
                <CheckCircle2 size={20} color={theme.colors.income} />
              ) : (
                <Target
                  size={20}
                  color={progress.isFullyFunded ? theme.colors.primary : '#F59E0B'}
                />
              )}
            </View>

            <View style={styles.titleTextWrapper}>
              <Text style={[styles.title, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                {item.name}
              </Text>
              {Boolean(item.categoryName) && (
                <Text style={[styles.categorySubtitle, { color: theme.colors.textMuted }]}>
                  {item.categoryName}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.badgeColumn}>
            <View
              style={[
                styles.priorityBadge,
                { backgroundColor: isDark ? `${priority.color}33` : priority.bg },
              ]}
            >
              <Text style={[styles.priorityText, { color: priority.color }]}>
                {priority.label}
              </Text>
            </View>

            <Badge
              label={goalStatus}
              variant={goalStatus === 'Achieved' ? 'income' : goalStatus === 'Saved' ? 'primary' : 'neutral'}
              size="sm"
              style={{ marginTop: 4 }}
            />
          </View>
        </View>

        {/* Description preview if present */}
        {Boolean(item.description) && (
          <Text style={[styles.description, { color: theme.colors.textSecondary }]} numberOfLines={2}>
            {item.description}
          </Text>
        )}

        {/* Target Date Pill */}
        {item.targetDate && !isPurchased && (
          <View style={styles.dateRow}>
            <Calendar size={13} color={dateInfo.isOverdue ? '#EF4444' : theme.colors.textMuted} />
            <Text
              style={[
                styles.dateText,
                { color: dateInfo.isOverdue ? '#EF4444' : theme.colors.textSecondary },
              ]}
            >
              Target: {item.targetDate} ({dateInfo.statusText})
            </Text>
          </View>
        )}

        {/* Savings Progress Section */}
        {!isPurchased && (
          <View style={styles.savingsSection}>
            <View style={styles.savingsLabels}>
              <View style={styles.savedLabelRow}>
                <PiggyBank size={14} color={theme.colors.primary} />
                <Text style={[styles.savedAmountText, { color: theme.colors.textPrimary }]}>
                  {formatCurrency(item.savedAmountMinor || 0)} saved of {formatCurrency(item.estimatedPriceMinor)}
                </Text>
              </View>
              <Text
                style={[
                  styles.fundingPercentText,
                  { color: progress.isFullyFunded ? theme.colors.income : theme.colors.primary },
                ]}
              >
                {progress.fundingPercentage}%
              </Text>
            </View>

            <View style={[styles.progressBarTrack, { backgroundColor: theme.colors.borderSubtle }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${progress.fundingPercentage}%`,
                    backgroundColor: progress.isFullyFunded ? theme.colors.income : theme.colors.primary,
                  },
                ]}
              />
            </View>
          </View>
        )}

        {/* Purchased display */}
        {isPurchased && item.actualPriceMinor !== undefined && (
          <View style={[styles.purchasedMetaRow, { borderTopColor: theme.colors.borderSubtle }]}>
            <Text style={[styles.purchasedMetaLabel, { color: theme.colors.textMuted }]}>
              Recorded Purchase Price:
            </Text>
            <Text style={[styles.purchasedPriceText, { color: theme.colors.expense }]}>
              {formatCurrency(item.actualPriceMinor)}
            </Text>
          </View>
        )}

        {/* Card Footer Actions */}
        {!isPurchased && (
          <View style={[styles.footerRow, { borderTopColor: theme.colors.borderSubtle }]}>
            <View style={styles.actionButtonGroup}>
              {onAddSavings && (
                <TouchableOpacity
                  style={[styles.quickActionBtn, { backgroundColor: 'rgba(99, 102, 241, 0.12)' }]}
                  onPress={() => onAddSavings(item)}
                >
                  <PiggyBank size={14} color={theme.colors.primary} />
                  <Text style={[styles.quickActionText, { color: theme.colors.primary }]}>
                    + Add Savings
                  </Text>
                </TouchableOpacity>
              )}

              {onConvertToExpense && (
                <TouchableOpacity
                  style={[styles.quickActionBtn, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}
                  onPress={() => onConvertToExpense(item)}
                >
                  <CheckCircle2 size={14} color={theme.colors.income} />
                  <Text style={[styles.quickActionText, { color: theme.colors.income }]}>
                    Mark Bought
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {onDelete && (
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => onDelete(item.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Trash2 size={16} color={theme.colors.expense} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  container: {
    padding: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  titleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  titleTextWrapper: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  categorySubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  badgeColumn: {
    alignItems: 'flex-end',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 10,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '500',
  },
  savingsSection: {
    marginBottom: 12,
  },
  savingsLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  savedLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  savedAmountText: {
    fontSize: 12,
    fontWeight: '600',
  },
  fundingPercentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  purchasedMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  purchasedMetaLabel: {
    fontSize: 12,
  },
  purchasedPriceText: {
    fontSize: 14,
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  quickActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  quickActionText: {
    fontSize: 12,
    fontWeight: '600',
  },
  deleteBtn: {
    padding: 6,
  },
});
