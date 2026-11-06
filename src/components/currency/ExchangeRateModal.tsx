import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
  Alert,
} from 'react-native';
import { X, RefreshCw, Check } from 'lucide-react-native';
import { useTheme } from '@/theme';
import { SupportedCurrency, ExchangeRate, CURRENCIES } from '@/types';

interface ExchangeRateModalProps {
  visible: boolean;
  baseCurrency: SupportedCurrency;
  rates: ExchangeRate[];
  onSaveRate: (base: SupportedCurrency, target: SupportedCurrency, rate: number) => Promise<void>;
  onClose: () => void;
}

const ALL_CURRENCIES: SupportedCurrency[] = ['INR', 'EUR', 'GBP', 'USD'];

export const ExchangeRateModal: React.FC<ExchangeRateModalProps> = ({
  visible,
  baseCurrency,
  rates,
  onSaveRate,
  onClose,
}) => {
  const { theme, isDark } = useTheme();
  const [editingRates, setEditingRates] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);

  // Filter foreign currencies relative to baseCurrency
  const foreignCurrencies = ALL_CURRENCIES.filter((c) => c !== baseCurrency);

  useEffect(() => {
    if (visible) {
      const initial: Record<string, string> = {};
      foreignCurrencies.forEach((fc) => {
        // Direct rate: 1 foreign = X base
        const match = rates.find(
          (r) => r.baseCurrency === fc && r.targetCurrency === baseCurrency
        );
        if (match) {
          initial[fc] = match.rate.toString();
        } else {
          // Check reciprocal
          const reciprocal = rates.find(
            (r) => r.baseCurrency === baseCurrency && r.targetCurrency === fc
          );
          if (reciprocal && reciprocal.rate > 0) {
            initial[fc] = (1 / reciprocal.rate).toFixed(4);
          } else {
            initial[fc] = '1.0';
          }
        }
      });
      setEditingRates(initial);
    }
  }, [visible, baseCurrency, rates]);

  const handleSave = async (foreignCurrency: SupportedCurrency) => {
    const valStr = editingRates[foreignCurrency];
    const val = parseFloat(valStr);
    if (isNaN(val) || val <= 0) {
      Alert.alert('Invalid Rate', 'Please enter a valid positive number for exchange rate.');
      return;
    }

    setSavingKey(foreignCurrency);
    try {
      await onSaveRate(foreignCurrency, baseCurrency, val);
      Alert.alert('Rate Saved', `1 ${foreignCurrency} = ${val} ${baseCurrency}`);
    } catch {
      Alert.alert('Error', 'Failed to save exchange rate.');
    } finally {
      setSavingKey(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
              ]}
            >
              <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
                <View>
                  <Text style={[styles.title, { color: theme.colors.textPrimary }]}>
                    Offline Exchange Rates
                  </Text>
                  <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
                    Base: {baseCurrency} ({CURRENCIES[baseCurrency]?.symbol})
                  </Text>
                </View>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <X size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollList} bounces={false}>
                <Text style={[styles.infoNote, { color: theme.colors.textSecondary }]}>
                  Specify the conversion rate to 1 {baseCurrency}. Transactions in foreign
                  currencies will use these rates for offline conversions.
                </Text>

                {foreignCurrencies.map((fc) => {
                  const meta = CURRENCIES[fc];
                  const currentRateVal = editingRates[fc] || '';
                  const isSaving = savingKey === fc;

                  return (
                    <View
                      key={fc}
                      style={[
                        styles.rateRow,
                        { borderBottomColor: isDark ? '#2D3748' : '#F1F5F9' },
                      ]}
                    >
                      <View style={styles.currInfo}>
                        <View style={[styles.symbolBadge, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
                          <Text style={[styles.symbolBadgeText, { color: theme.colors.textPrimary }]}>{meta.symbol}</Text>
                        </View>
                        <View>
                          <Text style={[styles.currName, { color: theme.colors.textPrimary }]}>
                            1 {fc} ({meta.symbol})
                          </Text>
                          <Text style={[styles.currSub, { color: theme.colors.textSecondary }]}>
                            = in {baseCurrency}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.inputAndButton}>
                        <TextInput
                          style={[
                            styles.input,
                            {
                              backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
                              color: theme.colors.textPrimary,
                              borderColor: theme.colors.border,
                            },
                          ]}
                          keyboardType="numeric"
                          value={currentRateVal}
                          onChangeText={(txt) =>
                            setEditingRates((prev) => ({ ...prev, [fc]: txt }))
                          }
                          placeholder="Rate"
                          placeholderTextColor={theme.colors.textMuted}
                        />

                        <TouchableOpacity
                          style={[
                            styles.saveBtn,
                            { backgroundColor: theme.colors.primary },
                          ]}
                          onPress={() => handleSave(fc)}
                          disabled={isSaving}
                        >
                          <Check size={16} color={theme.colors.textInverse} strokeWidth={2.5} />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  scrollList: {
    padding: 20,
    maxHeight: 400,
  },
  infoNote: {
    fontSize: 12,
    marginBottom: 16,
    lineHeight: 17,
  },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  currInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  symbolBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  symbolBadgeText: {
    fontSize: 14,
    fontWeight: '700',
  },
  currName: {
    fontSize: 15,
    fontWeight: '600',
  },
  currSub: {
    fontSize: 11,
    marginTop: 2,
  },
  inputAndButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    width: 90,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 8,
    textAlign: 'right',
    fontSize: 14,
    fontWeight: '600',
  },
  saveBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
