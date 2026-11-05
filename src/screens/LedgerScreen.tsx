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
import { Screen, Text, Card, Spacer, Divider, Badge } from '@/components/ui';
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
  Filter,
  Plus,
  ArrowUpDown,
  RotateCcw,
  Repeat,
  Globe,
  Store,
  AlertTriangle,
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

  return (
    <Screen padding="none" scrollable={false}>
      {/* Top Search & Filter Bar */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.searchRow}>
          <View
            style={[
              styles.searchInputWrap,
              { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
          >
            <Search size={18} color={theme.colors.textMuted} />
            <TextInput
              style={[styles.searchInput, { color: theme.colors.textPrimary }]}
              placeholder="Search by note or category..."
              placeholderTextColor={theme.colors.textMuted}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearchSubmit}
              returnKeyType="search"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={handleClearSearch} style={styles.clearBtn}>
                <X size={16} color={theme.colors.textMuted} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              showFilters && { backgroundColor: theme.colors.primarySubtle },
              { borderColor: showFilters ? theme.colors.primary : theme.colors.border },
            ]}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Filter
              size={18}
              color={showFilters ? theme.colors.primary : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        {/* Filter Drawer */}
        {showFilters && (
          <View style={styles.filtersDrawer}>
            <Spacer y="sm" />

            {/* Type Filter */}
            <Text variant="captionMedium" color="muted">
              TYPE
            </Text>
            <Spacer y="xs" />
            <View style={styles.filterPillsRow}>
              {(['all', 'expense', 'income'] as const).map((t) => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setSelectedType(t)}
                  style={[
                    styles.filterPill,
                    selectedType === t && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: theme.colors.border },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={selectedType === t ? 'inverse' : 'secondary'}
                    weight={selectedType === t ? '600' : '400'}
                  >
                    {t === 'all' ? 'All Types' : t === 'expense' ? 'Expenses' : 'Income'}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Spacer y="sm" />

            {/* Online / Offline Channel Filter */}
            <Text variant="captionMedium" color="muted">
              PAYMENT CHANNEL
            </Text>
            <Spacer y="xs" />
            <View style={styles.filterPillsRow}>
              {(
                [
                  { id: 'all', label: 'All Channels' },
                  { id: 'online', label: 'Online Only' },
                  { id: 'offline', label: 'In-Store Only' },
                ] as const
              ).map((ch) => (
                <TouchableOpacity
                  key={ch.id}
                  onPress={() => setChannelFilter(ch.id)}
                  style={[
                    styles.filterPill,
                    channelFilter === ch.id && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: theme.colors.border },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={channelFilter === ch.id ? 'inverse' : 'secondary'}
                    weight={channelFilter === ch.id ? '600' : '400'}
                  >
                    {ch.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Spacer y="sm" />

            {/* Period Filter */}
            <Text variant="captionMedium" color="muted">
              TIME PERIOD
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodScroll}>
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
                    styles.filterPill,
                    selectedPeriod === p.id && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: theme.colors.border },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={selectedPeriod === p.id ? 'inverse' : 'secondary'}
                    weight={selectedPeriod === p.id ? '600' : '400'}
                  >
                    {p.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Spacer y="sm" />

            {/* Category Filter */}
            <Text variant="captionMedium" color="muted">
              CATEGORY
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodScroll}>
              <TouchableOpacity
                onPress={() => setSelectedCategoryId('all')}
                style={[
                  styles.filterPill,
                  selectedCategoryId === 'all' && {
                    backgroundColor: theme.colors.primary,
                    borderColor: theme.colors.primary,
                  },
                  { borderColor: theme.colors.border },
                ]}
              >
                <Text
                  variant="caption"
                  color={selectedCategoryId === 'all' ? 'inverse' : 'secondary'}
                  weight={selectedCategoryId === 'all' ? '600' : '400'}
                >
                  All
                </Text>
              </TouchableOpacity>
              {categories.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  onPress={() => setSelectedCategoryId(c.id)}
                  style={[
                    styles.filterPill,
                    selectedCategoryId === c.id && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: theme.colors.border },
                  ]}
                >
                  <Text
                    variant="caption"
                    color={selectedCategoryId === c.id ? 'inverse' : 'secondary'}
                    weight={selectedCategoryId === c.id ? '600' : '400'}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <Divider subtle />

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
              <Text variant="captionSmall" weight="700" color="inverse">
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
        refreshControl={<RefreshControl refreshing={isLoading} onRefresh={applyFilters} />}
      >
        {groupedData.length === 0 ? (
          <View style={styles.emptyContainer}>
            <ArrowUpDown size={48} color={theme.colors.textMuted} />
            <Spacer y="md" />
            <Text variant="h3" color="secondary" align="center">
              No transactions found
            </Text>
            <Spacer y="xs" />
            <Text variant="callout" color="muted" align="center">
              Try adjusting your search terms or filters.
            </Text>
          </View>
        ) : (
          groupedData.map((group) => (
            <View key={group.dateKey} style={styles.dateGroup}>
              {/* Group Header with Date & Subtotals */}
              <View style={styles.groupHeader}>
                <Text variant="subtitle" weight="700">
                  {group.dateHeader}
                </Text>
                <View style={styles.groupSubtotals}>
                  {group.totalExpenseMinor > 0 && (
                    <Text variant="captionMedium" color="expense">
                      -{formatRegionalCurrency(group.totalExpenseMinor, preferences.baseCurrency, { numberFormat: preferences.numberFormat })}
                    </Text>
                  )}
                  {group.totalIncomeMinor > 0 && (
                    <Text variant="captionMedium" color="income">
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
                            { backgroundColor: (category?.colorKey || '#64748B') + '20' },
                          ]}
                        >
                          <CategoryIcon
                            iconKey={category?.iconKey || 'MoreHorizontal'}
                            size={20}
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
                            {tx.merchant ? `${category?.name || 'General'} • ` : ''}
                            {tx.note || formatTime(tx.occurredAt)}
                          </Text>
                        </View>

                        <View style={styles.txAmountWrap}>
                          <Text
                            variant="amountMedium"
                            weight="600"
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
                          ) : (
                            <Text variant="caption" color="muted">
                              {formatTime(tx.occurredAt)}
                            </Text>
                          )}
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
    </Screen>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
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
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filtersDrawer: {
    marginTop: 8,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 6,
  },
  periodScroll: {
    flexDirection: 'row',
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
    paddingTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  dateGroup: {
    marginBottom: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  groupSubtotals: {
    flexDirection: 'row',
    gap: 8,
  },
  groupCard: {
    borderRadius: 14,
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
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
});
