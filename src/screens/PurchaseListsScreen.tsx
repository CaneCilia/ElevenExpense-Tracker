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
import { Screen, Text, Button, Input, Card, Spacer } from '@/components/ui';
import { PurchaseListCard } from '@/components/purchase';
import { useTheme } from '@/theme';
import { usePurchaseStore, useCategoryStore, useSettingsStore } from '@/stores';
import { PurchaseListStatus, CURRENCIES } from '@/types';
import { formatCurrency, toMinorUnits } from '@/utils';
import { WishlistScreen } from './WishlistScreen';
import {
  Plus,
  ShoppingBag,
  TrendingUp,
  Bookmark,
  X,
} from 'lucide-react-native';

type FilterType = 'all' | 'active' | 'completed' | 'archived';
type PlannerSection = 'lists' | 'wishlist';

export const PurchaseListsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { lists, isLoading, fetchLists, createList, duplicateList, deleteList } =
    usePurchaseStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { preferences } = useSettingsStore();

  const currencySymbol = CURRENCIES[preferences.baseCurrency]?.symbol || '₹';

  const [plannerSection, setPlannerSection] = useState<PlannerSection>('lists');
  const [activeFilter, setActiveFilter] = useState<FilterType>('active');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newListName, setNewListName] = useState('');
  const [newListBudget, setNewListBudget] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | undefined>(undefined);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    fetchLists();
    fetchCategories();
  }, []);

  const handleRefresh = async () => {
    await Promise.all([fetchLists(), fetchCategories()]);
  };

  const filteredLists = useMemo(() => {
    if (activeFilter === 'all') return lists;
    return lists.filter((l) => l.status === activeFilter);
  }, [lists, activeFilter]);

  // Aggregate stats
  const activeLists = useMemo(() => lists.filter((l) => l.status === 'active'), [lists]);
  const totalPlannedEstimatedSpendMinor = useMemo(() => {
    return activeLists.reduce((sum, l) => sum + l.estimatedTotalMinor, 0);
  }, [activeLists]);

  const handleCreateList = async () => {
    if (!newListName.trim()) {
      Alert.alert('Required', 'Please enter a name for the purchase list.');
      return;
    }

    setIsSubmitting(true);
    try {
      const budgetMinor = newListBudget ? toMinorUnits(newListBudget) : 0;
      const created = await createList({
        name: newListName.trim(),
        categoryId: selectedCategoryId,
        budgetMinor,
      });

      setIsCreateModalOpen(false);
      setNewListName('');
      setNewListBudget('');
      setSelectedCategoryId(undefined);

      // Navigate directly into newly created list
      (navigation as any).navigate('PurchaseListDetail', { listId: created.id });
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to create list');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDuplicate = (id: string) => {
    Alert.alert('Duplicate List', 'Do you want to create a copy of this list and all its items?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Duplicate',
        onPress: async () => {
          try {
            await duplicateList(id);
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to duplicate list');
          }
        },
      },
    ]);
  };

  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete List',
      'Are you sure you want to permanently delete this list and all its items?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteList(id);
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to delete list');
            }
          },
        },
      ]
    );
  };

  const handleOpenList = (id: string) => {
    (navigation as any).navigate('PurchaseListDetail', { listId: id });
  };

  return (
    <Screen padding="none" style={styles.screenContainer}>
      {/* Top Planner Section Toggle */}
      <View
        style={[
          styles.topSegmentContainer,
          {
            backgroundColor: theme.colors.surfaceSubtle,
            borderColor: theme.colors.border,
          },
        ]}
      >
        <TouchableOpacity
          style={[
            styles.topSegmentTab,
            plannerSection === 'lists' && {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderWidth: 1,
            },
          ]}
          onPress={() => setPlannerSection('lists')}
          activeOpacity={0.7}
        >
          <ShoppingBag
            size={16}
            color={plannerSection === 'lists' ? theme.colors.textPrimary : theme.colors.textMuted}
          />
          <Text
            variant="captionMedium"
            weight={plannerSection === 'lists' ? '600' : '500'}
            style={{
              color: plannerSection === 'lists' ? theme.colors.textPrimary : theme.colors.textMuted,
            }}
          >
            Shopping Lists
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.topSegmentTab,
            plannerSection === 'wishlist' && {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderWidth: 1,
            },
          ]}
          onPress={() => setPlannerSection('wishlist')}
          activeOpacity={0.7}
        >
          <Bookmark
            size={16}
            color={plannerSection === 'wishlist' ? theme.colors.textPrimary : theme.colors.textMuted}
          />
          <Text
            variant="captionMedium"
            weight={plannerSection === 'wishlist' ? '600' : '500'}
            style={{
              color: plannerSection === 'wishlist' ? theme.colors.textPrimary : theme.colors.textMuted,
            }}
          >
            Wishlist & Goals
          </Text>
        </TouchableOpacity>
      </View>

      {plannerSection === 'wishlist' ? (
        <WishlistScreen embedded />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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
            <View style={styles.headerTextCol}>
              <Text variant="captionMedium" color="muted">
                PURCHASE HUB
              </Text>
              <Text variant="h2" weight="700">
                Shopping Lists
              </Text>
            </View>

            <Button
              title="New List"
              size="sm"
              onPress={() => setIsCreateModalOpen(true)}
              leadingIcon={<Plus size={16} color="#FFFFFF" />}
            />
          </View>

          {/* Quick Stat Tiles */}
          <View style={styles.statRow}>
            <Card variant="flat" padding="md" style={styles.statCard}>
              <View style={[styles.statIconBadge, { backgroundColor: theme.colors.primarySubtle }]}>
                <ShoppingBag size={16} color={theme.colors.primary} />
              </View>
              <Text variant="caption" color="muted" style={styles.statLabel}>
                Active Lists
              </Text>
              <Text variant="h3" weight="700" tabular>
                {activeLists.length}
              </Text>
            </Card>

            <Card variant="flat" padding="md" style={styles.statCard}>
              <View style={[styles.statIconBadge, { backgroundColor: theme.colors.incomeSubtle }]}>
                <TrendingUp size={16} color={theme.colors.income} />
              </View>
              <Text variant="caption" color="muted" style={styles.statLabel}>
                Planned Total
              </Text>
              <Text variant="h3" weight="700" tabular>
                {formatCurrency(totalPlannedEstimatedSpendMinor)}
              </Text>
            </Card>
          </View>

          {/* Filter Segmented Chips */}
          <View style={styles.filterScroll}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {(['active', 'all', 'completed', 'archived'] as FilterType[]).map((filter) => {
                const isSelected = activeFilter === filter;
                return (
                  <TouchableOpacity
                    key={filter}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: isSelected
                          ? theme.colors.primary
                          : theme.colors.surfaceSubtle,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                    onPress={() => setActiveFilter(filter)}
                    activeOpacity={0.7}
                  >
                    <Text
                      variant="captionMedium"
                      weight={isSelected ? '600' : '500'}
                      style={{
                        color: isSelected ? '#FFFFFF' : theme.colors.textSecondary,
                      }}
                    >
                      {filter.charAt(0).toUpperCase() + filter.slice(1)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <Spacer y="xs" />

          {/* Purchase Lists Items */}
          {filteredLists.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.colors.surfaceSubtle },
                ]}
              >
                <ShoppingBag size={36} color={theme.colors.textMuted} />
              </View>
              <Text variant="subtitle" weight="600" style={styles.emptyTitle}>
                No {activeFilter !== 'all' ? activeFilter : ''} purchase lists found
              </Text>
              <Text variant="body" color="muted" align="center" style={styles.emptySubtitle}>
                Organize your groceries, shopping items, and planned purchases in advance.
              </Text>
              <Spacer y="md" />
              <Button title="Create Your First List" onPress={() => setIsCreateModalOpen(true)} />
            </View>
          ) : (
            filteredLists.map((list) => (
              <PurchaseListCard
                key={list.id}
                list={list}
                onPress={handleOpenList}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
              />
            ))
          )}
        </ScrollView>
      )}

      {/* Create List Modal */}
      <Modal
        visible={isCreateModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsCreateModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="700">
                Create Purchase List
              </Text>
              <TouchableOpacity
                onPress={() => setIsCreateModalOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            <Input
              label="List Name"
              placeholder="e.g. Weekly Groceries, Electronics, Travel"
              value={newListName}
              onChangeText={setNewListName}
              autoFocus
            />

            <Spacer y="sm" />

            <Input
              label="Estimated Budget (Optional)"
              placeholder="e.g. 2500"
              keyboardType="numeric"
              value={newListBudget}
              onChangeText={setNewListBudget}
              leadingIcon={<Text variant="captionMedium" weight="600" color="muted">{currencySymbol}</Text>}
            />

            <Spacer y="sm" />

            {/* Category selection */}
            <Text variant="caption" weight="500" color="secondary" style={{ marginBottom: 6 }}>
              Default Category (Optional)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              <TouchableOpacity
                style={[
                  styles.categoryPill,
                  {
                    borderColor: selectedCategoryId === undefined ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selectedCategoryId === undefined ? theme.colors.primarySubtle : 'transparent',
                  },
                ]}
                onPress={() => setSelectedCategoryId(undefined)}
              >
                <Text
                  variant="caption"
                  weight="600"
                  style={{
                    color: selectedCategoryId === undefined ? theme.colors.primary : theme.colors.textSecondary,
                  }}
                >
                  None
                </Text>
              </TouchableOpacity>

              {categories
                .filter((c) => c.transactionType === 'expense' || c.transactionType === 'both')
                .map((cat) => {
                  const isCatSelected = selectedCategoryId === cat.id;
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
                      onPress={() => setSelectedCategoryId(cat.id)}
                    >
                      <Text
                        variant="caption"
                        weight="600"
                        style={{
                          color: isCatSelected ? theme.colors.primary : theme.colors.textSecondary,
                        }}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            <Spacer y="lg" />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsCreateModalOpen(false)}
              />
              <Button
                title="Create List"
                style={{ flex: 1 }}
                loading={isSubmitting}
                onPress={handleCreateList}
              />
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
  topSegmentContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
  },
  topSegmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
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
  headerTextCol: {
    flex: 1,
  },
  statRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
  },
  statIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: {
    marginBottom: 2,
  },
  filterScroll: {
    marginBottom: 16,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    marginBottom: 6,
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
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryScroll: {
    flexDirection: 'row',
    marginBottom: 4,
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
