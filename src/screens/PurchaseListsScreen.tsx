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
import { usePurchaseStore, useCategoryStore } from '@/stores';
import { PurchaseListStatus } from '@/types';
import { formatCurrency, toMinorUnits } from '@/utils';
import { WishlistScreen } from './WishlistScreen';
import { BudgetsScreen } from './BudgetsScreen';
import {
  Plus,
  ShoppingBag,
  CheckCircle,
  Archive,
  Layers,
  X,
  TrendingUp,
  Bookmark,
  Target,
} from 'lucide-react-native';

type FilterType = 'all' | 'active' | 'completed' | 'archived';
type PlannerSection = 'budgets' | 'lists' | 'wishlist';

export const PurchaseListsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { lists, isLoading, fetchLists, createList, duplicateList, deleteList } =
    usePurchaseStore();
  const { categories, fetchCategories } = useCategoryStore();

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
    <Screen style={styles.screenContainer}>
      {/* Top Planner Section Toggle */}
      <View style={[styles.topSegmentContainer, { backgroundColor: theme.colors.surfaceSubtle }]}>
        <TouchableOpacity
          style={[
            styles.topSegmentTab,
            plannerSection === 'budgets' && {
              backgroundColor: theme.colors.surface,
              ...theme.shadows.sm,
            },
          ]}
          onPress={() => setPlannerSection('budgets')}
          activeOpacity={0.7}
        >
          <Target
            size={16}
            color={plannerSection === 'budgets' ? theme.colors.primary : theme.colors.textMuted}
          />
          <Text
            style={[
              styles.topSegmentText,
              {
                color: plannerSection === 'budgets' ? theme.colors.primary : theme.colors.textMuted,
                fontWeight: plannerSection === 'budgets' ? '700' : '500',
              },
            ]}
          >
            Budgets
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.topSegmentTab,
            plannerSection === 'lists' && {
              backgroundColor: theme.colors.surface,
              ...theme.shadows.sm,
            },
          ]}
          onPress={() => setPlannerSection('lists')}
          activeOpacity={0.7}
        >
          <ShoppingBag
            size={16}
            color={plannerSection === 'lists' ? theme.colors.primary : theme.colors.textMuted}
          />
          <Text
            style={[
              styles.topSegmentText,
              {
                color: plannerSection === 'lists' ? theme.colors.primary : theme.colors.textMuted,
                fontWeight: plannerSection === 'lists' ? '700' : '500',
              },
            ]}
          >
            Shopping Lists
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.topSegmentTab,
            plannerSection === 'wishlist' && {
              backgroundColor: theme.colors.surface,
              ...theme.shadows.sm,
            },
          ]}
          onPress={() => setPlannerSection('wishlist')}
          activeOpacity={0.7}
        >
          <Bookmark
            size={16}
            color={plannerSection === 'wishlist' ? theme.colors.primary : theme.colors.textMuted}
          />
          <Text
            style={[
              styles.topSegmentText,
              {
                color: plannerSection === 'wishlist' ? theme.colors.primary : theme.colors.textMuted,
                fontWeight: plannerSection === 'wishlist' ? '700' : '500',
              },
            ]}
          >
            Wishlist & Goals
          </Text>
        </TouchableOpacity>
      </View>

      {plannerSection === 'budgets' ? (
        <BudgetsScreen />
      ) : plannerSection === 'wishlist' ? (
        <WishlistScreen />
      ) : (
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
                Purchase Planner
              </Text>
              <Text variant="caption" color="textMuted">
                Plan purchases, checklist items, & auto-record expenses
              </Text>
            </View>

            <Button
              size="sm"
              onPress={() => setIsCreateModalOpen(true)}
              leftIcon={<Plus size={16} color="#FFFFFF" />}
            >
              New List
            </Button>
          </View>

          {/* Quick Stat Tiles */}
          <View style={styles.statRow}>
            <Card variant="flat" style={styles.statCard}>
              <View style={styles.statIconBadge}>
                <ShoppingBag size={18} color={theme.colors.primary} />
              </View>
              <Text variant="caption" color="textMuted" style={styles.statLabel}>
                Active Lists
              </Text>
              <Text variant="h3" weight="bold">
                {activeLists.length}
              </Text>
            </Card>

            <Card variant="flat" style={styles.statCard}>
              <View style={[styles.statIconBadge, { backgroundColor: 'rgba(16, 185, 129, 0.12)' }]}>
                <TrendingUp size={18} color={theme.colors.income} />
              </View>
              <Text variant="caption" color="textMuted" style={styles.statLabel}>
                Planned Total
              </Text>
              <Text variant="h3" weight="bold">
                {formatCurrency(totalPlannedEstimatedSpendMinor)}
              </Text>
            </Card>
          </View>

          {/* Filter Segmented Chips */}
          <View style={styles.filterRow}>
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
                    style={[
                      styles.filterChipText,
                      {
                        color: isSelected ? '#FFFFFF' : theme.colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                  >
                    {filter.charAt(0).toUpperCase() + filter.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Spacer size="md" />

          {/* Purchase Lists Items */}
          {filteredLists.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: theme.colors.surfaceSubtle },
                ]}
              >
                <ShoppingBag size={40} color={theme.colors.textMuted} />
              </View>
              <Text variant="h4" weight="semibold" style={styles.emptyTitle}>
                No {activeFilter !== 'all' ? activeFilter : ''} purchase lists found
              </Text>
              <Text variant="body" color="textMuted" align="center" style={styles.emptySubtitle}>
                Organize your groceries, shopping items, and planned purchases in advance.
              </Text>
              <Spacer size="md" />
              <Button onPress={() => setIsCreateModalOpen(true)}>
                Create Your First List
              </Button>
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
              <Text variant="h3" weight="bold">
                Create Purchase List
              </Text>
              <TouchableOpacity
                onPress={() => setIsCreateModalOpen(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <X size={22} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer size="md" />

            <Input
              label="List Name"
              placeholder="e.g. Weekly Groceries, Electronics, Travel"
              value={newListName}
              onChangeText={setNewListName}
              autoFocus
            />

            <Spacer size="sm" />

            <Input
              label="Estimated Budget (Optional)"
              placeholder="e.g. 2500"
              keyboardType="numeric"
              value={newListBudget}
              onChangeText={setNewListBudget}
              leftIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
            />

            <Spacer size="sm" />

            {/* Category selection */}
            <Text variant="caption" weight="medium" color="textSecondary" style={{ marginBottom: 6 }}>
              Default Category (Optional)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
              <TouchableOpacity
                style={[
                  styles.categoryPill,
                  {
                    borderColor: selectedCategoryId === undefined ? theme.colors.primary : theme.colors.border,
                    backgroundColor: selectedCategoryId === undefined ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                  },
                ]}
                onPress={() => setSelectedCategoryId(undefined)}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '600',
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
                          backgroundColor: isCatSelected ? 'rgba(99, 102, 241, 0.12)' : 'transparent',
                        },
                      ]}
                      onPress={() => setSelectedCategoryId(cat.id)}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '600',
                          color: isCatSelected ? theme.colors.primary : theme.colors.textSecondary,
                        }}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>

            <Spacer size="lg" />

            <View style={styles.modalButtons}>
              <Button
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                style={{ flex: 1 }}
                loading={isSubmitting}
                onPress={handleCreateList}
              >
                Create List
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
  topSegmentContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    borderRadius: 14,
    padding: 4,
  },
  topSegmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  topSegmentText: {
    fontSize: 13,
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
  statRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 14,
  },
  statIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(99, 102, 241, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: {
    marginBottom: 4,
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
