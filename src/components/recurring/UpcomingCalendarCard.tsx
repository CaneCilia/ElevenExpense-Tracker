import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { RecurringExpense, SupportedCurrency } from '@/types';
import { formatRegionalCurrency } from '@/utils';
import { Calendar } from 'lucide-react-native';

interface CalendarEntry {
  date: string;
  items: RecurringExpense[];
  totalMinor: number;
}

interface Props {
  timeline: CalendarEntry[];
  currencyCode?: string;
}

export const UpcomingCalendarCard: React.FC<Props> = ({
  timeline,
  currencyCode = 'INR',
}) => {
  const { theme, isDark } = useTheme();

  if (timeline.length === 0) {
    return (
      <Card variant="elevated" padding="md" style={styles.card}>
        <View style={styles.emptyContainer}>
          <Calendar size={24} color={theme.colors.textMuted} />
          <Spacer y="xs" />
          <Text variant="caption" color="muted">
            No upcoming recurring commitments in the next 30 days.
          </Text>
        </View>
      </Card>
    );
  }

  // Display top 5 upcoming payment dates
  const preview = timeline.slice(0, 5);

  return (
    <Card variant="elevated" padding="md" style={styles.card}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Calendar size={18} color={theme.colors.primary} />
          <Spacer x="xs" />
          <Text variant="captionMedium" weight="700" color="secondary">
            UPCOMING PAYMENT CALENDAR
          </Text>
        </View>
        <Text variant="caption" color="muted">
          Next 30 Days
        </Text>
      </View>

      <Spacer y="sm" />

      {preview.map((entry, index) => {
        const dateObj = new Date(entry.date + 'T00:00:00Z');
        const dayStr = dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' });
        const weekday = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });

        return (
          <View key={entry.date}>
            {index > 0 && <Spacer y="sm" />}
            <View style={styles.entryRow}>
              {/* Date Box */}
              <View
                style={[
                  styles.dateBox,
                  { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' },
                ]}
              >
                <Text variant="caption" weight="700" color="primary">
                  {dayStr.split(' ')[0]}
                </Text>
                <Text variant="caption" color="muted" style={{ fontSize: 9 }}>
                  {weekday}
                </Text>
              </View>

              {/* Items in that date */}
              <View style={styles.namesColumn}>
                <Text variant="bodyMedium" weight="600" numberOfLines={1}>
                  {entry.items.map((i) => i.name).join(', ')}
                </Text>
                <Text variant="caption" color="muted">
                  {entry.date} • {entry.items.length} payment{entry.items.length > 1 ? 's' : ''}
                </Text>
              </View>

              {/* Subtotal */}
              <Text variant="bodyLarge" weight="700">
                {formatRegionalCurrency(entry.totalMinor, (currencyCode as SupportedCurrency))}
              </Text>
            </View>
          </View>
        );
      })}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateBox: {
    width: 44,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  namesColumn: {
    flex: 1,
    marginRight: 8,
  },
});
