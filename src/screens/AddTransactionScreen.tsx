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
import {
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  useSettingsStore,
} from '@/stores';
import {
  parseCurrencyInput,
  formatRegionalCurrency,
  formatConversionTrail,
} from '@/utils';
import { ArrowLeft, Tag, CreditCard, Check, ChevronDown, Repeat } from 'lucide-react-native';
import { CurrencySelectorModal } from '@/components/currency';
import { SupportedCurrency, CURRENCIES } from '@/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTransaction'>;

export const AddTransactionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme, isDark } = useTheme();
  const { transactionId, defaultType } = route.params || {};

  const { addTransaction, updateTransaction, transactions } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { preferences, getRate, loadSettings } = useSettingsStore();

  const [type, setType] = useState<'expense' | 'income'>(defaultType || 'expense');
  const [amountStr, setAmountStr] = useState<string>('0');
  const [selectedCurrency, setSelectedCurrency] = useState<SupportedCurrency>(preferences.baseCurrency);
  const [customRate, setCustomRate] = useState<number | undefined>(undefined);
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);

  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState<string>(new Date().toISOString());
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchCategories();
    fetchAccountsAndMethods();
    loadSettings();
  }, []);

  // Update selectedCurrency if preferences load and no transaction is being edited
  useEffect(() => {
    if (!transactionId && preferences.baseCurrency) {
      setSelectedCurrency(preferences.baseCurrency);
    }
  }, [preferences.baseCurrency, transactionId]);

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
        if (existing.originalCurrency && existing.originalAmountMinor) {
          setSelectedCurrency(existing.originalCurrency as SupportedCurrency);
          setAmountStr((existing.originalAmountMinor / 100).toFixed(2));
          setCustomRate(existing.exchangeRate);
        } else {
          setSelectedCurrency((existing.currencyCode as SupportedCurrency) || preferences.baseCurrency);
          setAmountStr((existing.amountMinor / 100).toFixed(2));
        }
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

  const inputMinor = parseCurrencyInput(amountStr);
  const isForeign = selectedCurrency !== preferences.baseCurrency;
  const currentRate = customRate !== undefined ? customRate : getRate(selectedCurrency, preferences.baseCurrency);
  const convertedBaseMinor = isForeign ? Math.round(inputMinor * currentRate) : inputMinor;

  const handleSave = async () => {
    if (inputMinor <= 0) {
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
      const txPayload = {
        type,
        amountMinor: convertedBaseMinor,
        currencyCode: preferences.baseCurrency,
        originalAmountMinor: isForeign ? inputMinor : undefined,
        originalCurrency: isForeign ? selectedCurrency : undefined,
        exchangeRate: isForeign ? currentRate : undefined,
        categoryId: selectedCategoryId,
        accountId: selectedAccountId,
        paymentMethodId: selectedPaymentMethodId,
        occurredAt,
        note: note.trim() || undefined,
      };

      if (transactionId) {
        await updateTransaction(transactionId, txPayload);
      } else {
        await addTransaction(txPayload);
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const currencyMeta = CURRENCIES[selectedCurrency] || CURRENCIES.INR;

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

      {/* Amount Hero Section with Currency Selector */}
      <View style={[styles.amountContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.amountLabelRow}>
          <Text variant="captionMedium" color="muted">
            AMOUNT
          </Text>
          {/* Currency Switcher Pill */}
          <TouchableOpacity
            style={[
              styles.currencySelectorPill,
              {
                backgroundColor: isForeign
                  ? isDark
                    ? '#1E3A8A'
                    : '#EFF6FF'
                  : isDark
                  ? '#334155'
                  : '#F1F5F9',
                borderColor: isForeign ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => setCurrencyModalVisible(true)}
            activeOpacity={0.7}
          >
            <Text style={styles.pillFlag}>{currencyMeta.flag}</Text>
            <Text
              variant="captionMedium"
              weight="700"
              color={isForeign ? 'brand' : 'primary'}
            >
              {selectedCurrency}
            </Text>
            <ChevronDown size={14} color={isForeign ? theme.colors.primary : theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <Spacer y="xs" />

        <View style={styles.amountDisplay}>
          <Text
            variant="display"
            weight="700"
            color={type === 'expense' ? 'expense' : 'income'}
          >
            {formatRegionalCurrency(inputMinor, selectedCurrency, {
              numberFormat: preferences.numberFormat,
            })}
          </Text>
        </View>

        {/* Foreign Currency Conversion Trail Badge */}
        {isForeign && (
          <View
            style={[
              styles.conversionBadge,
              { backgroundColor: isDark ? '#1E293B' : '#F0FDF4', borderColor: isDark ? '#334155' : '#BBF7D0' },
            ]}
          >
            <Repeat size={14} color="#16A34A" />
            <Text variant="caption" weight="600" style={{ color: '#16A34A', marginLeft: 6 }}>
              ≈ {formatRegionalCurrency(convertedBaseMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
            </Text>
            <Text variant="caption" color="muted" style={{ marginLeft: 6 }}>
              (@ {currentRate.toFixed(2)})
            </Text>
          </View>
        )}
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
            Enter Amount ({currencyMeta.symbol})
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

      {/* Currency Selector Modal */}
      <CurrencySelectorModal
        visible={currencyModalVisible}
        selectedCurrency={selectedCurrency}
        onSelect={(newCurr) => setSelectedCurrency(newCurr)}
        onClose={() => setCurrencyModalVisible(false)}
        title="Transaction Currency"
      />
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
    paddingVertical: 18,
    alignItems: 'center',
  },
  amountLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  currencySelectorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  pillFlag: {
    fontSize: 14,
  },
  amountDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
  },
  conversionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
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
