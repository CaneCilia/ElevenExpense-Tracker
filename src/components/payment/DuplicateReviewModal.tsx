import React from 'react';
import { View, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Text, Button, Card, Spacer, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { DuplicateCandidate } from '@/types';
import { formatRegionalCurrency, formatRegionalDate } from '@/utils';
import { AlertTriangle, X, Check, ArrowRight } from 'lucide-react-native';

interface Props {
  visible: boolean;
  duplicates: DuplicateCandidate[];
  currencyCode: string;
  onConfirmProceed: () => void;
  onCancel: () => void;
}

export const DuplicateReviewModal: React.FC<Props> = ({
  visible,
  duplicates,
  currencyCode,
  onConfirmProceed,
  onCancel,
}) => {
  const { theme, isDark } = useTheme();

  if (!visible || duplicates.length === 0) return null;

  const topDuplicate = duplicates[0];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleWrap}>
              <View style={[styles.iconBox, { backgroundColor: theme.colors.warning + '20' }]}>
                <AlertTriangle size={20} color={theme.colors.warning} />
              </View>
              <Text variant="h3" weight="600">
                Potential Duplicate
              </Text>
            </View>
            <TouchableOpacity onPress={onCancel} style={styles.closeBtn}>
              <X size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <Spacer y="sm" />

          <Text variant="body" color="secondary">
            A similar transaction is already recorded. Please review before proceeding to avoid double-counting.
          </Text>

          <Spacer y="md" />

          {/* Duplicate Details Card */}
          <ScrollView style={styles.scrollArea}>
            {duplicates.map((dup, idx) => (
              <Card
                key={idx}
                variant="outlined"
                padding="md"
                style={[styles.matchCard, { borderColor: theme.colors.warning + '60' }]}
              >
                <View style={styles.confidenceRow}>
                  <Badge
                    label={`${dup.confidenceScore}% Confidence`}
                    variant={dup.confidenceScore >= 90 ? 'expense' : 'warning'}
                    size="sm"
                  />
                  <Text variant="captionMedium" color="muted">
                    {formatRegionalDate(dup.matchedDate, 'DD/MM/YYYY')}
                  </Text>
                </View>

                <Spacer y="xs" />

                <Text variant="h3" weight="700" color="expense">
                  {formatRegionalCurrency(dup.amountMinor, currencyCode as any)}
                </Text>

                {dup.merchant && (
                  <Text variant="captionMedium" weight="600" color="primary">
                    Merchant: {dup.merchant}
                  </Text>
                )}

                <Spacer y="xs" />

                <Text variant="captionMedium" color="secondary">
                  Reason: {dup.reason}
                </Text>
              </Card>
            ))}
          </ScrollView>

          <Spacer y="lg" />

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            <Button
              title="Cancel & Edit"
              variant="outline"
              size="md"
              onPress={onCancel}
              style={{ flex: 1 }}
            />
            <Button
              title="Save Anyway"
              variant="primary"
              size="md"
              onPress={onConfirmProceed}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxHeight: '80%',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 6,
  },
  scrollArea: {
    maxHeight: 220,
  },
  matchCard: {
    marginBottom: 8,
  },
  confidenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
