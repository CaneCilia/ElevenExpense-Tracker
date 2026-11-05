import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Card, Spacer, Badge } from '@/components/ui';
import { PurchaseItemRow } from '@/components/purchase';
import { useTheme } from '@/theme';
import { usePurchaseStore, useCategoryStore, useBudgetStore, useTransactionStore, useSettingsStore } from '@/stores';
import { PurchaseListItem, PurchasePriority } from '@/types';
import { PurchaseBudgetPreviewCard } from '@/components/budget';
import {
  formatCurrency,
  toMinorUnits,
  calculateListStats,
  filterListItems,
  validatePurchaseItem,
} from '@/utils';
import {
  Plus,
  ArrowLeft,
  CheckCircle2,
  Trash2,
  Copy,
  Edit2,
  AlertTriangle,
  X,
  Filter,
  Check,
} from 'lucide-react-native';

type ItemFilter = 'all' | 'pending' | 'completed';

export const PurchaseListDetailScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<any, any>>();
  const listId = route.params?.listId as string;

  const {
    activeList,
    currentItems,
    isLoading,
    selectList,
    addItem,
    updateItem,
    toggleItem,
    deleteItem,
    deleteList,
    duplicateList,
  } = usePurchaseStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { evaluatePurchaseImpact, fetchBudgets } = useBudgetStore();
  const { transactions, fetchTransactions } = useTransactionStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [filterState, setFilterState] = useState<ItemFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<PurchasePriority | undefined>(undefined);

  // Add / Edit Item Modal
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemQuantity, setItemQuantity] = useState('1');
  const [itemUnit, setItemUnit] = useState('pcs');
  const [itemPrice, setItemPrice] = useState('');
  const [itemPriority, setItemPriority] = useState<PurchasePriority>('important');
  const [itemNotes, setItemNotes] = useState('');
  const [itemCategoryId, setItemCategoryId] = useState<string | undefined>(undefined);
  const [isSubmittingItem, setIsSubmittingItem] = useState(false);

  useEffect(() => {
    if (listId) {
      selectList(listId);
      fetchCategories();
      fetchBudgets();
      fetchTransactions();
      loadSettings();
    }
  }, [listId]);

  const handleRefresh = async () => {
    if (listId) {
      await Promise.all([
        selectList(listId),
        fetchCategories(),
        fetchBudgets(),
        fetchTransactions(),
        loadSettings(),
      ]);
    }
  };

  const isCompletedList = activeList?.status === 'completed';

  // Stats calculation
  const stats = useMemo(() => {
    return calculateListStats(currentItems, activeList?.budgetMinor || 0, isCompletedList);
  }, [currentItems, activeList, isCompletedList]);

  // Pre-shopping category budget evaluation
  const listCategory = categories.find((c) => c.id === activeList?.categoryId);
  const budgetImpact = useMemo(() => {
    return evaluatePurchaseImpact(
      activeList?.categoryId,
      stats.estimatedTotalMinor,
      transactions,
      listCategory?.name || 'Category'
    );
  }, [activeList?.categoryId, stats.estimatedTotalMinor, transactions, listCategory]);

  // Filtered Items
  const displayedItems = useMemo(() => {
    return filterListItems(currentItems, filterState, priorityFilter);
  }, [currentItems, filterState, priorityFilter]);

  const handleOpenAddItem = () => {
    setEditingItemId(null);
    setItemName('');
    setItemQuantity('1');
    setItemUnit('pcs');
    setItemPrice('');
    setItemPriority('important');
    setItemNotes('');
    setItemCategoryId(activeList?.categoryId);
    setIsItemModalOpen(true);
  };

  const handleOpenEditItem = (item: PurchaseListItem) => {
    setEditingItemId(item.id);
    setItemName(item.name);
    setItemQuantity(item.quantity.toString());
    setItemUnit(item.unit);
    setItemPrice(item.estimatedPriceMinor > 0 ? (item.estimatedPriceMinor / 100).toString() : '');
    setItemPriority(item.priority);
    setItemNotes(item.notes || '');
    setItemCategoryId(item.categoryId);
    setIsItemModalOpen(true);
  };

  const handleSaveItem = async () => {
    const qty = parseFloat(itemQuantity);
    const estMinor = itemPrice ? toMinorUnits(itemPrice) : 0;

    const validation = validatePurchaseItem({
      name: itemName,
      quantity: isNaN(qty) ? 1 : qty,
      estimatedPriceMinor: estMinor,
    });

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    setIsSubmittingItem(true);
    try {
      if (editingItemId) {
        await updateItem(editingItemId, {
          name: itemName.trim(),
          quantity: isNaN(qty) ? 1 : qty,
          unit: itemUnit.trim() || 'pcs',
          estimatedPriceMinor: estMinor,
          priority: itemPriority,
          notes: itemNotes.trim() || undefined,
          categoryId: itemCategoryId,
        });
      } else {
        await addItem({
          listId,
          name: itemName.trim(),
          quantity: isNaN(qty) ? 1 : qty,
          unit: itemUnit.trim() || 'pcs',
          estimatedPriceMinor: estMinor,
          priority: itemPriority,
          notes: itemNotes.trim() || undefined,
          categoryId: itemCategoryId,
        });
      }
      setIsItemModalOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to save item');
    } finally {
      setIsSubmittingItem(false);
    }
  };

  const handleDeleteItem = (itemId: string) => {
    Alert.alert('Delete Item', 'Are you sure you want to remove this item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteItem(itemId),
      },
    ]);
  };

  const handleDuplicateList = async () => {
    if (!activeList) return;
    try {
      const cloned = await duplicateList(activeList.id);
      Alert.alert('Success', `List duplicated as "${cloned.name}".`);
      (navigation as any).navigate('PurchaseListDetail', { listId: cloned.id });
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to duplicate list');
    }
  };

  const handleDeleteList = () => {
    if (!activeList) return;
    Alert.alert('Delete List', 'Are you sure you want to permanently delete this list?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteList(activeList.id);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to delete list');
          }
        },
      },
    ]);
  };

  const handleCompletePurchaseWorkflow = () => {
    if (isCompletedList) {
      Alert.alert('Notice', 'This purchase list has already been completed.');
      return;
    }
    if (stats.completedItems === 0) {
      Alert.alert(
        'Check Items',
        'Please check at least one item you purchased before proceeding to complete purchase.'
      );
      return;
    }

    (navigation as any).navigate('CompletePurchase', { listId });
  };

  if (!activeList) {
    return (
      <Screen style={styles.screenContainer}>
        <View style={styles.centerLoading}>
          <Text variant="body" color="textMuted">
            Loading checklist...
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
          <Text variant="h3" weight="bold" numberOfLines={1}>
            {activeList.name}
          </Text>
          <Text variant="caption" color="textMuted">
            {activeList.status === 'completed'
              ? 'Completed List'
              : `${stats.pendingItems} items pending`}
          </Text>
        </View>

        <View style={styles.navActions}>
          <TouchableOpacity
            style={styles.navActionBtn}
            onPress={handleDuplicateList}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Copy size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navActionBtn}
            onPress={handleDeleteList}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={18} color={theme.colors.expense} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            tintColor={theme.colors.primary}
          />
        }
      >
        {/* Progress & Summary Card */}
        <Card variant="elevated" style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View>
              <Text variant="caption" color="textMuted">
                CHECKLIST PROGRESS
              </Text>
              <Text variant="h2" weight="bold" style={{ color: theme.colors.primary }}>
                {stats.progressPercentage}%
              </Text>
            </View>

            <Badge
              variant={isCompletedList ? 'success' : 'primary'}
              size="md"
            >
              {isCompletedList ? 'Completed' : `${stats.completedItems} / ${stats.totalItems} Items`}
            </Badge>
          </View>

          {/* Progress Bar */}
          <View style={[styles.progressBarTrack, { backgroundColor: theme.colors.borderSubtle }]}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${stats.progressPercentage}%`,
                  backgroundColor: isCompletedList ? theme.colors.income : theme.colors.primary,
                },
              ]}
            />
          </View>

          <Spacer size="md" />

          {/* Financial Breakdown */}
          <View style={[styles.statsGrid, { borderTopColor: theme.colors.borderSubtle }]}>
            <View style={styles.statCol}>
              <Text variant="caption" color="textMuted">
                Estimated Total
              </Text>
              <Text variant="body" weight="bold">
                {formatCurrency(stats.estimatedTotalMinor)}
              </Text>
            </View>

            {activeList.budgetMinor > 0 && (
              <View style={styles.statCol}>
                <Text variant="caption" color="textMuted">
                  Planned Budget
                </Text>
                <Text variant="body" weight="bold">
                  {formatCurrency(activeList.budgetMinor)}
                </Text>
              </View>
            )}

            {isCompletedList && stats.actualTotalMinor > 0 && (
              <View style={styles.statCol}>
                <Text variant="caption" color="textMuted">
                  Actual Paid
                </Text>
                <Text variant="body" weight="bold" style={{ color: theme.colors.expense }}>
                  {formatCurrency(stats.actualTotalMinor)}
                </Text>
              </View>
            )}
          </View>

          {stats.isOverBudget && (
            <View style={styles.overBudgetBanner}>
              <AlertTriangle size={16} color="#EF4444" />
              <Text style={styles.overBudgetText}>
                Estimated cost exceeds planned budget by {formatCurrency(Math.abs(stats.remainingBudgetMinor))}
              </Text>
            </View>
          )}

          {/* Complete Purchase Button */}
          {!isCompletedList && (
            <View style={{ marginTop: 14 }}>
              <Button
                variant="primary"
                onPress={handleCompletePurchaseWorkflow}
                leftIcon={<CheckCircle2 size={18} color="#FFFFFF" />}
              >
                Complete Purchase & Record Expense
              </Button>
            </View>
          )}
        </Card>

        {/* Pre-Shopping Category Budget Impact Preview */}
        {!isCompletedList && (
          <View style={{ marginBottom: 12 }}>
            <PurchaseBudgetPreviewCard
              impact={budgetImpact}
              currencyCode={preferences.baseCurrency}
            />
          </View>
        )}

        {/* Filters and Add Item Bar */}
        <View style={styles.filterBar}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipsContainer}>
            {(['all', 'pending', 'completed'] as ItemFilter[]).map((f) => (
              <TouchableOpacity
                key={f}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: filterState === f ? theme.colors.primary : theme.colors.surfaceSubtle,
                    borderColor: filterState === f ? theme.colors.primary : theme.colors.border,
                  },
                ]}
                onPress={() => setFilterState(f)}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: filterState === f ? '700' : '500',
                    color: filterState === f ? '#FFFFFF' : theme.colors.textSecondary,
                  }}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Priority filter reset or selector */}
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor: priorityFilter ? 'rgba(99, 102, 241, 0.15)' : theme.colors.surfaceSubtle,
                  borderColor: priorityFilter ? theme.colors.primary : theme.colors.border,
                },
              ]}
              onPress={() => {
                if (!priorityFilter) setPriorityFilter('essential');
                else if (priorityFilter === 'essential') setPriorityFilter('important');
                else if (priorityFilter === 'important') setPriorityFilter('optional');
                else setPriorityFilter(undefined);
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: priorityFilter ? '700' : '500',
                  color: priorityFilter ? theme.colors.primary : theme.colors.textSecondary,
                }}
              >
                {priorityFilter ? `Priority: ${priorityFilter}` : 'All Priorities'}
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {!isCompletedList && (
            <Button
              size="sm"
              onPress={handleOpenAddItem}
              leftIcon={<Plus size={16} color="#FFFFFF" />}
            >
              Add Item
            </Button>
          )}
        </View>

        <Spacer size="sm" />

        {/* Checklist List */}
        {displayedItems.length === 0 ? (
          <View style={styles.emptyChecklist}>
            <Text variant="body" color="textMuted" align="center">
              {currentItems.length === 0
                ? 'Your checklist is empty. Add your first item!'
                : 'No items match your selected filter.'}
            </Text>
            {currentItems.length === 0 && !isCompletedList && (
              <View style={{ marginTop: 12 }}>
                <Button size="sm" onPress={handleOpenAddItem}>
                  Add First Item
                </Button>
              </View>
            )}
          </View>
        ) : (
          displayedItems.map((item) => (
            <PurchaseItemRow
              key={item.id}
              item={item}
              onToggle={toggleItem}
              onDelete={isCompletedList ? undefined : handleDeleteItem}
              onEdit={isCompletedList ? undefined : handleOpenEditItem}
            />
          ))
        )}
      </ScrollView>

      {/* Add / Edit Item Modal */}
      <Modal
        visible={isItemModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsItemModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="bold">
                {editingItemId ? 'Edit Item' : 'Add Item to List'}
              </Text>
              <TouchableOpacity onPress={() => setIsItemModalOpen(false)}>
                <X size={22} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer size="md" />

            <Input
              label="Item Name *"
              placeholder="e.g. Milk, Apples, USB Cable"
              value={itemName}
              onChangeText={setItemName}
              autoFocus
            />

            <Spacer size="xs" />

            <View style={styles.quantityUnitRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Input
                  label="Quantity"
                  placeholder="1"
                  keyboardType="numeric"
                  value={itemQuantity}
                  onChangeText={setItemQuantity}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Unit"
                  placeholder="e.g. litres, kg, pack, pcs"
                  value={itemUnit}
                  onChangeText={setItemUnit}
                />
              </View>
            </View>

            <Spacer size="xs" />

            <Input
              label="Estimated Price (Optional)"
              placeholder="e.g. 60"
              keyboardType="numeric"
              value={itemPrice}
              onChangeText={setItemPrice}
              leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
            />

            <Spacer size="xs" />

            {/* Priority Picker */}
            <Text variant="caption" weight="medium" color="textSecondary" style={{ marginBottom: 6 }}>
              Priority Level
            </Text>
            <View style={styles.priorityRow}>
              {(['essential', 'important', 'optional', 'low'] as PurchasePriority[]).map((p) => {
                const isSelected = itemPriority === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityPill,
                      {
                        backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceSubtle,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                    onPress={() => setItemPriority(p)}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color: isSelected ? '#FFFFFF' : theme.colors.textSecondary,
                        textTransform: 'uppercase',
                      }}
                    >
                      {p}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Spacer size="xs" />

            <Input
              label="Notes (Optional)"
              placeholder="e.g. Prefer organic or brand name"
              value={itemNotes}
              onChangeText={setItemNotes}
            />

            <Spacer size="lg" />

            <View style={styles.modalButtons}>
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsItemModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                style={{ flex: 1 }}
                loading={isSubmittingItem}
                onPress={handleSaveItem}
              >
                {editingItemId ? 'Update Item' : 'Add Item'}
              </Button>
            </View>
          </View>
        </View>
      </Modal>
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
  navActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  navActionBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  summaryCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  summaryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  progressBarTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statCol: {
    alignItems: 'center',
  },
  overBudgetBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 10,
    borderRadius: 8,
    marginTop: 12,
    gap: 6,
  },
  overBudgetText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#EF4444',
    flex: 1,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 8,
  },
  filterChipsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
  },
  emptyChecklist: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 36,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quantityUnitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  priorityPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});
