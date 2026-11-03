import React, { useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Screen, Text, Card, Button, Spacer, Divider, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { useAccountStore, useTransactionStore } from '@/stores';
import { formatCurrency, parseCurrencyInput } from '@/utils';
import {
  Wallet,
  Landmark,
  CreditCard,
  Plus,
  ArrowLeft,
  X,
  Smartphone,
  Banknote,
  Building2,
} from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

export const AccountManagerScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { accounts, paymentMethods } = useAccountStore();
  const { transactions } = useTransactionStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [accountName, setAccountName] = useState('');
  const [accountType, setAccountType] = useState<'cash' | 'bank' | 'wallet' | 'credit'>('bank');
  const [openingBalance, setOpeningBalance] = useState('');

  // Calculate dynamic balance for each account:
  // Account Balance = Opening Balance + Account Incomes - Account Expenses
  const accountBalances = useMemo(() => {
    const balances = new Map<string, number>();

    for (const acc of accounts) {
      let balance = acc.openingBalanceMinor;
      const accTxs = transactions.filter((t) => t.accountId === acc.id);
      for (const tx of accTxs) {
        if (tx.type === 'income') {
          balance += tx.amountMinor;
        } else if (tx.type === 'expense') {
          balance -= tx.amountMinor;
        }
      }
      balances.set(acc.id, balance);
    }

    return balances;
  }, [accounts, transactions]);

  const getAccountIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return <Landmark size={20} color={theme.colors.primary} />;
      case 'credit':
        return <CreditCard size={20} color={theme.colors.warning} />;
      case 'wallet':
        return <Smartphone size={20} color={theme.colors.income} />;
      case 'cash':
      default:
        return <Banknote size={20} color={theme.colors.income} />;
    }
  };

  const getPaymentIcon = (type: string) => {
    switch (type) {
      case 'upi':
        return <Smartphone size={18} color={theme.colors.primary} />;
      case 'card':
      case 'credit_card':
        return <CreditCard size={18} color={theme.colors.warning} />;
      case 'bank_transfer':
        return <Building2 size={18} color={theme.colors.textSecondary} />;
      case 'cash':
      default:
        return <Banknote size={18} color={theme.colors.income} />;
    }
  };

  return (
    <Screen padding="none" scrollable>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h3" weight="600">
            Accounts & Wallets
          </Text>
          <View style={{ width: 28 }} />
        </View>
      </View>

      <Divider subtle />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Section: Accounts */}
        <View style={styles.sectionTitleRow}>
          <Text variant="captionMedium" color="muted">
            ACTIVE ACCOUNTS ({accounts.length})
          </Text>
        </View>
        <Spacer y="xs" />

        <Card variant="flat" padding="none">
          {accounts.map((acc, idx) => {
            const isLast = idx === accounts.length - 1;
            const currentBalance = accountBalances.get(acc.id) ?? acc.openingBalanceMinor;
            const isNegative = currentBalance < 0;

            return (
              <View key={acc.id}>
                <View style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceSubtle }]}>
                      {getAccountIcon(acc.accountType)}
                    </View>
                    <View>
                      <Text variant="bodyMedium" weight="600">
                        {acc.name}
                      </Text>
                      <Text variant="caption" color="muted">
                        Opening: {formatCurrency(acc.openingBalanceMinor)} • {acc.accountType.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemRight}>
                    <Text
                      variant="bodyMedium"
                      weight="700"
                      color={isNegative ? 'expense' : 'primary'}
                    >
                      {formatCurrency(currentBalance)}
                    </Text>
                    <Text variant="caption" color="muted">
                      Current Balance
                    </Text>
                  </View>
                </View>
                {!isLast && <Divider subtle />}
              </View>
            );
          })}
        </Card>

        <Spacer y="xl" />

        {/* Section: Payment Methods */}
        <View style={styles.sectionTitleRow}>
          <Text variant="captionMedium" color="muted">
            PAYMENT METHODS ({paymentMethods.length})
          </Text>
        </View>
        <Spacer y="xs" />

        <Card variant="flat" padding="none">
          {paymentMethods.map((pm, idx) => {
            const isLast = idx === paymentMethods.length - 1;

            return (
              <View key={pm.id}>
                <View style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <View style={[styles.iconCircle, { backgroundColor: theme.colors.surfaceSubtle }]}>
                      {getPaymentIcon(pm.type)}
                    </View>
                    <View>
                      <Text variant="bodyMedium" weight="600">
                        {pm.name}
                      </Text>
                      <Text variant="caption" color="muted">
                        {pm.type.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemRight}>
                    {pm.isDefault && <Badge label="Default" variant="income" />}
                  </View>
                </View>
                {!isLast && <Divider subtle />}
              </View>
            );
          })}
        </Card>

        <Spacer y="3xl" />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  sectionTitleRow: {
    paddingHorizontal: 4,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemRight: {
    alignItems: 'flex-end',
  },
});
