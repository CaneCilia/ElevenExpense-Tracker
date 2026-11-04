import React, { useEffect, useState } from 'react';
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
  useWishlistStore,
  useAccountStore,
  useCategoryStore,
  useTransactionStore,
} from '@/stores';
import { formatCurrency, toMinorUnits, validateWishlistToExpenseConversion } from '@/utils';
import {
  ArrowLeft,
  CheckCircle2,
  Building2,
  CreditCard,
  Sparkles,
  Tag,
} from 'lucide-react-native';

export const ConvertWishlistScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<any, any>>();
  const itemId = route.params?.itemId as string;

  const { activeItem, selectItem, convertWishlistToExpense } = useWishlistStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { fetchTransactions } = useTransactionStore();

  const [actualPrice, setActualPrice] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (itemId) {
      selectItem(itemId);
      fetchAccountsAndMethods();
      fetchCategories();
    }
  }, [itemId]);

  const item = activeItem;

  // Initialize form fields once item is selected
  useEffect(() => {
    if (item) {
      const defaultAmount = item.savedAmountMinor > 0 ? item.savedAmountMinor : item.estimatedPriceMinor;
      setActualPrice((defaultAmount / 100).toString());
      setSelectedCategoryId(item.categoryId);
      setNote(`Wishlist purchase: ${item.name}`);
    }
  }, [item]);

  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
    if (paymentMethods.length > 0 && !selectedPaymentMethodId) {
      const defaultMethod = paymentMethods.find((m) => m.isDefault) || paymentMethods[0];
      setSelectedPaymentMethodId(defaultMethod.id);
    }
  }, [accounts, paymentMethods]);

  const handleConfirmConversion = async () => {
    if (!item) return;

    const actualPriceMinor = actualPrice ? toMinorUnits(actualPrice) : 0;

    const validation = validateWishlistToExpenseConversion(
      {
        itemId: item.id,
        actualPriceMinor,
        accountId: selectedAccountId,
        paymentMethodId: selectedPaymentMethodId,
        categoryId: selectedCategoryId,
        note,
      },
      item
    );

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      await convertWishlistToExpense({
        itemId: item.id,
        actualPriceMinor,
        accountId: selectedAccountId,
        paymentMethodId: selectedPaymentMethodId,
        categoryId: selectedCategoryId,
        note,
      });

      // Synchronize transactions immediately
      await fetchTransactions();

      Alert.alert(
        'Purchase Recorded!',
        `Recorded "${item.name}" as an expense for ${formatCurrency(actualPriceMinor)}.`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to convert wishlist item');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!item) {
    return (
      <Screen style={styles.screenContainer}>
        <View style={styles.centerLoading}>
          <Text variant="body" color="textMuted">
            Loading item...
          </Text>
        </View>
      </Screen>
    );
  }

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
            Record Wishlist Purchase
          </Text>
          <Text variant="caption" color="textMuted">
            Convert goal to confirmed ledger expense
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Goal Overview Card */}
        <Card variant="elevated" style={styles.overviewCard}>
          <View style={styles.overviewHeader}>
            <View style={styles.iconCircle}>
              <Sparkles size={20} color={theme.colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="body" weight="bold">
                {item.name}
              </Text>
              <Text variant="caption" color="textMuted">
                Planned: {formatCurrency(item.estimatedPriceMinor)} | Saved: {formatCurrency(item.savedAmountMinor || 0)}
              </Text>
            </View>
            <Badge variant="primary" size="sm">
              {item.priority}
            </Badge>
          </View>
        </Card>

        <Spacer size="md" />

        {/* Input Actual Paid Amount */}
        <Text variant="caption" weight="bold" color="textMuted" style={styles.sectionHeader}>
          1. ACTUAL PURCHASE PRICE
        </Text>
        <Card variant="default" style={styles.formCard}>
          <Input
            label="Actual Amount Paid *"
            placeholder="0.00"
            keyboardType="numeric"
            value={actualPrice}
            onChangeText={setActualPrice}
            leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
            autoFocus
          />
        </Card>

        <Spacer size="md" />

        {/* Payment Account and Method */}
        <Text variant="caption" weight="bold" color="textMuted" style={styles.sectionHeader}>
          2. PAYMENT METHOD & ACCOUNT
        </Text>
        <Card variant="default" style={styles.formCard}>
          {/* Account */}
          <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 6 }}>
            Paid From Account
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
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

          <Spacer size="xs" />

          {/* Payment Method */}
          <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 6 }}>
            Payment Method
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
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

          <Spacer size="xs" />

          {/* Category */}
          <Text variant="caption" weight="semibold" color="textSecondary" style={{ marginBottom: 6 }}>
            Expense Category
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {categories
              .filter((c) => c.transactionType === 'expense' || c.transactionType === 'both')
              .map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.selectableChip,
                      {
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                        backgroundColor: isSelected ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                      },
                    ]}
                    onPress={() => setSelectedCategoryId(cat.id)}
                  >
                    <Tag size={14} color={isSelected ? theme.colors.primary : theme.colors.textMuted} />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: isSelected ? '700' : '500',
                        color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                        marginLeft: 6,
                      }}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
          </ScrollView>

          <Spacer size="xs" />

          <Input
            label="Transaction Note"
            placeholder="e.g. Bought during Black Friday sale"
            value={note}
            onChangeText={setNote}
          />
        </Card>

        <Spacer size="lg" />

        {/* Confirm Action CTA */}
        <Button
          size="lg"
          loading={isSubmitting}
          onPress={handleConfirmConversion}
          leftIcon={<CheckCircle2 size={20} color="#FFFFFF" />}
        >
          Confirm Purchase & Add to Ledger
        </Button>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  centerLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
  overviewCard: {
    padding: 14,
    borderRadius: 14,
  },
  overviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeader: {
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  formCard: {
    padding: 16,
    borderRadius: 16,
  },
  chipScroll: {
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
});
