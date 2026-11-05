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
  classifyMerchant,
} from '@/utils';
import {
  ArrowLeft,
  Tag,
  CreditCard,
  Check,
  ChevronDown,
  Repeat,
  Globe,
  Store,
  Hash,
} from 'lucide-react-native';
import { CurrencySelectorModal } from '@/components/currency';
import { PaymentMethodSelector, DuplicateReviewModal } from '@/components/payment';
import { SupportedCurrency, CURRENCIES, DuplicateCandidate } from '@/types';

type Props = NativeStackScreenProps<RootStackParamList, 'AddTransaction'>;

export const AddTransactionScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme, isDark } = useTheme();
  const { transactionId, defaultType } = route.params || {};

  const { addTransaction, updateTransaction, transactions, checkDuplicates } = useTransactionStore();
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
  const [merchant, setMerchant] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [occurredAt, setOccurredAt] = useState<string>(new Date().toISOString());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Duplicate review modal state
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);
  const [detectedDuplicates, setDetectedDuplicates] = useState<DuplicateCandidate[]>([]);

  useEffect(() => {
    fetchCategories();
    fetchAccountsAndMethods(preferences.country);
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
        setMerchant(existing.merchant || '');
        setIsOnline(Boolean(existing.isOnline));
        setReferenceNumber(existing.referenceNumber || '');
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

  const handleMerchantChange = (text: string) => {
    setMerchant(text);
    if (!text.trim()) return;

    // Auto-classification
    const suggestion = classifyMerchant(text);
    if (suggestion.categoryId) {
      const matched = categories.find((c) => c.id === suggestion.categoryId);
      if (matched) {
        setSelectedCategoryId(matched.id);
      }
    }
    if (suggestion.isOnline !== undefined) {
      setIsOnline(suggestion.isOnline);
    }
  };

  const filteredCategories = categories.filter(
    (c) => c.transactionType === type || c.transactionType === 'both'
  );

  const inputMinor = parseCurrencyInput(amountStr);
  const isForeign = selectedCurrency !== preferences.baseCurrency;
  const currentRate = customRate !== undefined ? customRate : getRate(selectedCurrency, preferences.baseCurrency);
  const convertedBaseMinor = isForeign ? Math.round(inputMinor * currentRate) : inputMinor;

  const executeSave = async () => {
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
        merchant: merchant.trim() || undefined,
        isOnline,
        referenceNumber: referenceNumber.trim() || undefined,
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

    // Duplicate transaction check
    const duplicates = checkDuplicates({
      id: transactionId,
      amountMinor: convertedBaseMinor,
      occurredAt,
      merchant: merchant.trim() || undefined,
      referenceNumber: referenceNumber.trim() || undefined,
      categoryId: selectedCategoryId,
    });

    if (duplicates.length > 0 && duplicates[0].confidenceScore >= 70) {
      setDetectedDuplicates(duplicates);
      setDuplicateModalVisible(true);
      return;
    }

    await executeSave();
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

        {/* Primary Amount Display with Currency Badge */}
        <View style={styles.amountContainer}>
          <View style={styles.amountLabelRow}>
            <Text variant="captionMedium" color="muted">
              AMOUNT
            </Text>
            {/* Currency Pill Switcher */}
            <TouchableOpacity
              onPress={() => setCurrencyModalVisible(true)}
              style={[
                styles.currencySelectorPill,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text variant="captionMedium" weight="700">
                {currencyMeta.symbol}
              </Text>
              <Text variant="captionMedium" weight="600">
                {selectedCurrency}
              </Text>
              <ChevronDown size={14} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.amountDisplay}>
            <Text
              variant="display"
              weight="700"
              color={type === 'expense' ? 'expense' : 'income'}
            >
              {currencyMeta.symbol}
            </Text>
            <Text
              variant="display"
              weight="700"
              color={type === 'expense' ? 'expense' : 'income'}
              style={{ marginLeft: 6 }}
            >
              {amountStr}
            </Text>
          </View>

          {/* Foreign Currency Conversion Preview */}
          {isForeign && (
            <View
              style={[
                styles.conversionBadge,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Repeat size={14} color={theme.colors.textSecondary} style={{ marginRight: 6 }} />
              <Text variant="captionMedium" color="secondary">
                {formatConversionTrail(
                  convertedBaseMinor,
                  preferences.baseCurrency,
                  inputMinor,
                  selectedCurrency,
                  currentRate,
                  preferences.numberFormat
                ).compactSummary}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.formContent}>
        {/* Category Selector Chips */}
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
                style={[
                  styles.categoryPill,
                  {
                    backgroundColor: isSelected ? cat.colorKey + '20' : theme.colors.surfaceSubtle,
                    borderColor: isSelected ? cat.colorKey : theme.colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.catIconWrap,
                    { backgroundColor: isSelected ? cat.colorKey : theme.colors.surface },
                  ]}
                >
                  <CategoryIcon
                    iconKey={cat.iconKey}
                    size={14}
                    color={isSelected ? '#ffffff' : cat.colorKey}
                  />
                </View>
                <Text
                  variant="captionMedium"
                  weight={isSelected ? '600' : '400'}
                  color={isSelected ? 'primary' : 'secondary'}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Spacer y="md" />

        {/* Merchant Name Input with Auto-Classification */}
        <Input
          label="Merchant Name (e.g. Amazon, Tesco, Swiggy)"
          placeholder="Enter merchant or store name"
          value={merchant}
          onChangeText={handleMerchantChange}
          clearable
        />

        <Spacer y="sm" />

        {/* Channel Indicator: Online vs In-Store Toggle */}
        <View style={styles.channelRow}>
          <TouchableOpacity
            style={[
              styles.channelPill,
              !isOnline && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
              isOnline && { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
            onPress={() => setIsOnline(false)}
          >
            <Store size={15} color={!isOnline ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              variant="captionMedium"
              weight="600"
              color={!isOnline ? 'inverse' : 'secondary'}
            >
              In-Store / Offline
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.channelPill,
              isOnline && { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
              !isOnline && { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
            onPress={() => setIsOnline(true)}
          >
            <Globe size={15} color={isOnline ? '#ffffff' : theme.colors.textSecondary} />
            <Text
              variant="captionMedium"
              weight="600"
              color={isOnline ? 'inverse' : 'secondary'}
            >
              Online Purchase
            </Text>
          </TouchableOpacity>
        </View>

        <Spacer y="md" />

        {/* Account Selector */}
        <View style={styles.sectionHeader}>
          <CreditCard size={16} color={theme.colors.textSecondary} />
          <Text variant="subtitle" weight="600">
            Account & Payment Method
          </Text>
        </View>
        <Spacer y="xs" />

        {/* Account Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {accounts.map((acc) => {
            const isSelected = acc.id === selectedAccountId;
            return (
              <TouchableOpacity
                key={acc.id}
                onPress={() => setSelectedAccountId(acc.id)}
                style={[
                  styles.methodChip,
                  {
                    backgroundColor: isSelected ? theme.colors.primary + '18' : theme.colors.surfaceSubtle,
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                {isSelected && <Check size={14} color={theme.colors.primary} style={{ marginRight: 4 }} />}
                <Text
                  variant="captionMedium"
                  color={isSelected ? 'primary' : 'secondary'}
                  weight={isSelected ? '600' : '400'}
                >
                  {acc.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Spacer y="xs" />

        {/* Regional Payment Methods */}
        <PaymentMethodSelector
          methods={paymentMethods}
          selectedMethodId={selectedPaymentMethodId}
          onSelectMethod={(id) => setSelectedPaymentMethodId(id)}
          isOnlineTransaction={isOnline}
        />

        <Spacer y="md" />

        {/* Reference Number & Note */}
        <Input
          label="Payment Reference / UTR (Optional)"
          placeholder="e.g. UPI Ref, Card Auth Code"
          value={referenceNumber}
          onChangeText={setReferenceNumber}
          clearable
        />

        <Spacer y="sm" />

        <Input
          label="Transaction Note (Optional)"
          placeholder="e.g. Weekly family groceries, office lunch"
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

      {/* Duplicate Review Modal */}
      <DuplicateReviewModal
        visible={duplicateModalVisible}
        duplicates={detectedDuplicates}
        currencyCode={preferences.baseCurrency}
        onConfirmProceed={async () => {
          setDuplicateModalVisible(false);
          await executeSave();
        }}
        onCancel={() => setDuplicateModalVisible(false)}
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
    gap: 6,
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
  channelRow: {
    flexDirection: 'row',
    gap: 10,
  },
  channelPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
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
