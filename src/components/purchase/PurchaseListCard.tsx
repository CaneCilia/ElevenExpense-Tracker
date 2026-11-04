import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ShoppingBag, CheckCircle2, Copy, Trash2, ChevronRight, AlertTriangle } from 'lucide-react-native';
import { useTheme } from '@/theme';
import { PurchaseListWithStats } from '@/types';
import { formatCurrency } from '@/utils';
import { Card, Badge } from '@/components/ui';

interface PurchaseListCardProps {
  list: PurchaseListWithStats;
  onPress: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onDelete?: (id: string) => void;
}

export const PurchaseListCard: React.FC<PurchaseListCardProps> = ({
  list,
  onPress,
  onDuplicate,
  onDelete,
}) => {
  const { theme, isDark } = useTheme();

  const isCompleted = list.status === 'completed';
  const isArchived = list.status === 'archived';
  const isOverBudget = list.budgetMinor > 0 && list.estimatedTotalMinor > list.budgetMinor;

  return (
    <Card
      variant="elevated"
      padding="none"
      style={styles.card}
      onPress={() => onPress(list.id)}
    >
      <View style={styles.container}>
        {/* Header row */}
        <View style={styles.headerRow}>
          <View style={styles.titleInfo}>
            <View style={styles.iconContainer}>
              <ShoppingBag size={20} color={isCompleted ? theme.colors.income : theme.colors.primary} />
            </View>
            <View style={styles.titleTextWrapper}>
              <Text style={[styles.title, { color: theme.colors.textPrimary }]} numberOfLines={1}>
                {list.name}
              </Text>
              {Boolean(list.categoryName) && (
                <Text style={[styles.categorySubtitle, { color: theme.colors.textMuted }]}>
                  {list.categoryName}
                </Text>
              )}
            </View>
          </View>

          <View style={styles.statusBadgeRow}>
            {isCompleted ? (
              <Badge variant="success" size="sm">
                Completed
              </Badge>
            ) : isArchived ? (
              <Badge variant="outline" size="sm">
                Archived
              </Badge>
            ) : (
              <Badge variant="primary" size="sm">
                Active
              </Badge>
            )}
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressSection}>
          <View style={styles.progressLabels}>
            <Text style={[styles.progressCount, { color: theme.colors.textSecondary }]}>
              {list.completedItems} of {list.totalItems} items completed
            </Text>
            <Text
              style={[
                styles.percentageText,
                { color: isCompleted ? theme.colors.income : theme.colors.primary },
              ]}
            >
              {list.progressPercentage}%
            </Text>
          </View>
          <View style={[styles.progressBarTrack, { backgroundColor: theme.colors.borderSubtle }]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${list.progressPercentage}%`,
                  backgroundColor: isCompleted ? theme.colors.income : theme.colors.primary,
                },
              ]}
            />
          </View>
        </View>

        {/* Financial metrics row */}
        <View style={[styles.metricsContainer, { borderTopColor: theme.colors.borderSubtle }]}>
          <View style={styles.metricCol}>
            <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
              {isCompleted ? 'Total Spent' : 'Est. Total'}
            </Text>
            <Text
              style={[
                styles.metricValue,
                { color: isCompleted ? theme.colors.expense : theme.colors.textPrimary },
              ]}
            >
              {formatCurrency(isCompleted && list.actualTotalMinor > 0 ? list.actualTotalMinor : list.estimatedTotalMinor)}
            </Text>
          </View>

          {list.budgetMinor > 0 && (
            <View style={styles.metricCol}>
              <Text style={[styles.metricLabel, { color: theme.colors.textMuted }]}>
                Planned Budget
              </Text>
              <Text style={[styles.metricValue, { color: theme.colors.textPrimary }]}>
                {formatCurrency(list.budgetMinor)}
              </Text>
            </View>
          )}

          {isOverBudget && (
            <View style={styles.warningContainer}>
              <AlertTriangle size={14} color="#EF4444" />
              <Text style={styles.warningText}>Over Budget</Text>
            </View>
          )}
        </View>

        {/* Footer Actions */}
        <View style={[styles.footerRow, { borderTopColor: theme.colors.borderSubtle }]}>
          <View style={styles.footerActionGroup}>
            {onDuplicate && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => onDuplicate(list.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Copy size={16} color={theme.colors.textMuted} />
                <Text style={[styles.actionBtnText, { color: theme.colors.textMuted }]}>
                  Duplicate
                </Text>
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                style={styles.actionBtn}
                onPress={() => onDelete(list.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Trash2 size={16} color={theme.colors.expense} />
                <Text style={[styles.actionBtnText, { color: theme.colors.expense }]}>
                  Delete
                </Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.openDetailsBtn}>
            <Text style={[styles.viewDetailsText, { color: theme.colors.primary }]}>View</Text>
            <ChevronRight size={16} color={theme.colors.primary} />
          </View>
        </View>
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
    marginBottom: 12,
  },
  titleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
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
  statusBadgeRow: {
    alignItems: 'flex-end',
  },
  progressSection: {
    marginBottom: 12,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressCount: {
    fontSize: 12,
    fontWeight: '500',
  },
  percentageText: {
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
  metricsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginBottom: 10,
  },
  metricCol: {
    flexDirection: 'column',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  warningContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  warningText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#EF4444',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerActionGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  openDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailsText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
