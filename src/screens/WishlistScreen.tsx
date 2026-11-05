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
import { WishlistItem, WishlistPriority, WishlistStatus } from '@/types';
import { formatCurrency, toMinorUnits, filterWishlistItems, validateWishlistItem } from '@/utils';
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

export const WishlistScreen: React.FC = () => {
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

  const [activeStatus, setActiveStatus] = useState<WishlistStatus | 'all'>('active');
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
    return filterWishlistItems(
      items,
      activeStatus === 'all' ? undefined : activeStatus,
      activePriority === 'all' ? undefined : activePriority,
      searchQuery
    );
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

  return (
    <Screen style={styles.screenContainer}>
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
              Wishlist & Buy Later
            </Text>
            <Text variant="caption" color="textMuted">
              Plan future purchases & track goal savings
            </Text>
          </View>

          <Button
            size="sm"
            onPress={handleOpenAddModal}
            leftIcon={<Plus size={16} color="#FFFFFF" />}
          >
            Add Goal
          </Button>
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
            style={styles.searchInput}
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <X size={16} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <Spacer size="sm" />

        {/* Status Filters */}
        <View style={styles.filterRow}>
          {(['active', 'all', 'purchased', 'archived'] as (WishlistStatus | 'all')[]).map(
            (status) => {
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
                        color: isSelected ? '#FFFFFF' : theme.colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        <Spacer size="sm" />

        {/* Priority Filter Row */}
        <View style={styles.priorityFilterRow}>
          <Text variant="caption" color="textMuted" style={{ marginRight: 6 }}>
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
                        ? 'rgba(99, 102, 241, 0.15)'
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

        <Spacer size="md" />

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
            <Text variant="h4" weight="semibold" style={styles.emptyTitle}>
              No {activeStatus !== 'all' ? activeStatus : ''} wishlist items found
            </Text>
            <Text variant="body" color="textMuted" align="center" style={styles.emptySubtitle}>
              Plan your future purchases without impacting your current monthly expenses.
            </Text>
            <Spacer size="md" />
            <Button onPress={handleOpenAddModal}>Add Your First Goal</Button>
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

            <Spacer size="md" />

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <Input
                label="Product / Item Name *"
                placeholder="e.g. Sony Headphones, iPad, Winter Coat"
                value={name}
                onChangeText={setName}
                autoFocus
              />

              <Spacer size="xs" />

              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Target Price *"
                    placeholder="e.g. 15000"
                    keyboardType="numeric"
                    value={price}
                    onChangeText={setPrice}
                    leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Current Saved"
                    placeholder="0"
                    keyboardType="numeric"
                    value={savedAmount}
                    onChangeText={setSavedAmount}
                    leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
                  />
                </View>
              </View>

              <Spacer size="xs" />

              {/* Priority Picker */}
              <Text variant="caption" weight="medium" color="textSecondary" style={{ marginBottom: 6 }}>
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
                label="Target Purchase Date (YYYY-MM-DD)"
                placeholder="e.g. 2026-12-25"
                value={targetDate}
                onChangeText={setTargetDate}
              />

              <Spacer size="xs" />

              {/* Category selector */}
              <Text variant="caption" weight="medium" color="textSecondary" style={{ marginBottom: 6 }}>
                Category (Optional)
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                <TouchableOpacity
                  style={[
                    styles.categoryPill,
                    {
                      borderColor: categoryId === undefined ? theme.colors.primary : theme.colors.border,
                      backgroundColor: categoryId === undefined ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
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
                            backgroundColor: isCatSelected ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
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

              <Spacer size="xs" />

              <Input
                label="Product URL (Optional)"
                placeholder="https://..."
                value={productUrl}
                onChangeText={setProductUrl}
              />
            </ScrollView>

            <Spacer size="lg" />

            <View style={styles.modalButtons}>
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsAddModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                style={{ flex: 1 }}
                loading={isSubmitting}
                onPress={handleCreateWishlistItem}
              >
                Add Goal
              </Button>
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

            <Spacer size="sm" />

            {savingsModalItem && (
              <Text variant="body" color="textSecondary">
                Allocating towards:{' '}
                <Text weight="bold" color="textPrimary">
                  {savingsModalItem.name}
                </Text>
              </Text>
            )}

            <Spacer size="md" />

            <Input
              label="Amount to Add to Savings"
              placeholder="e.g. 2000"
              keyboardType="numeric"
              value={savingsInput}
              onChangeText={setSavingsInput}
              leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
              autoFocus
            />

            <Spacer size="lg" />

            <View style={styles.modalButtons}>
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setSavingsModalItem(null)}
              >
                Cancel
              </Button>
              <Button
                style={{ flex: 1 }}
                loading={isSavingSubmitting}
                onPress={handleSaveAllocatedSavings}
              >
                Allocate Savings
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
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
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
