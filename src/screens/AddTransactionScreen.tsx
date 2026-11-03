import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Spacer, Divider } from '@/components/ui';
import { KeypadCalculator } from '@/components/calculator';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useTransactionStore, useCategoryStore, useAccountStore } from '@/stores';
import { parseCurrencyInput, formatCurrency } from '@/utils';
import { ArrowLeft, Tag, CreditCard, Check } from 'lucide-react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTransaction'>;

export const AddTransactionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme } = useTheme();
  const { transactionId, defaultType } = route.params || {};

  const { addTransaction, updateTransaction, transactions } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();

  const [type, setType] = useState<'expense' | 'income'>(defaultType || 'expense');
  const [amountStr, setAmountStr] = useState<string>('0');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState<string>(new Date().toISOString());
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchAccountsAndMethods();
  }, []);

  // When categories and accounts load, set defaults if not yet selected
  useEffect(() => {
    const filteredCats = categories.filter((c) => c.transactionType === type || c.transactionType === 'both');
    if (filteredCats.length > 0 && !selectedCategoryId) {
      setSelectedCategoryId(filteredCats[0].id);
    }
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
    if (paymentMethods.length > 0 && !selectedPaymentMethodId) {
      setSelectedPaymentMethodId(paymentMethods[0].id);
    }
  }, [categories, accounts, paymentMethods, type]);

  // If editing an existing transaction, populate state
  useEffect(() => {
    if (transactionId) {
      const existing = transactions.find((t) => t.id === transactionId);
      if (existing) {
        setType(existing.type);
        setAmountStr((existing.amountMinor / 100).toFixed(2));
        setSelectedCategoryId(existing.categoryId);
        setSelectedAccountId(existing.accountId);
        setSelectedPaymentMethodId(existing.paymentMethodId);
        setNote(existing.note || '');
        setOccurredAt(existing.occurredAt);
      }
    }
  }, [transactionId, transactions]);

  const handleTypeChange = (newType: 'expense' | 'income') => {
    setType(newType);
    const validForType = categories.filter(
      (c) => c.transactionType === newType || c.transactionType === 'both'
    );
    if (validForType.length > 0) {
      setSelectedCategoryId(validForType[0].id);
    }
  };

  const filteredCategories = categories.filter(
    (c) => c.transactionType === type || c.transactionType === 'both'
  );

  const handleSave = async () => {
    const amountMinor = parseCurrencyInput(amountStr);
    if (amountMinor <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an amount greater than zero.');
      return;
    }
    if (!selectedCategoryId) {
      Alert.alert('Select Category', 'Please select a category for this transaction.');
      return;
    }
    if (!selectedAccountId) {
      Alert.alert('Select Account', 'Please select an account.');
      return;
    }

    try {
      setIsSubmitting(true);
      if (transactionId) {
        await updateTransaction(transactionId, {
          type,
          amountMinor,
          categoryId: selectedCategoryId,
          accountId: selectedAccountId,
          paymentMethodId: selectedPaymentMethodId,
          note: note.trim() || undefined,
          occurredAt,
        });
      } else {
        await addTransaction({
          type,
          amountMinor,
          currencyCode: 'INR',
          categoryId: selectedCategoryId,
          accountId: selectedAccountId,
          paymentMethodId: selectedPaymentMethodId,
          occurredAt,
          note: note.trim() || undefined,
        });
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const parsedMinor = parseCurrencyInput(amountStr);

  return (
    <Screen padding="none" scrollable>
      {/* Top Header & Type Toggle */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
            <ArrowLeft size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h3" weight="600">
            {transactionId ? 'Edit Transaction' : 'New Transaction'}
          </Text>
          <Button
            title="Save"
            size="sm"
            loading={isSubmitting}
            onPress={handleSave}
            variant="primary"
          />
        </View>

        <Spacer y="sm" />

        {/* Expense / Income Segment Switch */}
        <View style={[styles.typeSwitch, { backgroundColor: theme.colors.surfaceSubtle }]}>
          <TouchableOpacity
            style={[
              styles.typeTab,
              type === 'expense' && { backgroundColor: theme.colors.expense },
            ]}
            onPress={() => handleTypeChange('expense')}
          >
            <Text
              weight="600"
              color={type === 'expense' ? 'inverse' : 'secondary'}
            >
              Expense
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeTab,
              type === 'income' && { backgroundColor: theme.colors.income },
            ]}
            onPress={() => handleTypeChange('income')}
          >
            <Text
              weight="600"
              color={type === 'income' ? 'inverse' : 'secondary'}
            >
              Income
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Amount Hero Section */}
      <View style={[styles.amountContainer, { backgroundColor: theme.colors.surface }]}>
        <Text variant="captionMedium" color="muted">
          AMOUNT
        </Text>
        <Spacer y="xs" />
        <View style={styles.amountDisplay}>
          <Text
            variant="display"
            weight="700"
            color={type === 'expense' ? 'expense' : 'income'}
          >
            {formatCurrency(parsedMinor)}
          </Text>
        </View>
      </View>

      <Divider subtle />

      <View style={styles.formContent}>
        {/* Category Selection */}
        <View style={styles.sectionHeader}>
          <Tag size={16} color={theme.colors.textSecondary} />
          <Text variant="subtitle" weight="600">
            Category
          </Text>
        </View>
        <Spacer y="xs" />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {filteredCategories.map((cat) => {
            const isSelected = cat.id === selectedCategoryId;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategoryId(cat.id)}
                activeOpacity={0.7}
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isSelected ? cat.colorKey : theme.colors.surface,
                    borderColor: isSelected ? cat.colorKey : theme.colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.catIconWrap,
                    { backgroundColor: isSelected ? 'rgba(255,255,255,0.25)' : cat.colorKey + '20' },
                  ]}
                >
                  <CategoryIcon
                    iconKey={cat.iconKey}
                    size={16}
                    color={isSelected ? '#FFFFFF' : cat.colorKey}
                  />
                </View>
                <Text
                  variant="captionMedium"
                  weight={isSelected ? '600' : '400'}
                  color={isSelected ? 'inverse' : 'primary'}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Spacer y="md" />

        {/* Account & Payment Method Row */}
        <View style={styles.sectionHeader}>
          <CreditCard size={16} color={theme.colors.textSecondary} />
          <Text variant="subtitle" weight="600">
            Payment Details
          </Text>
        </View>
        <Spacer y="xs" />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {paymentMethods.map((pm) => {
            const isSelected = pm.id === selectedPaymentMethodId;
            return (
              <TouchableOpacity
                key={pm.id}
                onPress={() => setSelectedPaymentMethodId(pm.id)}
                style={[
                  styles.methodChip,
                  {
                    backgroundColor: isSelected ? theme.colors.primarySubtle : theme.colors.surface,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                {isSelected && <Check size={14} color={theme.colors.primary} style={{ marginRight: 4 }} />}
                <Text
                  variant="captionMedium"
                  color={isSelected ? 'brand' : 'secondary'}
                  weight={isSelected ? '600' : '400'}
                >
                  {pm.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Spacer y="md" />

        {/* Note / Merchant Input */}
        <Input
          label="Note / Merchant"
          placeholder="e.g. Dinner with friends, Starbucks"
          value={note}
          onChangeText={setNote}
          clearable
        />

        <Spacer y="md" />

        {/* Built-in Keypad Calculator */}
        <View style={styles.sectionHeader}>
          <Text variant="subtitle" weight="600">
            Enter Amount
          </Text>
        </View>
        <Spacer y="xs" />
        <KeypadCalculator
          initialValue={amountStr === '0' ? '' : amountStr}
          onChangeAmount={(val) => setAmountStr(val)}
          onConfirm={(val) => {
            setAmountStr(val);
          }}
        />

        <Spacer y="xl" />
      </View>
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
  closeBtn: {
    padding: 4,
  },
  typeSwitch: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 10,
  },
  amountContainer: {
    paddingVertical: 20,
    alignItems: 'center',
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  formContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  catIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipsScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
});
