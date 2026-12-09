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
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Card, Spacer, Badge } from '@/components/ui';
import { WishlistItemCard, WishlistInsightsBanner } from '@/components/wishlist';
import { useTheme } from '@/theme';
import { useWishlistStore, useCategoryStore } from '@/stores';
import { WishlistItem, WishlistPriority } from '@/types';
import { formatCurrency, toMinorUnits, validateWishlistItem } from '@/utils';
import {
  Plus,
  Bookmark,
  Search,
  X,
  PiggyBank,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react-native';

interface WishlistScreenProps {
  embedded?: boolean;
}

type GoalFilter = 'all' | 'planned' | 'saved' | 'achieved' | 'archived';

export const WishlistScreen: React.FC<WishlistScreenProps> = ({ embedded = false }) => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const {
    items,
    insights,
    isLoading,
    fetchWishlist,
    createItem,
    allocateSavings,
    deleteItem,
  } = useWishlistStore();
  const { categories, fetchCategories } = useCategoryStore();

  const [activeStatus, setActiveStatus] = useState<GoalFilter>('all');
  const [activePriority, setActivePriority] = useState<WishlistPriority | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Item Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [savedAmount, setSavedAmount] = useState('');
  const [priority, setPriority] = useState<WishlistPriority>('important');
  const [targetDate, setTargetDate] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Quick Savings Modal
  const [savingsModalItem, setSavingsModalItem] = useState<WishlistItem | null>(null);
  const [savingsInput, setSavingsInput] = useState('');
  const [isSavingSubmitting, setIsSavingSubmitting] = useState(false);

  useEffect(() => {
    fetchWishlist();
    fetchCategories();
  }, []);

  const handleRefresh = async () => {
    await Promise.all([fetchWishlist(), fetchCategories()]);
  };

  const filteredItems = useMemo(() => {
    const statusFiltered = items.filter((item) => {
      if (activeStatus === 'all') return true;
      if (activeStatus === 'archived') return item.status === 'archived';
      if (item.status === 'archived') return false;
      if (activeStatus === 'achieved') {
        return item.status === 'purchased' ||
          (item.estimatedPriceMinor > 0 && item.savedAmountMinor >= item.estimatedPriceMinor);
      }
      if (item.status === 'purchased') return false;
      if (activeStatus === 'saved') return item.savedAmountMinor > 0 && item.savedAmountMinor < item.estimatedPriceMinor;
      return item.savedAmountMinor <= 0;
    });

    const priorityFiltered = activePriority === 'all'
      ? statusFiltered
      : statusFiltered.filter((item) => item.priority === activePriority);
    const query = searchQuery.trim().toLowerCase();
    return query
      ? priorityFiltered.filter((item) =>
          item.name.toLowerCase().includes(query) ||
          item.description?.toLowerCase().includes(query) ||
          item.categoryName?.toLowerCase().includes(query)
        )
      : priorityFiltered;
  }, [items, activeStatus, activePriority, searchQuery]);

  const handleOpenAddModal = () => {
    setName('');
    setPrice('');
    setSavedAmount('');
    setPriority('important');
    setTargetDate('');
    setCategoryId(undefined);
    setDescription('');
    setProductUrl('');
    setIsAddModalOpen(true);
  };

  const handleCreateWishlistItem = async () => {
    const estPriceMinor = price ? toMinorUnits(price) : 0;
    const initialSavedMinor = savedAmount ? toMinorUnits(savedAmount) : 0;

    const validation = validateWishlistItem({
      name,
      estimatedPriceMinor: estPriceMinor,
      savedAmountMinor: initialSavedMinor,
    });

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    setIsSubmitting(true);
    try {
      await createItem({
        name: name.trim(),
        description: description.trim() || undefined,
        estimatedPriceMinor: estPriceMinor,
        savedAmountMinor: initialSavedMinor,
        priority,
        targetDate: targetDate.trim() || undefined,
        categoryId,
        productUrl: productUrl.trim() || undefined,
      });

      setIsAddModalOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create wishlist item');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleOpenAddSavings = (item: WishlistItem) => {
    setSavingsModalItem(item);
    setSavingsInput('');
  };

  const handleSaveAllocatedSavings = async () => {
    if (!savingsModalItem || !savingsInput) return;
    const amountMinor = toMinorUnits(savingsInput);
    if (amountMinor <= 0) {
      Alert.alert('Validation Error', 'Savings amount must be greater than zero.');
      return;
    }

    setIsSavingSubmitting(true);
    try {
      await allocateSavings(savingsModalItem.id, amountMinor);
      setSavingsModalItem(null);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to allocate savings');
    } finally {
      setIsSavingSubmitting(false);
    }
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete Wishlist Item', 'Are you sure you want to remove this planned item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItem(id);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to delete item');
          }
        },
      },
    ]);
  };

  const handleConvertToExpense = (item: WishlistItem) => {
    (navigation as any).navigate('ConvertWishlist', { itemId: item.id });
  };

  const handleOpenDetail = (id: string) => {
    (navigation as any).navigate('WishlistDetail', { itemId: id });
  };

  const content = (
    <>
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
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text variant="h2" weight="bold">
              Wishlist Goals
            </Text>
            <Text variant="caption" color="textMuted">
              Plan future purchases & track goal savings
            </Text>
          </View>

          <Button
            title="Add Goal"
            size="sm"
            onPress={handleOpenAddModal}
            leadingIcon={<Plus size={16} color={theme.colors.textInverse} strokeWidth={2.2} />}
          />
        </View>

        {/* Insights Banner */}
        <WishlistInsightsBanner insights={insights} />

        {/* Search Bar */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <Search size={18} color={theme.colors.textMuted} />
          <Input
            placeholder="Search wishlist items..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            containerStyle={styles.searchInput}
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <Spacer y="sm" />

        {/* Status Filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {([
            ['all', 'All'],
            ['planned', 'Planned'],
            ['saved', 'Saved'],
            ['achieved', 'Achieved'],
            ['archived', 'Archived'],
          ] as [GoalFilter, string][]).map(([status, label]) => {
                const isSelected = activeStatus === status;
              return (
                <TouchableOpacity
                  key={status}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.primary
                        : theme.colors.surfaceSubtle,
                      borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                    },
                  ]}
                  onPress={() => setActiveStatus(status)}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      {
                        color: isSelected ? theme.colors.textInverse : theme.colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
        </ScrollView>

        <Spacer y="sm" />

        {/* Priority Filter Row */}
        <View style={styles.priorityFilterRow}>
          <Text variant="caption" color="muted" style={{ marginRight: 6 }}>
            Priority:
          </Text>
          {(['all', 'essential', 'important', 'optional'] as (WishlistPriority | 'all')[]).map(
            (p) => {
              const isSelected = activePriority === p;
              return (
                <TouchableOpacity
                  key={p}
                  style={[
                    styles.priorityChip,
                    {
                      backgroundColor: isSelected
                        ? theme.colors.primarySubtle
                        : 'transparent',
                      borderColor: isSelected ? theme.colors.primary : theme.colors.borderSubtle,
                    },
                  ]}
                  onPress={() => setActivePriority(p)}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? theme.colors.primary : theme.colors.textSecondary,
                      textTransform: 'capitalize',
                    }}
                  >
                    {p}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        <Spacer y="md" />

        {/* Wishlist Items List */}
        {filteredItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: theme.colors.surfaceSubtle },
              ]}
            >
              <Bookmark size={40} color={theme.colors.textMuted} />
            </View>
            <Text variant="subtitle" weight="semibold" style={styles.emptyTitle}>
              No {activeStatus !== 'all' ? activeStatus : ''} goals found
            </Text>
            <Text variant="body" color="muted" align="center" style={styles.emptySubtitle}>
              Plan your future purchases without impacting your current monthly expenses.
            </Text>
            <Spacer y="md" />
            <Button title="Add Your First Goal" onPress={handleOpenAddModal} />
          </View>
        ) : (
          filteredItems.map((item) => (
            <WishlistItemCard
              key={item.id}
              item={item}
              onPress={handleOpenDetail}
              onAddSavings={handleOpenAddSavings}
              onConvertToExpense={handleConvertToExpense}
              onDelete={handleDelete}
            />
          ))
        )}
      </ScrollView>

      {/* Add Wishlist Item Modal */}
      <Modal
        visible={isAddModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsAddModalOpen(false)}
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
                Add to Wishlist
              </Text>
              <TouchableOpacity onPress={() => setIsAddModalOpen(false)}>
                <X size={22} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <Input
                label="Product / Item Name *"
                placeholder="e.g. Sony Headphones, iPad, Winter Coat"
                value={name}
                onChangeText={setName}
                autoFocus
              />

              <Spacer y="xs" />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Target Price *"
                    placeholder="e.g. 15000"
                    keyboardType="numeric"
                    value={price}
                    onChangeText={setPrice}
                    leadingIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Current Saved"
                    placeholder="0"
                    keyboardType="numeric"
                    value={savedAmount}
                    onChangeText={setSavedAmount}
                    leadingIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
                  />
                </View>
              </View>

              <Spacer y="xs" />

              {/* Priority Picker */}
              <Text variant="caption" weight="medium" color="secondary" style={{ marginBottom: 6 }}>
                Priority Level
              </Text>
              <View style={styles.priorityRow}>
                {(['essential', 'important', 'optional', 'low'] as WishlistPriority[]).map((p) => {
                  const isSelected = priority === p;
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
                      onPress={() => setPriority(p)}
                    >
                      <Text
                        style={{
                          fontSize: 11,
                          fontWeight: '700',
                          color: isSelected ? theme.colors.textInverse : theme.colors.textSecondary,
                          textTransform: 'uppercase',
                        }}
                      >
                        {p}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Spacer y="xs" />

              <Input
                label="Target Purchase Date (YYYY-MM-DD)"
                placeholder="e.g. 2026-12-25"
                value={targetDate}
                onChangeText={setTargetDate}
              />

              <Spacer y="xs" />

              {/* Category selector */}
              <Text variant="caption" weight="medium" color="secondary" style={{ marginBottom: 6 }}>
                Category (Optional)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <TouchableOpacity
                  style={[
                    styles.categoryPill,
                    {
                      borderColor: categoryId === undefined ? theme.colors.primary : theme.colors.border,
                      backgroundColor: categoryId === undefined ? theme.colors.primarySubtle : 'transparent',
                    },
                  ]}
                  onPress={() => setCategoryId(undefined)}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: categoryId === undefined ? theme.colors.primary : theme.colors.textSecondary }}>
                    None
                  </Text>
                </TouchableOpacity>

                {categories
                  .filter((c) => c.transactionType === 'expense' || c.transactionType === 'both')
                  .map((cat) => {
                    const isCatSelected = categoryId === cat.id;
                    return (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.categoryPill,
                          {
                            borderColor: isCatSelected ? theme.colors.primary : theme.colors.border,
                            backgroundColor: isCatSelected ? theme.colors.primarySubtle : 'transparent',
                          },
                        ]}
                        onPress={() => setCategoryId(cat.id)}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '600', color: isCatSelected ? theme.colors.primary : theme.colors.textSecondary }}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
              </ScrollView>

              <Input
                label="Notes / Description"
                placeholder="e.g. Specs, model number, preferred brand"
                value={description}
                onChangeText={setDescription}
              />

              <Spacer y="xs" />

              <Input
                label="Product URL (Optional)"
                placeholder="https://..."
                value={productUrl}
                onChangeText={setProductUrl}
              />
            </ScrollView>

            <Spacer y="lg" />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsAddModalOpen(false)}
              />
              <Button
                title="Add Goal"
                style={{ flex: 1 }}
                loading={isSubmitting}
                onPress={handleCreateWishlistItem}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Quick Add Savings Modal */}
      <Modal
        visible={Boolean(savingsModalItem)}
        animationType="fade"
        transparent
        onRequestClose={() => setSavingsModalItem(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.savingsModalSheet,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <PiggyBank size={20} color={theme.colors.primary} />
                <Text variant="h3" weight="bold">
                  Add Savings
                </Text>
              </View>
              <TouchableOpacity onPress={() => setSavingsModalItem(null)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="sm" />

            {savingsModalItem && (
              <Text variant="body" color="secondary">
                Allocating towards:{' '}
                <Text weight="bold" color="primary">
                  {savingsModalItem.name}
                </Text>
              </Text>
            )}

            <Spacer y="md" />

            <Input
              label="Amount to Add to Savings"
              placeholder="e.g. 2000"
              keyboardType="numeric"
              value={savingsInput}
              onChangeText={setSavingsInput}
              leadingIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
              autoFocus
            />

            <Spacer y="lg" />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setSavingsModalItem(null)}
              />
              <Button
                title="Allocate Savings"
                style={{ flex: 1 }}
                loading={isSavingSubmitting}
                onPress={handleSaveAllocatedSavings}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );

  if (embedded) {
    return <View style={styles.screenContainer}>{content}</View>;
  }

  return (
    <Screen padding="none" style={styles.screenContainer}>
      {content}
    </Screen>
  );
};

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 48,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    height: 44,
  },
  searchInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingHorizontal: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 13,
  },
  priorityFilterRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  priorityChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    maxWidth: 280,
    marginBottom: 8,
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
  savingsModalSheet: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    margin: 20,
    alignSelf: 'center',
    width: '90%',
    marginBottom: 'auto',
    marginTop: 'auto',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    marginRight: 8,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});
