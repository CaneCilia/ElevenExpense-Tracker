import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Card, Spacer, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  usePurchaseStore,
  useAccountStore,
  useCategoryStore,
  useTransactionStore,
  useBudgetStore,
  useSettingsStore,
} from '@/stores';
import { ExpenseGenerationMode, CompletePurchaseItemPrice } from '@/types';
import { formatCurrency, toMinorUnits, toMajorUnits, validatePurchaseConversion } from '@/utils';
import { PurchaseBudgetPreviewCard } from '@/components/budget';
import {
  ArrowLeft,
  CheckCircle2,
  Receipt,
  Layers,
  CreditCard,
  Building2,
  Calendar,
  Check,
} from 'lucide-react-native';

interface ItemPriceInputState {
  itemId: string;
  name: string;
  quantity: number;
  unit: string;
  isIncluded: boolean;
  actualPriceInput: string;
}

export const CompletePurchaseScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<any, any>>();
  const listId = route.params?.listId as string;

  const { activeList, currentItems, selectList, completePurchase } = usePurchaseStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { transactions, fetchTransactions } = useTransactionStore();
  const { evaluatePurchaseImpact, fetchBudgets } = useBudgetStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [mode, setMode] = useState<ExpenseGenerationMode>('single');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>('');
  const [purchaseNote, setPurchaseNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [itemInputs, setItemInputs] = useState<ItemPriceInputState[]>([]);

  useEffect(() => {
    if (listId) {
      selectList(listId);
      fetchAccountsAndMethods();
      fetchCategories();
      fetchBudgets();
      fetchTransactions();
      loadSettings();
    }
  }, [listId]);

  // Initialize accounts and item inputs once activeList / items are loaded
  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
    if (paymentMethods.length > 0 && !selectedPaymentMethodId) {
      const defaultMethod = paymentMethods.find((m) => m.isDefault) || paymentMethods[0];
      setSelectedPaymentMethodId(defaultMethod.id);
    }
  }, [accounts, paymentMethods]);

  useEffect(() => {
    if (currentItems.length > 0 && itemInputs.length === 0) {
      const initial = currentItems.map((item) => ({
        itemId: item.id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        isIncluded: item.isCompleted,
        actualPriceInput:
          item.actualPriceMinor !== undefined && item.actualPriceMinor !== null
            ? (item.actualPriceMinor / 100).toString()
            : item.estimatedPriceMinor > 0
            ? (item.estimatedPriceMinor / 100).toString()
            : '',
      }));
      setItemInputs(initial);

      if (activeList) {
        const completedCount = currentItems.filter((i) => i.isCompleted).length;
        setPurchaseNote(`Shopping list: ${activeList.name} (${completedCount} items)`);
      }
    }
  }, [currentItems, activeList]);

  const handleToggleInclude = (itemId: string) => {
    setItemInputs((prev) =>
      prev.map((item) =>
        item.itemId === itemId ? { ...item, isIncluded: !item.isIncluded } : item
      )
    );
  };

  const handlePriceChange = (itemId: string, text: string) => {
    setItemInputs((prev) =>
      prev.map((item) =>
        item.itemId === itemId ? { ...item, actualPriceInput: text } : item
      )
    );
  };

  // Compute live total
  const calculatedTotalMinor = useMemo(() => {
    return itemInputs.reduce((sum, item) => {
      if (!item.isIncluded) return sum;
      const parsed = item.actualPriceInput ? toMinorUnits(item.actualPriceInput) : 0;
      return sum + (parsed > 0 ? parsed : 0);
    }, 0);
  }, [itemInputs]);

  const includedCount = useMemo(() => {
    return itemInputs.filter((i) => i.isIncluded).length;
  }, [itemInputs]);

  // Post-shopping category budget evaluation
  const listCategory = categories.find((c) => c.id === activeList?.categoryId);
  const budgetImpact = useMemo(() => {
    return evaluatePurchaseImpact(
      activeList?.categoryId,
      calculatedTotalMinor,
      transactions,
      listCategory?.name || 'Category'
    );
  }, [activeList?.categoryId, calculatedTotalMinor, transactions, listCategory]);

  const handleConfirmPurchase = async () => {
    if (!activeList) return;

    if (!selectedAccountId) {
      Alert.alert('Required', 'Please select an account for this payment.');
      return;
    }

    if (!selectedPaymentMethodId) {
      Alert.alert('Required', 'Please select a payment method.');
      return;
    }

    const itemPrices: CompletePurchaseItemPrice[] = itemInputs.map((item) => ({
      itemId: item.itemId,
      actualPriceMinor: item.actualPriceInput ? toMinorUnits(item.actualPriceInput) : 0,
      isIncluded: item.isIncluded,
    }));

    const validation = validatePurchaseConversion(
      {
        listId,
        accountId: selectedAccountId,
        paymentMethodId: selectedPaymentMethodId,
        mode,
        itemPrices,
        note: purchaseNote,
      },
      activeList,
      currentItems
    );

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      await completePurchase({
        listId,
        accountId: selectedAccountId,
        paymentMethodId: selectedPaymentMethodId,
        mode,
        itemPrices,
        note: purchaseNote,
      });

      // Refresh global transaction records to update dashboard and ledger immediately
      await fetchTransactions();

      Alert.alert(
        'Purchase Recorded!',
        `Successfully generated ${
          mode === 'single' ? '1 consolidated expense' : `${includedCount} itemized expenses`
        } totaling ${formatCurrency(calculatedTotalMinor)}.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to complete purchase.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Screen style={styles.screenContainer}>
      {/* Top Navbar */}
      <View style={[styles.navBar, { borderBottomColor: theme.colors.borderSubtle }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text variant="h3" weight="bold">
            Complete Purchase
          </Text>
          <Text variant="caption" color="textMuted">
            {activeList?.name || 'Enter final prices & payment'}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Step 1: Mode Selection */}
        <Text variant="caption" weight="bold" color="textMuted" style={styles.sectionHeader}>
          1. EXPENSE RECORDING MODE
        </Text>

        <View style={styles.modeSelectionRow}>
          <TouchableOpacity
            style={[
              styles.modeCard,
              {
                backgroundColor:
                  mode === 'single' ? 'rgba(99, 102, 241, 0.12)' : theme.colors.surface,
                borderColor: mode === 'single' ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => setMode('single')}
            activeOpacity={0.7}
          >
            <Receipt size={22} color={mode === 'single' ? theme.colors.primary : theme.colors.textMuted} />
            <Spacer size="xs" />
            <Text variant="body" weight="bold" style={{ color: mode === 'single' ? theme.colors.primary : theme.colors.textPrimary }}>
              Single Expense
            </Text>
            <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 2 }}>
              1 consolidated transaction for the total amount
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.modeCard,
              {
                backgroundColor:
                  mode === 'itemized' ? 'rgba(99, 102, 241, 0.12)' : theme.colors.surface,
                borderColor: mode === 'itemized' ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => setMode('itemized')}
            activeOpacity={0.7}
          >
            <Layers size={22} color={mode === 'itemized' ? theme.colors.primary : theme.colors.textMuted} />
            <Spacer size="xs" />
            <Text variant="body" weight="bold" style={{ color: mode === 'itemized' ? theme.colors.primary : theme.colors.textPrimary }}>
              Itemized Expenses
            </Text>
            <Text variant="caption" color="textMuted" align="center" style={{ marginTop: 2 }}>
              Individual expense record for each purchased item
            </Text>
          </TouchableOpacity>
        </View>

        <Spacer size="md" />

        {/* Step 2: Items and Actual Prices */}
        <View style={styles.sectionRowWithCount}>
          <Text variant="caption" weight="bold" color="textMuted">
            2. ENTER ACTUAL PRICES ({includedCount} SELECTED)
          </Text>
        </View>

        <Card variant="flat" padding="none" style={styles.itemsCard}>
          {itemInputs.map((item, index) => (
            <View
              key={item.itemId}
              style={[
                styles.itemRow,
                {
                  borderBottomColor: theme.colors.borderSubtle,
                  borderBottomWidth: index === itemInputs.length - 1 ? 0 : 1,
                  opacity: item.isIncluded ? 1 : 0.5,
                },
              ]}
            >
              {/* Checkbox */}
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  {
                    borderColor: item.isIncluded ? theme.colors.income : theme.colors.border,
                    backgroundColor: item.isIncluded ? theme.colors.income : 'transparent',
                  },
                ]}
                onPress={() => handleToggleInclude(item.itemId)}
              >
                {item.isIncluded && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
              </TouchableOpacity>

              {/* Info */}
              <View style={styles.itemInfo}>
                <Text
                  variant="body"
                  weight="semibold"
                  numberOfLines={1}
                  style={{ textDecorationLine: item.isIncluded ? 'none' : 'line-through' }}
                >
                  {item.name}
                </Text>
                <Text variant="caption" color="textMuted">
                  {item.quantity} {item.unit}
                </Text>
              </View>

              {/* Price input */}
              <View style={styles.priceInputWrapper}>
                <Text style={[styles.currencyPrefix, { color: theme.colors.textMuted }]}>₹</Text>
                <Input
                  placeholder="0.00"
                  keyboardType="numeric"
                  value={item.actualPriceInput}
                  onChangeText={(val) => handlePriceChange(item.itemId, val)}
                  editable={item.isIncluded}
                  style={styles.priceInputField}
                />
              </View>
            </View>
          ))}
        </Card>

        <Spacer size="md" />

        {/* Step 3: Account & Payment Method */}
        <Text variant="caption" weight="bold" color="textMuted" style={styles.sectionHeader}>
          3. PAYMENT ACCOUNT & METHOD
        </Text>

        <Card variant="default" style={styles.paymentCard}>
          {/* Account selector */}
          <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 6 }}>
            Select Account
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {accounts.map((acc) => {
              const isSelected = selectedAccountId === acc.id;
              return (
                <TouchableOpacity
                  key={acc.id}
                  style={[
                    styles.selectableChip,
                    {
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                    },
                  ]}
                  onPress={() => setSelectedAccountId(acc.id)}
                >
                  <Building2 size={16} color={isSelected ? theme.colors.primary : theme.colors.textMuted} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                      marginLeft: 6,
                    }}
                  >
                    {acc.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Spacer size="sm" />

          {/* Payment method selector */}
          <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 6 }}>
            Payment Method
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
            {paymentMethods.map((pm) => {
              const isSelected = selectedPaymentMethodId === pm.id;
              return (
                <TouchableOpacity
                  key={pm.id}
                  style={[
                    styles.selectableChip,
                    {
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                    },
                  ]}
                  onPress={() => setSelectedPaymentMethodId(pm.id)}
                >
                  <CreditCard size={16} color={isSelected ? theme.colors.primary : theme.colors.textMuted} />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                      marginLeft: 6,
                    }}
                  >
                    {pm.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <Spacer size="sm" />

          <Input
            label="Transaction Note"
            placeholder="Add a note or leave default"
            value={purchaseNote}
            onChangeText={setPurchaseNote}
          />
        </Card>

        <Spacer size="lg" />

        {/* Category Budget Post-Shopping Impact */}
        <PurchaseBudgetPreviewCard
          impact={budgetImpact}
          currencyCode={preferences.baseCurrency}
          isPostShopping
          actualTotalMinor={calculatedTotalMinor}
        />

        <Spacer size="md" />

        {/* Total Summary Banner */}
        <Card variant="elevated" style={styles.totalCard}>
          <View style={styles.totalRow}>
            <View>
              <Text variant="caption" color="textMuted">
                TOTAL ACTUAL PURCHASE
              </Text>
              <Text variant="h2" weight="bold" style={{ color: theme.colors.expense }}>
                {formatCurrency(calculatedTotalMinor)}
              </Text>
            </View>

            <Badge variant="primary" size="md">
              {includedCount} items
            </Badge>
          </View>

          <Spacer size="md" />

          <Button
            size="lg"
            loading={isSubmitting}
            onPress={handleConfirmPurchase}
            leftIcon={<CheckCircle2 size={20} color="#FFFFFF" />}
          >
            Confirm & Save to Ledger
          </Button>
        </Card>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    marginRight: 12,
  },
  navTitleContainer: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  sectionHeader: {
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  sectionRowWithCount: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modeSelectionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  modeCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  itemsCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemInfo: {
    flex: 1,
    marginRight: 8,
  },
  priceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 100,
  },
  currencyPrefix: {
    fontSize: 14,
    fontWeight: '700',
    marginRight: 4,
  },
  priceInputField: {
    flex: 1,
    height: 38,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  paymentCard: {
    padding: 16,
    borderRadius: 16,
  },
  horizontalScroll: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  selectableChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
  totalCard: {
    padding: 18,
    borderRadius: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
