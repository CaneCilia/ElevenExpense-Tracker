import React from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Text } from '@/components/ui';
import { useTheme } from '@/theme';
import { PaymentMethod, PaymentChannel } from '@/types';
import {
  Smartphone,
  CreditCard,
  Building2,
  Wallet,
  Banknote,
  QrCode,
  Globe,
  HelpCircle,
} from 'lucide-react-native';

interface Props {
  methods: PaymentMethod[];
  selectedMethodId: string;
  onSelectMethod: (id: string) => void;
  isOnlineTransaction?: boolean;
}

export const PaymentMethodSelector: React.FC<Props> = ({
  methods,
  selectedMethodId,
  onSelectMethod,
  isOnlineTransaction = false,
}) => {
  const { theme } = useTheme();

  const getMethodIcon = (type: PaymentChannel, color: string) => {
    switch (type) {
      case 'upi':
        return <Smartphone size={16} color={color} />;
      case 'upi_qr':
        return <QrCode size={16} color={color} />;
      case 'debit_card':
      case 'credit_card':
        return <CreditCard size={16} color={color} />;
      case 'net_banking':
      case 'sepa_credit':
      case 'sepa_debit':
        return <Building2 size={16} color={color} />;
      case 'wallet':
        return <Wallet size={16} color={color} />;
      case 'cash':
        return <Banknote size={16} color={color} />;
      case 'apple_pay':
      case 'google_pay':
        return <Globe size={16} color={color} />;
      default:
        return <HelpCircle size={16} color={color} />;
    }
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollList}
    >
      {methods.map((pm) => {
        const isSelected = pm.id === selectedMethodId;
        const isMismatched = isOnlineTransaction && !pm.isOnlineSupported;

        return (
          <TouchableOpacity
            key={pm.id}
            activeOpacity={0.7}
            style={[
              styles.methodChip,
              {
                backgroundColor: isSelected
                  ? theme.colors.primary + '18'
                  : theme.colors.surfaceSubtle,
                borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                opacity: isMismatched ? 0.5 : 1,
              },
            ]}
            onPress={() => onSelectMethod(pm.id)}
          >
            {getMethodIcon(
              pm.type,
              isSelected ? theme.colors.primary : theme.colors.textSecondary
            )}
            <Text
              variant="captionMedium"
              weight={isSelected ? '600' : '400'}
              color={isSelected ? 'primary' : 'secondary'}
              style={styles.methodLabel}
            >
              {pm.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollList: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
  },
  methodLabel: {
    fontSize: 13,
  },
});
