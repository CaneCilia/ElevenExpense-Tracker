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
import { useTransactionStore, useCategoryStore, useAccountStore } from '@/stores';
import {
  formatCurrency,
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
} from 'lucide-react-native';

export const LedgerScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    transactions,
    fetchTransactions,
    lastDeletedTransaction,
    undoDelete,
    isLoading,
  } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccountsAndMethods } = useAccountStore();

  const [searchText, setSearchText] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'expense' | 'income'>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('this_month');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    applyFilters();
    fetchCategories();
    fetchAccountsAndMethods();
  }, [selectedType, selectedCategoryId, selectedPeriod]);

  const applyFilters = () => {
    const bounds = getPeriodBounds(selectedPeriod);
    fetchTransactions({
      type: selectedType === 'all' ? undefined : selectedType,
      categoryId: selectedCategoryId === 'all' ? undefined : selectedCategoryId,
      startDate: selectedPeriod === 'all' ? undefined : bounds.start,
      endDate: selectedPeriod === 'all' ? undefined : bounds.end,
      search: searchText.trim() || undefined,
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
    if (!searchText.trim()) return transactions;
    const q = searchText.toLowerCase();
    return transactions.filter((t) => {
      const cat = categories.find((c) => c.id === t.categoryId);
      return (
        (t.note && t.note.toLowerCase().includes(q)) ||
        (cat && cat.name.toLowerCase().includes(q))
      );
    });
  }, [transactions, searchText, categories]);

  // Group by date
  const groupedData = useMemo(() => {
    return groupTransactionsByDate(filteredTransactions, formatDateHeader);
  }, [filteredTransactions]);

  const handleUndo = async () => {
    await undoDelete();
  };

  return (
    <Screen padding="none">
      {/* Header & Search Bar */}
      <View style={[styles.headerContainer, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.titleRow}>
          <Text variant="h2" weight="700">
            Transactions
          </Text>
          <TouchableOpacity
            style={[
              styles.filterToggleBtn,
              {
                backgroundColor: showFilters
                  ? theme.colors.primarySubtle
                  : theme.colors.surfaceSubtle,
              },
            ]}
            onPress={() => setShowFilters(!showFilters)}
          >
            <Filter
              size={18}
              color={showFilters ? theme.colors.primary : theme.colors.textSecondary}
            />
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {/* Search Input Box */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.colors.surfaceSubtle,
              borderColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <Search size={18} color={theme.colors.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.colors.textPrimary }]}
            placeholder="Search notes or merchants..."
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

        {/* Expandable Filter Chips */}
        {showFilters && (
          <View style={styles.filtersSection}>
            <Spacer y="sm" />

            {/* Type selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipRow}>
              <Badge
                label="All Types"
                variant="neutral"
                selected={selectedType === 'all'}
                onPress={() => setSelectedType('all')}
              />
              <Badge
                label="Expenses Only"
                variant="expense"
                selected={selectedType === 'expense'}
                onPress={() => setSelectedType('expense')}
              />
              <Badge
                label="Income Only"
                variant="income"
                selected={selectedType === 'income'}
                onPress={() => setSelectedType('income')}
              />
            </ScrollView>

            <Spacer y="xs" />

            {/* Period selector */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipRow}>
              <Badge
                label="This Month"
                variant="neutral"
                selected={selectedPeriod === 'this_month'}
                onPress={() => setSelectedPeriod('this_month')}
              />
              <Badge
                label="Last Month"
                variant="neutral"
                selected={selectedPeriod === 'last_month'}
                onPress={() => setSelectedPeriod('last_month')}
              />
              <Badge
                label="This Year"
                variant="neutral"
                selected={selectedPeriod === 'this_year'}
                onPress={() => setSelectedPeriod('this_year')}
              />
              <Badge
                label="All Time"
                variant="neutral"
                selected={selectedPeriod === 'all'}
                onPress={() => setSelectedPeriod('all')}
              />
            </ScrollView>
          </View>
        )}
      </View>

      <Divider subtle />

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
                      -{formatCurrency(group.totalExpenseMinor)}
                    </Text>
                  )}
                  {group.totalIncomeMinor > 0 && (
                    <Text variant="captionMedium" color="income">
                      +{formatCurrency(group.totalIncomeMinor)}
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
                          <Text variant="bodyMedium" weight="600" numberOfLines={1}>
                            {category?.name || 'General'}
                          </Text>
                          <Text variant="caption" color="muted" numberOfLines={1}>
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
                            {formatCurrency(tx.amountMinor)}
                          </Text>
                          <Text variant="caption" color="muted">
                            {formatTime(tx.occurredAt)}
                          </Text>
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

        <Spacer y="4xl" />
      </ScrollView>

      {/* Floating Add CTA */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('AddTransaction', { defaultType: 'expense' })}
      >
        <Plus size={26} color="#FFFFFF" />
      </TouchableOpacity>
    </Screen>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterToggleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
  },
  clearBtn: {
    padding: 4,
  },
  filtersSection: {
    paddingTop: 4,
  },
  filterChipRow: {
    gap: 8,
    paddingVertical: 2,
  },
  undoBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
  },
  undoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  dateGroup: {
    marginBottom: 16,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 6,
  },
  groupSubtotals: {
    flexDirection: 'row',
    gap: 10,
  },
  groupCard: {
    overflow: 'hidden',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  catIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txInfo: {
    flex: 1,
    marginRight: 8,
  },
  txAmountWrap: {
    alignItems: 'flex-end',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
});
