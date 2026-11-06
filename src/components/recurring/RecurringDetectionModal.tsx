import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, FlatList } from 'react-native';
import { Card, Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import { DetectedRecurringPattern, SupportedCurrency } from '@/types';
import { formatRegionalCurrency } from '@/utils';
import { Check, X, Repeat, ArrowRight, CalendarCheck } from 'lucide-react-native';

interface Props {
  visible: boolean;
  patterns: DetectedRecurringPattern[];
  currencyCode?: string;
  onConfirmPattern: (pattern: DetectedRecurringPattern) => void;
  onDismissPattern: (merchant: string) => void;
  onClose: () => void;
}

export const RecurringDetectionModal: React.FC<Props> = ({
  visible,
  patterns,
  currencyCode = 'INR',
  onConfirmPattern,
  onDismissPattern,
  onClose,
}) => {
  const { theme, isDark } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, { backgroundColor: theme.colors.surface }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleGroup}>
              <View style={[styles.iconBadge, { backgroundColor: isDark ? '#1E293B' : '#EEF2FF' }]}>
                <CalendarCheck size={20} color={theme.colors.primary} />
              </View>
              <View>
                <Text variant="h3" weight="700">
                  Recognized Subscriptions & Bills
                </Text>
                <Text variant="caption" color="muted">
                  Identified {patterns.length} recurring charges from your ledger records
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Spacer y="md" />

          {patterns.length === 0 ? (
            <View style={styles.emptyView}>
              <Repeat size={32} color={theme.colors.textMuted} />
              <Spacer y="sm" />
              <Text variant="bodyMedium" color="muted" align="center">
                No recurring bills recognized yet. Repeated transactions (such as utilities, memberships, or streaming services) will appear here for review.
              </Text>
            </View>
          ) : (
            <FlatList
              data={patterns}
              keyExtractor={(item) => item.merchant}
              ItemSeparatorComponent={() => <Spacer y="sm" />}
              renderItem={({ item }) => (
                <Card variant="outlined" padding="md" style={styles.patternCard}>
                  <View style={styles.patternHeader}>
                    <View style={styles.patternLeft}>
                      <Text variant="body" weight="700">
                        {item.merchant}
                      </Text>
                      <Text variant="caption" color="muted">
                        Recorded {item.occurrences} times • {item.frequency.toUpperCase()} schedule
                      </Text>
                    </View>

                    <Text variant="amountMedium" weight="700">
                      {formatRegionalCurrency(item.averageAmountMinor, (item.currencyCode || currencyCode) as SupportedCurrency)}
                    </Text>
                  </View>

                  <Spacer y="sm" />

                  <View style={styles.actionsRow}>
                    <TouchableOpacity
                      style={[styles.dismissBtn, { borderColor: theme.colors.borderSubtle }]}
                      onPress={() => onDismissPattern(item.merchant)}
                    >
                      <Text variant="caption" color="muted">
                        Dismiss
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.acceptBtn, { backgroundColor: theme.colors.primary }]}
                      onPress={() => onConfirmPattern(item)}
                      activeOpacity={0.8}
                    >
                      <Check size={14} color={theme.colors.textInverse} strokeWidth={2.5} />
                      <Spacer x="xs" />
                      <Text variant="captionMedium" weight="600" color="inverse">
                        Track Bill
                      </Text>
                    </TouchableOpacity>
                  </View>
                </Card>
              )}
            />
          )}

          <Spacer y="md" />

          <TouchableOpacity
            style={[styles.doneBtn, { backgroundColor: theme.colors.surfaceSubtle }]}
            onPress={onClose}
          >
            <Text variant="bodyMedium" weight="600" color="secondary">
              Close
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  closeBtn: {
    padding: 6,
  },
  emptyView: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  patternCard: {
    borderWidth: 1,
  },
  patternHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  patternLeft: {
    flex: 1,
    marginRight: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
  },
  dismissBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  doneBtn: {
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
});
