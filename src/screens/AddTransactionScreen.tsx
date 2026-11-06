import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Spacer, Divider, Card } from '@/components/ui';
import { KeypadCalculator } from '@/components/calculator';
import { CategoryIcon, DatePickerModal } from '@/components/common';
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
  isToday,
  isYesterday,
  formatCalendarDate,
} from '@/utils';
import {
  ArrowLeft,
  Tag,
  CreditCard,
  Check,
  ChevronDown,
  ChevronUp,
  Repeat,
  Globe,
  Store,
  SlidersHorizontal,
  Calendar,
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
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Date selection helpers
  const isTodaySelected = useMemo(() => isToday(occurredAt), [occurredAt]);
  const isYesterdaySelected = useMemo(() => isYesterday(occurredAt), [occurredAt]);
  const isCustomSelected = !isTodaySelected && !isYesterdaySelected;

  const handleSelectToday = () => {
    const now = new Date();
    const current = new Date(occurredAt || new Date().toISOString());
    const newDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      current.getHours(),
      current.getMinutes(),
      current.getSeconds()
    );
    setOccurredAt(newDate.toISOString());
  };

  const handleSelectYesterday = () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const current = new Date(occurredAt || new Date().toISOString());
    const newDate = new Date(
      yesterday.getFullYear(),
      yesterday.getMonth(),
      yesterday.getDate(),
      current.getHours(),
      current.getMinutes(),
      current.getSeconds()
    );
    setOccurredAt(newDate.toISOString());
  };

  const handleSelectCustomDate = (pickedDate: Date) => {
    const current = new Date(occurredAt || new Date().toISOString());
    const newDate = new Date(
      pickedDate.getFullYear(),
      pickedDate.getMonth(),
      pickedDate.getDate(),
      current.getHours(),
      current.getMinutes(),
      current.getSeconds()
    );
    setOccurredAt(newDate.toISOString());
  };

  const dateLabel = useMemo(() => {
    const d = new Date(occurredAt);
    if (isTodaySelected) {
      return `Today · ${d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}`;
    }
    if (isYesterdaySelected) {
      return `Yesterday · ${d.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' })}`;
    }
    return d.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, [occurredAt, isTodaySelected, isYesterdaySelected]);

  // Collapsible dropdown for optional payment, account, and note details
  const [isOptionsExpanded, setIsOptionsExpanded] = useState<boolean>(false);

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

        // Auto-expand optional section if transaction already has note or reference
        if (existing.referenceNumber || existing.note) {
          setIsOptionsExpanded(true);
        }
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

    // Auto-classification based on transaction name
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

  // Deduplicate accounts and payment methods defensively to prevent duplicates
  const uniqueAccounts = useMemo(() => {
    const seen = new Set<string>();
    return accounts.filter((a) => {
      const key = a.name.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [accounts]);

  const uniquePaymentMethods = useMemo(() => {
    const seen = new Set<string>();
    return paymentMethods.filter((p) => {
      const key = p.name.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [paymentMethods]);

  const selectedAccount = useMemo(
    () => uniqueAccounts.find((a) => a.id === selectedAccountId) || accounts[0],
    [uniqueAccounts, accounts, selectedAccountId]
  );

  const selectedMethod = useMemo(
    () => uniquePaymentMethods.find((p) => p.id === selectedPaymentMethodId) || paymentMethods[0],
    [uniquePaymentMethods, paymentMethods, selectedPaymentMethodId]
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
        accountId: selectedAccountId || (uniqueAccounts[0]?.id ?? 'acc_cash'),
        paymentMethodId: selectedPaymentMethodId || (uniquePaymentMethods[0]?.id ?? 'pm_cash'),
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
    <Screen padding="none" style={styles.screenContainer}>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <ArrowLeft size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h3" weight="700">
            {transactionId ? 'Edit Transaction' : type === 'expense' ? 'New Expense' : 'New Income'}
          </Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={isSubmitting}
            style={[styles.headerQuickSave, { backgroundColor: theme.colors.primary }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={0.8}
          >
            <Check size={18} color={theme.colors.textInverse} strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {/* Expense / Income Segment Switch */}
        <View style={[styles.typeSwitch, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
          <TouchableOpacity
            style={[
              styles.typeTab,
              type === 'expense' && { backgroundColor: theme.colors.expense },
            ]}
            onPress={() => handleTypeChange('expense')}
            activeOpacity={0.8}
          >
            <Text
              variant="captionMedium"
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
            activeOpacity={0.8}
          >
            <Text
              variant="captionMedium"
              weight="600"
              color={type === 'income' ? 'inverse' : 'secondary'}
            >
              Income
            </Text>
          </TouchableOpacity>
        </View>

        {/* Primary Amount Display with Currency Pill */}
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
              activeOpacity={0.7}
            >
              <Text variant="captionMedium" weight="700" color="brand">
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
              <Repeat size={13} color={theme.colors.textSecondary} style={{ marginRight: 6 }} />
              <Text variant="caption" color="secondary">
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

      <ScrollView
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Date of Expense / Income Selector */}
        <View style={styles.dateSelectorContainer}>
          <View style={styles.dateSectionHeader}>
            <View style={styles.dateLabelLeft}>
              <Calendar size={15} color={theme.colors.textSecondary} />
              <Text variant="captionMedium" color="muted" weight="700" style={{ marginLeft: 6, letterSpacing: 0.4 }}>
                DATE OF {type.toUpperCase()}
              </Text>
            </View>
            <Text variant="caption" color="secondary" weight="600">
              {dateLabel}
            </Text>
          </View>

          <Spacer y="xs" />

          <View style={styles.datePillsRow}>
            {/* Today Pill */}
            <TouchableOpacity
              style={[
                styles.datePill,
                isTodaySelected
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
              onPress={handleSelectToday}
              activeOpacity={0.7}
            >
              <Text
                variant="captionMedium"
                weight={isTodaySelected ? '700' : '500'}
                color={isTodaySelected ? 'inverse' : 'secondary'}
              >
                Today
              </Text>
            </TouchableOpacity>

            {/* Yesterday Pill */}
            <TouchableOpacity
              style={[
                styles.datePill,
                isYesterdaySelected
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
              onPress={handleSelectYesterday}
              activeOpacity={0.7}
            >
              <Text
                variant="captionMedium"
                weight={isYesterdaySelected ? '700' : '500'}
                color={isYesterdaySelected ? 'inverse' : 'secondary'}
              >
                Yesterday
              </Text>
            </TouchableOpacity>

            {/* Other / Custom Date Pill */}
            <TouchableOpacity
              style={[
                styles.datePill,
                styles.datePillCustom,
                isCustomSelected
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
              onPress={() => setDatePickerVisible(true)}
              activeOpacity={0.7}
            >
              <Calendar
                size={13}
                color={isCustomSelected ? theme.colors.textInverse : theme.colors.textSecondary}
                style={{ marginRight: 4 }}
              />
              <Text
                variant="captionMedium"
                weight={isCustomSelected ? '700' : '500'}
                color={isCustomSelected ? 'inverse' : 'secondary'}
                numberOfLines={1}
              >
                {isCustomSelected ? formatCalendarDate(occurredAt) : 'Pick Date'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <Spacer y="md" />

        {/* Category Selector Chips */}
        <View style={styles.sectionHeader}>
          <Tag size={15} color={theme.colors.textSecondary} />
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
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.catIconWrap,
                    { backgroundColor: isSelected ? cat.colorKey : theme.colors.surface },
                  ]}
                >
                  <CategoryIcon
                    iconKey={cat.iconKey}
                    size={13}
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

        {/* Name Input (formerly Merchant Name) */}
        <Input
          label="Name"
          placeholder="What was this for? (e.g. Groceries, Coffee, Swiggy)"
          value={merchant}
          onChangeText={handleMerchantChange}
          clearable
        />

        <Spacer y="md" />

        {/* Built-in Keypad Calculator */}
        <View style={styles.sectionHeader}>
          <Text variant="subtitle" weight="600">
            Keypad Calculator ({currencyMeta.symbol})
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

        <Spacer y="md" />

        {/* Optional Contents Dropdown / Accordion */}
        <Card variant="flat" padding="none" style={styles.optionsCard}>
          <TouchableOpacity
            style={styles.optionsHeader}
            onPress={() => setIsOptionsExpanded(!isOptionsExpanded)}
            activeOpacity={0.7}
          >
            <View style={styles.optionsHeaderLeft}>
              <View style={[styles.optionsIconBox, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <SlidersHorizontal size={16} color={theme.colors.textPrimary} />
              </View>
              <View style={styles.optionsHeaderTextCol}>
                <Text variant="captionMedium" weight="600">
                  Payment & Additional Details
                </Text>
                <Text variant="caption" color="secondary">
                  {selectedAccount?.name || 'Account'} · {selectedMethod?.name || 'Method'}
                </Text>
              </View>
            </View>

            <View style={[styles.optionsToggleBadge, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <Text variant="caption" weight="600" color="secondary">
                {isOptionsExpanded ? 'Hide' : 'Options'}
              </Text>
              {isOptionsExpanded ? (
                <ChevronUp size={14} color={theme.colors.textSecondary} />
              ) : (
                <ChevronDown size={14} color={theme.colors.textSecondary} />
              )}
            </View>
          </TouchableOpacity>

          {isOptionsExpanded && (
            <View style={[styles.optionsBody, { borderTopColor: theme.colors.border }]}>
              {/* Account Selector */}
              <Text variant="captionMedium" color="muted">
                ACCOUNT
              </Text>
              <Spacer y="xs" />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipsScroll}
              >
                {uniqueAccounts.map((acc) => {
                  const isSelected = acc.id === selectedAccountId;
                  return (
                    <TouchableOpacity
                      key={acc.id}
                      onPress={() => setSelectedAccountId(acc.id)}
                      style={[
                        styles.methodChip,
                        {
                          backgroundColor: isSelected ? theme.colors.primarySubtle : theme.colors.surfaceSubtle,
                          borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      {isSelected && <Check size={14} color={theme.colors.primary} style={{ marginRight: 4 }} />}
                      <Text
                        variant="captionMedium"
                        color={isSelected ? 'brand' : 'secondary'}
                        weight={isSelected ? '600' : '400'}
                      >
                        {acc.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Spacer y="md" />

              {/* Deduplicated Payment Methods */}
              <Text variant="captionMedium" color="muted">
                PAYMENT METHOD
              </Text>
              <Spacer y="xs" />
              <PaymentMethodSelector
                methods={uniquePaymentMethods}
                selectedMethodId={selectedPaymentMethodId}
                onSelectMethod={(id) => setSelectedPaymentMethodId(id)}
                isOnlineTransaction={isOnline}
              />

              <Spacer y="md" />

              {/* Purchase Channel */}
              <Text variant="captionMedium" color="muted">
                PURCHASE CHANNEL
              </Text>
              <Spacer y="xs" />
              <View style={styles.channelRow}>
                <TouchableOpacity
                  style={[
                    styles.channelPill,
                    !isOnline
                      ? { backgroundColor: theme.colors.primarySubtle, borderColor: theme.colors.primary }
                      : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
                  ]}
                  onPress={() => setIsOnline(false)}
                  activeOpacity={0.7}
                >
                  <Store size={15} color={!isOnline ? theme.colors.primary : theme.colors.textSecondary} />
                  <Text
                    variant="captionMedium"
                    weight="600"
                    color={!isOnline ? 'brand' : 'secondary'}
                  >
                    In-Store / Offline
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.channelPill,
                    isOnline
                      ? { backgroundColor: theme.colors.primarySubtle, borderColor: theme.colors.primary }
                      : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
                  ]}
                  onPress={() => setIsOnline(true)}
                  activeOpacity={0.7}
                >
                  <Globe size={15} color={isOnline ? theme.colors.primary : theme.colors.textSecondary} />
                  <Text
                    variant="captionMedium"
                    weight="600"
                    color={isOnline ? 'brand' : 'secondary'}
                  >
                    Online Purchase
                  </Text>
                </TouchableOpacity>
              </View>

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
            </View>
          )}
        </Card>

        <Spacer y="xl" />
      </ScrollView>

      {/* Sticky Convenient Bottom Action Bar */}
      <View
        style={[
          styles.bottomActionBar,
          {
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
          },
        ]}
      >
        <Button
          title={
            transactionId
              ? 'Update Transaction'
              : type === 'expense'
              ? `Record Expense · ${currencyMeta.symbol}${amountStr === '0' ? '0' : amountStr}`
              : `Record Income · ${currencyMeta.symbol}${amountStr === '0' ? '0' : amountStr}`
          }
          size="lg"
          variant="primary"
          loading={isSubmitting}
          onPress={handleSave}
          leadingIcon={<Check size={20} color={theme.colors.textInverse} strokeWidth={2.5} />}
        />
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

      {/* Date Picker Modal */}
      <DatePickerModal
        visible={datePickerVisible}
        selectedDate={new Date(occurredAt)}
        onSelectDate={handleSelectCustomDate}
        onClose={() => setDatePickerVisible(false)}
        title={type === 'expense' ? 'Date of Expense' : 'Date of Income'}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    padding: 6,
  },
  headerQuickSave: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typeSwitch: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
  },
  typeTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 9,
  },
  amountContainer: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  amountLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 6,
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  dateSelectorContainer: {
    marginBottom: 4,
  },
  dateSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 2,
  },
  dateLabelLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  datePillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  datePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  datePillCustom: {
    flex: 1.25,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryScroll: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  catIconWrap: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionsCard: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  optionsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
  },
  optionsHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionsIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionsHeaderTextCol: {
    flex: 1,
  },
  optionsToggleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 4,
  },
  optionsBody: {
    padding: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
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
    paddingVertical: 2,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  bottomActionBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
