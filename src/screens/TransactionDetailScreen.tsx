import React, { useMemo } from 'react';
import { View, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Card, Spacer, Divider } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useTransactionStore, useCategoryStore, useAccountStore } from '@/stores';
import { formatCurrency, formatTime, formatDateHeader } from '@/utils';
import {
  ArrowLeft,
  Copy,
  Trash2,
  Edit3,
  Calendar,
  CreditCard,
  Wallet,
  FileText,
  Hash,
} from 'lucide-react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'TransactionDetail'>;

export const TransactionDetailScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme } = useTheme();
  const { transactionId } = route.params;

  const { transactions, deleteTransaction, duplicateTransaction } = useTransactionStore();
  const { categories } = useCategoryStore();
  const { accounts, paymentMethods } = useAccountStore();

  const transaction = useMemo(() => {
    return transactions.find((t) => t.id === transactionId);
  }, [transactions, transactionId]);

  if (!transaction) {
    return (
      <Screen padding="md">
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Spacer y="2xl" />
        <Text variant="h2" align="center">
          Transaction Not Found
        </Text>
        <Spacer y="md" />
        <Button title="Go Back" onPress={() => navigation.goBack()} />
      </Screen>
    );
  }

  const category = categories.find((c) => c.id === transaction.categoryId);
  const account = accounts.find((a) => a.id === transaction.accountId);
  const paymentMethod = paymentMethods.find((p) => p.id === transaction.paymentMethodId);
  const isExpense = transaction.type === 'expense';

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction? You can undo this action immediately after.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteTransaction(transaction.id);
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleDuplicate = async () => {
    const duplicated = await duplicateTransaction(transaction.id);
    if (duplicated) {
      Alert.alert('Duplicated', 'Transaction duplicated successfully.');
      navigation.goBack();
    }
  };

  const formattedDate = new Date(transaction.occurredAt).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <Screen padding="none" scrollable>
      {/* Top Bar */}
      <View style={[styles.topBar, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={24} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text variant="h3" weight="600">
          Transaction Details
        </Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('AddTransaction', { transactionId: transaction.id })}
          style={styles.editHeaderBtn}
        >
          <Edit3 size={20} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Hero Amount Card */}
        <Card variant="elevated" padding="lg" style={styles.heroCard}>
          <View
            style={[
              styles.categoryCircle,
              { backgroundColor: (category?.colorKey || '#64748B') + '25' },
            ]}
          >
            <CategoryIcon
              iconKey={category?.iconKey || 'MoreHorizontal'}
              size={32}
              color={category?.colorKey || '#64748B'}
            />
          </View>

          <Spacer y="sm" />

          <Text variant="h2" weight="600">
            {category?.name || 'General'}
          </Text>

          <Spacer y="xs" />

          <Text
            variant="display"
            weight="700"
            color={isExpense ? 'expense' : 'income'}
          >
            {isExpense ? '-' : '+'}
            {formatCurrency(transaction.amountMinor)}
          </Text>

          <Spacer y="xs" />

          <Text variant="callout" color="muted">
            {transaction.type.toUpperCase()} • {transaction.currencyCode}
          </Text>
        </Card>

        <Spacer y="lg" />

        {/* Detail Rows */}
        <Card variant="flat" padding="md" style={styles.detailsCard}>
          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Calendar size={18} color={theme.colors.textSecondary} />
              <Text variant="bodyMedium" color="secondary">
                Date & Time
              </Text>
            </View>
            <View style={styles.detailValueRight}>
              <Text variant="bodyMedium" weight="500">
                {formattedDate}
              </Text>
              <Text variant="caption" color="muted">
                {formatTime(transaction.occurredAt)}
              </Text>
            </View>
          </View>

          <Divider subtle />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Wallet size={18} color={theme.colors.textSecondary} />
              <Text variant="bodyMedium" color="secondary">
                Account
              </Text>
            </View>
            <Text variant="bodyMedium" weight="500">
              {account?.name || 'Default Account'}
            </Text>
          </View>

          <Divider subtle />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <CreditCard size={18} color={theme.colors.textSecondary} />
              <Text variant="bodyMedium" color="secondary">
                Payment Method
              </Text>
            </View>
            <Text variant="bodyMedium" weight="500">
              {paymentMethod?.name || 'Cash'}
            </Text>
          </View>

          {transaction.note && (
            <>
              <Divider subtle />
              <View style={styles.detailRow}>
                <View style={styles.detailLabelRow}>
                  <FileText size={18} color={theme.colors.textSecondary} />
                  <Text variant="bodyMedium" color="secondary">
                    Note / Merchant
                  </Text>
                </View>
                <Text variant="bodyMedium" weight="500" style={styles.noteText}>
                  {transaction.note}
                </Text>
              </View>
            </>
          )}

          <Divider subtle />

          <View style={styles.detailRow}>
            <View style={styles.detailLabelRow}>
              <Hash size={18} color={theme.colors.textMuted} />
              <Text variant="caption" color="muted">
                Transaction ID
              </Text>
            </View>
            <Text variant="caption" color="muted">
              {transaction.id}
            </Text>
          </View>
        </Card>

        <Spacer y="xl" />

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <Button
            title="Duplicate Record"
            variant="secondary"
            leadingIcon={<Copy size={18} color={theme.colors.textPrimary} />}
            onPress={handleDuplicate}
            fullWidth
          />

          <Spacer y="sm" />

          <Button
            title="Delete Transaction"
            variant="danger"
            leadingIcon={<Trash2 size={18} color="#FFFFFF" />}
            onPress={handleDelete}
            fullWidth
          />
        </View>

        <Spacer y="3xl" />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backBtn: {
    padding: 4,
  },
  editHeaderBtn: {
    padding: 6,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: 28,
  },
  categoryCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsCard: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  detailLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailValueRight: {
    alignItems: 'flex-end',
  },
  noteText: {
    maxWidth: '60%',
    textAlign: 'right',
  },
  actionsContainer: {
    width: '100%',
  },
});
