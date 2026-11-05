import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { Card, Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { RecurringReminder, SupportedCurrency } from '@/types';
import { formatRegionalCurrency } from '@/utils';
import { AlertCircle, Clock, ChevronRight } from 'lucide-react-native';

interface Props {
  reminders: RecurringReminder[];
  currencyCode?: string;
  onPressViewAll?: () => void;
  onPressPayItem?: (reminder: RecurringReminder) => void;
}

export const RecurringReminderBanner: React.FC<Props> = ({
  reminders,
  currencyCode = 'INR',
  onPressViewAll,
  onPressPayItem,
}) => {
  const { theme, isDark } = useTheme();

  // Find overdue and due today
  const urgentReminders = reminders.filter(
    (r) => r.urgency === 'overdue' || r.urgency === 'today' || r.urgency === 'upcoming_soon'
  );

  if (urgentReminders.length === 0) return null;

  const topUrgent = urgentReminders[0];
  const isOverdue = topUrgent.urgency === 'overdue';
  const isToday = topUrgent.urgency === 'today';

  const bgColor = isOverdue
    ? (isDark ? '#3E1B1B' : '#FEF2F2')
    : isToday
    ? (isDark ? '#3D2814' : '#FFFBEB')
    : (isDark ? '#1C2E4A' : '#EFF6FF');

  const borderColor = isOverdue
    ? theme.colors.expense
    : isToday
    ? '#F59E0B'
    : theme.colors.primary;

  const textColor = isOverdue
    ? theme.colors.expense
    : isToday
    ? '#D97706'
    : theme.colors.primary;

  return (
    <Card
      variant="outlined"
      padding="md"
      style={[
        styles.bannerCard,
        {
          backgroundColor: bgColor,
          borderColor,
        },
      ]}
    >
      <View style={styles.contentRow}>
        <View style={styles.iconContainer}>
          {isOverdue || isToday ? (
            <AlertCircle size={20} color={textColor} />
          ) : (
            <Clock size={20} color={textColor} />
          )}
        </View>

        <View style={styles.textContainer}>
          <Text variant="caption" weight="700" style={{ color: textColor }}>
            {isOverdue
              ? `OVERDUE PAYMENT (${Math.abs(topUrgent.daysDifference)} DAYS)`
              : isToday
              ? 'PAYMENT DUE TODAY'
              : `UPCOMING IN ${topUrgent.daysDifference} DAYS`}
          </Text>
          <Text variant="bodyMedium" weight="600" numberOfLines={1}>
            {topUrgent.name} • {formatRegionalCurrency(topUrgent.amountMinor, (topUrgent.currencyCode || currencyCode) as SupportedCurrency)}
          </Text>
          {urgentReminders.length > 1 && (
            <Text variant="caption" color="muted">
              +{urgentReminders.length - 1} other upcoming commitment{urgentReminders.length > 2 ? 's' : ''}
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            if (onPressPayItem && urgentReminders.length === 1) {
              onPressPayItem(topUrgent);
            } else if (onPressViewAll) {
              onPressViewAll();
            }
          }}
          activeOpacity={0.8}
        >
          <Text variant="captionMedium" weight="700" style={{ color: textColor }}>
            {urgentReminders.length === 1 ? 'Pay' : 'View'}
          </Text>
          <ChevronRight size={16} color={textColor} />
        </TouchableOpacity>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  bannerCard: {
    marginVertical: 8,
    borderWidth: 1,
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    marginRight: 10,
  },
  textContainer: {
    flex: 1,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
});
