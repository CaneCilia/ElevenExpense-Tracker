import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useTheme } from '@/theme';
import { CURRENCIES, SupportedCurrency, CurrencyMeta } from '@/types';

interface CurrencySelectorModalProps {
  visible: boolean;
  selectedCurrency: SupportedCurrency;
  onSelect: (currency: SupportedCurrency) => void;
  onClose: () => void;
  title?: string;
}

export const CurrencySelectorModal: React.FC<CurrencySelectorModalProps> = ({
  visible,
  selectedCurrency,
  onSelect,
  onClose,
  title = 'Select Currency',
}) => {
  const { theme, isDark } = useTheme();

  const currencyList = Object.values(CURRENCIES) as CurrencyMeta[];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
                <Text style={[styles.title, { color: theme.colors.textPrimary }]}>{title}</Text>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <X size={20} color={theme.colors.textSecondary} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.scrollList} bounces={false}>
                {currencyList.map((item) => {
                  const isSelected = item.code === selectedCurrency;
                  return (
                    <TouchableOpacity
                      key={item.code}
                      style={[
                        styles.itemRow,
                        {
                          borderBottomColor: isDark ? '#2D3748' : '#F1F5F9',
                          backgroundColor: isSelected
                            ? isDark
                              ? '#1E293B'
                              : '#F0FDF4'
                            : 'transparent',
                        },
                      ]}
                      onPress={() => {
                        onSelect(item.code);
                        onClose();
                      }}
                      activeOpacity={0.7}
                    >
                      <View style={styles.flagSymbolContainer}>
                        <Text style={styles.flagText}>{item.flag}</Text>
                        <View style={[styles.symbolBadge, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
                          <Text style={[styles.symbolText, { color: theme.colors.textPrimary }]}>
                            {item.symbol}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.textContainer}>
                        <Text style={[styles.currencyCode, { color: theme.colors.textPrimary }]}>
                          {item.code}
                        </Text>
                        <Text style={[styles.currencyName, { color: theme.colors.textSecondary }]}>
                          {item.name}
                        </Text>
                      </View>

                      {isSelected && (
                        <View style={[styles.checkContainer, { backgroundColor: theme.colors.primary }]}>
                          <Check size={16} color="#FFFFFF" />
                        </View>
                      )}
                    </TouchableOpacity>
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
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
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
  scrollList: {
    maxHeight: 340,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  flagSymbolContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 14,
  },
  flagText: {
    fontSize: 22,
  },
  symbolBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  symbolText: {
    fontSize: 15,
    fontWeight: '700',
  },
  textContainer: {
    flex: 1,
  },
  currencyCode: {
    fontSize: 16,
    fontWeight: '700',
  },
  currencyName: {
    fontSize: 13,
    marginTop: 2,
  },
  checkContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
