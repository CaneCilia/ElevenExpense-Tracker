import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Check, Trash2, Edit3, Tag } from 'lucide-react-native';
import { useTheme } from '@/theme';
import { PurchaseListItem, PurchasePriority } from '@/types';
import { formatCurrency } from '@/utils';
import { Badge } from '@/components/ui';

interface PurchaseItemRowProps {
  item: PurchaseListItem;
  onToggle: (id: string, isCompleted: boolean) => void;
  onDelete?: (id: string) => void;
  onEdit?: (item: PurchaseListItem) => void;
}

const PRIORITY_CONFIG: Record<PurchasePriority, { label: string; color: string; bg: string }> = {
  essential: { label: 'Essential', color: '#EF4444', bg: '#FEE2E2' },
  important: { label: 'Important', color: '#F59E0B', bg: '#FEF3C7' },
  optional: { label: 'Optional', color: '#3B82F6', bg: '#DBEAFE' },
  low: { label: 'Low', color: '#6B7280', bg: '#F3F4F6' },
};

export const PurchaseItemRow: React.FC<PurchaseItemRowProps> = ({
  item,
  onToggle,
  onDelete,
  onEdit,
}) => {
  const { theme, isDark } = useTheme();
  const priority = PRIORITY_CONFIG[item.priority] || PRIORITY_CONFIG.important;

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: item.isCompleted ? theme.colors.borderSubtle : theme.colors.border,
          opacity: item.isCompleted ? 0.75 : 1,
        },
      ]}
    >
      {/* Checkbox */}
      <TouchableOpacity
        style={[
          styles.checkbox,
          {
            borderColor: item.isCompleted ? theme.colors.income : theme.colors.border,
            backgroundColor: item.isCompleted ? theme.colors.income : 'transparent',
          },
        ]}
        onPress={() => onToggle(item.id, !item.isCompleted)}
        activeOpacity={0.7}
      >
        {item.isCompleted && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
      </TouchableOpacity>

      {/* Item info */}
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.name,
              {
                color: theme.colors.textPrimary,
                textDecorationLine: item.isCompleted ? 'line-through' : 'none',
              },
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <View style={styles.badgeGroup}>
            <Badge
              label={item.isCompleted ? 'Bought' : 'Pending'}
              variant={item.isCompleted ? 'income' : 'neutral'}
              size="sm"
            />
            <View
              style={[
                styles.priorityBadge,
                {
                  backgroundColor: isDark ? `${priority.color}33` : priority.bg,
                },
              ]}
            >
              <Text style={[styles.priorityText, { color: priority.color }]}>
                {priority.label}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Text style={[styles.quantityText, { color: theme.colors.textSecondary }]}>
            {item.quantity} {item.unit}
          </Text>

          {item.estimatedPriceMinor > 0 && (
            <Text style={[styles.priceText, { color: theme.colors.textMuted }]}>
              Est: {formatCurrency(item.estimatedPriceMinor)}
            </Text>
          )}

          {item.actualPriceMinor !== undefined && item.actualPriceMinor !== null && (
            <Text style={[styles.actualPriceText, { color: theme.colors.expense }]}>
              Paid: {formatCurrency(item.actualPriceMinor)}
            </Text>
          )}
        </View>

        {Boolean(item.notes) && (
          <Text style={[styles.notesText, { color: theme.colors.textMuted }]} numberOfLines={1}>
            📝 {item.notes}
          </Text>
        )}
      </View>

      {/* Action buttons */}
      <View style={styles.actions}>
        {onEdit && (
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => onEdit(item)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Edit3 size={16} color={theme.colors.textMuted} />
          </TouchableOpacity>
        )}
        {onDelete && (
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => onDelete(item.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={16} color={theme.colors.expense} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  name: {
    fontSize: 15,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  quantityText: {
    fontSize: 13,
    fontWeight: '500',
  },
  priceText: {
    fontSize: 13,
  },
  actualPriceText: {
    fontSize: 13,
    fontWeight: '600',
  },
  notesText: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 8,
  },
  iconBtn: {
    padding: 4,
  },
});
