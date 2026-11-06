import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Card, Spacer, Divider, Button, FAB } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import {
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  useSettingsStore,
} from '@/stores';
import {
  formatRegionalCurrency,
  formatTime,
  formatDateHeader,
  groupTransactionsByDate,
  getPeriodBounds,
  PeriodType,
} from '@/utils';
import {
  Search,
  X,
  SlidersHorizontal,
  Plus,
  ArrowUpDown,
  RotateCcw,
  Repeat,
  Globe,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react-native';
import { SupportedCurrency } from '@/types';
import { DuplicateReviewModal } from '@/components/payment';

export const LedgerScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    transactions,
    fetchTransactions,
    lastDeletedTransaction,
    undoDelete,
    duplicateCandidates,
    deleteTransaction,
    isLoading,
  } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [searchText, setSearchText] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income'>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('this_month');
  const [channelFilter, setChannelFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [showFilters, setShowFilters] = useState(false);
  const [duplicateModalVisible, setDuplicateModalVisible] = useState(false);

  useEffect(() => {
    applyFilters();
    fetchCategories();
    fetchAccountsAndMethods();
    loadSettings();
  }, [selectedType, selectedCategoryId, selectedPeriod, channelFilter]);

  const applyFilters = () => {
    const bounds = getPeriodBounds(selectedPeriod);
    fetchTransactions({
      type: selectedType === 'all' ? undefined : selectedType,
      categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
      startDate: selectedPeriod === 'all' ? undefined : bounds.start,
      endDate: selectedPeriod === 'all' ? undefined : bounds.end,
      search: searchText.trim() || undefined,
      isOnline: channelFilter === 'all' ? undefined : channelFilter === 'online',
    });
  };

  const handleSearchSubmit = () => {
    applyFilters();
  };

  const handleClearSearch = () => {
    setSearchText('');
    const bounds = getPeriodBounds(selectedPeriod);
    fetchTransactions({
      type: selectedType === 'all' ? undefined : selectedType,
      categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
      startDate: selectedPeriod === 'all' ? undefined : bounds.start,
      endDate: selectedPeriod === 'all' ? undefined : bounds.end,
      search: undefined,
    });
  };

  // Filter transactions locally if searching in real-time
  const filteredTransactions = useMemo(() => {
    let result = transactions;
    if (channelFilter === 'online') {
      result = result.filter((t) => t.isOnline);
    } else if (channelFilter === 'offline') {
      result = result.filter((t) => !t.isOnline);
    }

    if (!searchText.trim()) return result;
    const q = searchText.toLowerCase();
    return result.filter((t) => {
      const cat = categories.find((c) => c.id === t.categoryId);
      return (
        (t.note && t.note.toLowerCase().includes(q)) ||
        (t.merchant && t.merchant.toLowerCase().includes(q)) ||
        (cat && cat.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, searchText, categories, channelFilter]);

  // Group by date
  const groupedData = useMemo(() => {
    return groupTransactionsByDate(filteredTransactions, formatDateHeader);
  }, [filteredTransactions]);

  const handleUndo = async () => {
    await undoDelete();
  };

  const isCustomFiltered =
    selectedType !== 'all' ||
    selectedCategoryId !== 'all' ||
    selectedPeriod !== 'this_month' ||
    channelFilter !== 'all';

  return (
    <Screen padding="none" scrollable={false}>
      {/* Top Header & Search Control */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <View style={styles.topTitleRow}>
          <View>
            <Text variant="captionMedium" color="muted">
              TRANSACTION HISTORY
            </Text>
            <Text variant="h2" weight="700">
              Ledger
            </Text>
          </View>

          <Button
            title="Add"
            size="sm"
            variant="primary"
            onPress={() => navigation.navigate('AddTransaction')}
            leadingIcon={<Plus size={15} color={theme.colors.textInverse} strokeWidth={2.2} />}
          />
        </View>

        <Spacer y="sm" />

        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchInputWrap,
              { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
          >
            <Search size={16} color={theme.colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.colors.textPrimary }]}
              placeholder="Search by name, note, category..."
              placeholderTextColor={theme.colors.textMuted}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} style={styles.clearBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                <X size={15} color={theme.colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              (showFilters || isCustomFiltered) && {
                backgroundColor: theme.colors.primarySubtle,
                borderColor: theme.colors.primary,
              },
              { borderColor: showFilters ? theme.colors.primary : theme.colors.border },
            ]}
            onPress={() => setShowFilters(!showFilters)}
            activeOpacity={0.7}
          >
            <SlidersHorizontal
              size={16}
              color={showFilters || isCustomFiltered ? theme.colors.primary : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Quick Filter Horizontal Scroll */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickFilterRow}
        >
          {(['all', 'expense', 'income'] as const).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setSelectedType(t)}
              style={[
                styles.quickFilterChip,
                selectedType === t
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
              activeOpacity={0.7}
            >
              <Text
                variant="captionMedium"
                color={selectedType === t ? 'inverse' : 'secondary'}
                weight={selectedType === t ? '600' : '400'}
              >
                {t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income'}
              </Text>
            </TouchableOpacity>
          ))}

          <View style={styles.verticalSeparator} />

          {(
            [
              { id: 'all', label: 'All Channels' },
              { id: 'online', label: 'Online' },
              { id: 'offline', label: 'In-Store' },
            ] as const
          ).map((ch) => (
            <TouchableOpacity
              key={ch.id}
              onPress={() => setChannelFilter(ch.id)}
              style={[
                styles.quickFilterChip,
                channelFilter === ch.id
                  ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                  : { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
              activeOpacity={0.7}
            >
              <Text
                variant="captionMedium"
                color={channelFilter === ch.id ? 'inverse' : 'secondary'}
                weight={channelFilter === ch.id ? '600' : '400'}
              >
                {ch.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Expandable Advanced Filter Drawer */}
        {showFilters && (
          <View style={[styles.advancedFiltersDrawer, { borderTopColor: theme.colors.border }]}>
            <View style={styles.drawerHeaderRow}>
              <Text variant="captionMedium" color="muted">
                ADVANCED FILTER CRITERIA
              </Text>
              {isCustomFiltered && (
                <TouchableOpacity
                  onPress={() => {
                    setSelectedType('all');
                    setSelectedCategoryId('all');
                    setSelectedPeriod('this_month');
                    setChannelFilter('all');
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Text variant="caption" color="brand" weight="600">
                    Reset
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Spacer y="xs" />

            {/* Period Filter */}
            <Text variant="caption" color="secondary" weight="600">
              Period
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodScroll}>
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: 'this_week', label: 'This Week' },
                  { id: 'this_month', label: 'This Month' },
                  { id: 'last_month', label: 'Last Month' },
                  { id: 'this_year', label: 'This Year' },
                  { id: 'all', label: 'All Time' },
                ] as const
              ).map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setSelectedPeriod(p.id)}
                  style={[
                    styles.drawerPill,
                    selectedPeriod === p.id && {
                      backgroundColor: theme.colors.primarySubtle,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: selectedPeriod === p.id ? theme.colors.primary : theme.colors.border },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    variant="caption"
                    color={selectedPeriod === p.id ? 'brand' : 'secondary'}
                    weight={selectedPeriod === p.id ? '700' : '400'}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Spacer y="sm" />

            {/* Category Filter */}
            <Text variant="caption" color="secondary" weight="600">
              Category
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodScroll}>
              <TouchableOpacity
                onPress={() => setSelectedCategoryId('all')}
                style={[
                  styles.drawerPill,
                  selectedCategoryId === 'all' && {
                    backgroundColor: theme.colors.primarySubtle,
                    borderColor: theme.colors.primary,
                  },
                  { borderColor: selectedCategoryId === 'all' ? theme.colors.primary : theme.colors.border },
                ]}
                activeOpacity={0.7}
              >
                <Text
                  variant="caption"
                  color={selectedCategoryId === 'all' ? 'brand' : 'secondary'}
                  weight={selectedCategoryId === 'all' ? '700' : '400'}
                >
                  All Categories
                </Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedCategoryId(c.id)}
                  style={[
                    styles.drawerPill,
                    selectedCategoryId === c.id && {
                      backgroundColor: theme.colors.primarySubtle,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: selectedCategoryId === c.id ? theme.colors.primary : theme.colors.border },
                  ]}
                  activeOpacity={0.7}
                >
                  <Text
                    variant="caption"
                    color={selectedCategoryId === c.id ? 'brand' : 'secondary'}
                    weight={selectedCategoryId === c.id ? '700' : '400'}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Potential Duplicates Alert Banner */}
      {duplicateCandidates.length > 0 && (
        <View style={[styles.duplicateBanner, { backgroundColor: theme.colors.warning + '18', borderColor: theme.colors.warning + '40' }]}>
          <View style={styles.duplicateBannerContent}>
            <AlertTriangle size={18} color={theme.colors.warning} />
            <Text variant="captionMedium" weight="600" color="secondary" style={{ flex: 1, marginLeft: 8 }}>
              {duplicateCandidates.length} potential duplicate expense{duplicateCandidates.length > 1 ? 's' : ''} detected
            </Text>
            <TouchableOpacity
              onPress={() => setDuplicateModalVisible(true)}
              style={[styles.reviewBtn, { backgroundColor: theme.colors.warning }]}
            >
              <Text variant="caption" weight="700" color="inverse">
                Review
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Undo Toast Banner if item was deleted */}
      {lastDeletedTransaction && (
        <View style={[styles.undoBanner, { backgroundColor: theme.colors.surfaceElevated }]}>
          <Text variant="callout" color="secondary">
            Transaction deleted
          </Text>
          <TouchableOpacity onPress={handleUndo} style={styles.undoBtn}>
            <RotateCcw size={16} color={theme.colors.primary} />
            <Text variant="captionMedium" color="brand" weight="600">
              UNDO
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Grouped Transaction List */}
      <ScrollView
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={applyFilters}
            tintColor={theme.colors.primary}
          />
        }
      >
        {groupedData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={[styles.emptyIconCircle, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <ArrowUpDown size={36} color={theme.colors.textMuted} />
            </View>
            <Spacer y="md" />
            <Text variant="h3" weight="700" color="primary" align="center">
              No transactions found
            </Text>
            <Spacer y="xs" />
            <Text variant="body" color="muted" align="center" style={{ maxWidth: 280 }}>
              Try adjusting your search query, dates, or filter criteria.
            </Text>
            <Spacer y="lg" />
            <Button
              title="Add Transaction"
              size="sm"
              onPress={() => navigation.navigate('AddTransaction')}
            />
          </View>
        ) : (
          groupedData.map((group) => (
            <View key={group.dateKey} style={styles.dateGroup}>
              {/* Group Header with Date & Subtotals */}
              <View style={styles.groupHeader}>
                <Text variant="captionMedium" weight="700" color="muted">
                  {group.dateHeader.toUpperCase()}
                </Text>
                <View style={styles.groupSubtotals}>
                  {group.totalExpenseMinor > 0 && (
                    <Text variant="caption" weight="600" color="expense">
                      -{formatRegionalCurrency(group.totalExpenseMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
                    </Text>
                  )}
                  {group.totalIncomeMinor > 0 && (
                    <Text variant="caption" weight="600" color="income">
                      +{formatRegionalCurrency(group.totalIncomeMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
                    </Text>
                  )}
                </View>
              </View>

              <Spacer y="xs" />

              {/* Transactions in Date Group */}
              <Card variant="flat" padding="none" style={styles.groupCard}>
                {group.transactions.map((tx, idx) => {
                  const category = categories.find((c) => c.id === tx.categoryId);
                  const isExpense = tx.type === 'expense';
                  const isLast = idx === group.transactions.length - 1;
                  const txCurrency = (tx.currencyCode as SupportedCurrency) || preferences.baseCurrency;

                  const hasForeign = Boolean(
                    tx.originalCurrency &&
                    tx.originalCurrency !== tx.currencyCode &&
                    tx.originalAmountMinor
                  );

                  return (
                    <View key={tx.id}>
                      <TouchableOpacity
                        style={styles.txRow}
                        activeOpacity={0.7}
                        onPress={() =>
                          navigation.navigate('TransactionDetail', { transactionId: tx.id })
                        }
                      >
                        <View
                          style={[
                            styles.catIconWrap,
                            { backgroundColor: (category?.colorKey || '#64748B') + '18' },
                          ]}
                        >
                          <CategoryIcon
                            iconKey={category?.iconKey || 'MoreHorizontal'}
                            size={18}
                            color={category?.colorKey || '#64748B'}
                          />
                        </View>

                        <View style={styles.txInfo}>
                          <View style={styles.txTitleRow}>
                            <Text variant="bodyMedium" weight="600" numberOfLines={1} style={{ flexShrink: 1 }}>
                              {tx.merchant || category?.name || 'General'}
                            </Text>
                            {tx.isOnline ? (
                              <Globe size={13} color={theme.colors.primary} style={{ marginLeft: 6 }} />
                            ) : null}
                          </View>
                          <Text variant="caption" color="muted" numberOfLines={1}>
                            {category?.name ? `${category.name} · ` : ''}{formatTime(tx.occurredAt)}
                            {tx.note ? ` · ${tx.note}` : ''}
                          </Text>
                        </View>

                        <View style={styles.txAmountWrap}>
                          <Text
                            variant="amountMedium"
                            weight="700"
                            color={isExpense ? 'expense' : 'income'}
                          >
                            {isExpense ? '-' : '+'}
                            {formatRegionalCurrency(tx.amountMinor, txCurrency, {
                              numberFormat: preferences.numberFormat,
                            })}
                          </Text>
                          {hasForeign ? (
                            <View style={styles.foreignTagRow}>
                              <Repeat size={10} color="#16A34A" />
                              <Text variant="caption" weight="600" style={{ color: '#16A34A', marginLeft: 2 }}>
                                {formatRegionalCurrency(
                                  tx.originalAmountMinor!,
                                  tx.originalCurrency as SupportedCurrency
                                )}
                              </Text>
                            </View>
                          ) : null}
                        </View>
                      </TouchableOpacity>
                      {!isLast && <Divider subtle />}
                    </View>
                  );
                })}
              </Card>
            </View>
          ))
        )}

        <Spacer y="3xl" />
      </ScrollView>

      {/* Duplicate Review Modal */}
      <DuplicateReviewModal
        visible={duplicateModalVisible}
        duplicates={duplicateCandidates}
        currencyCode={preferences.baseCurrency}
        onConfirmProceed={() => setDuplicateModalVisible(false)}
        onCancel={() => setDuplicateModalVisible(false)}
      />

      {/* Floating Add CTA */}
      <FAB
        icon={<Plus size={24} color={theme.colors.textInverse} strokeWidth={2.5} />}
        onPress={() => navigation.navigate('AddTransaction')}
        accessibilityLabel="Add transaction"
        style={styles.floatingFab}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  filterToggleBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 10,
    paddingBottom: 4,
  },
  quickFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  verticalSeparator: {
    width: 1,
    height: 18,
    backgroundColor: 'rgba(0,0,0,0.1)',
    marginHorizontal: 4,
  },
  advancedFiltersDrawer: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  drawerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drawerPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
    marginRight: 6,
  },
  periodScroll: {
    flexDirection: 'row',
    paddingVertical: 2,
  },
  undoBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 32,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 56,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateGroup: {
    marginBottom: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  groupSubtotals: {
    flexDirection: 'row',
    gap: 8,
  },
  groupCard: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  catIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  txInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  txAmountWrap: {
    alignItems: 'flex-end',
  },
  txTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  foreignTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  duplicateBanner: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
  },
  duplicateBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewBtn: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  floatingFab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    zIndex: 20,
  },
});
