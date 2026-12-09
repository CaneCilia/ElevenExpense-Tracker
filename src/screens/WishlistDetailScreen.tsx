import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Linking,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Button, Input, Card, Spacer, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import { useWishlistStore, useCategoryStore } from '@/stores';
import { WishlistItem, WishlistPriority } from '@/types';
import {
  formatCurrency,
  toMinorUnits,
  calculateWishlistProgress,
  calculateDaysRemaining,
  validateWishlistItem,
} from '@/utils';
import {
  ArrowLeft,
  Calendar,
  PiggyBank,
  CheckCircle2,
  Trash2,
  Edit2,
  ExternalLink,
  Plus,
  Minus,
  X,
} from 'lucide-react-native';

const PRIORITY_CONFIG: Record<WishlistPriority, { label: string; color: string; bg: string }> = {
  essential: { label: 'Essential', color: '#EF4444', bg: '#FEE2E2' },
  important: { label: 'Important', color: '#F59E0B', bg: '#FEF3C7' },
  optional: { label: 'Optional', color: '#3B82F6', bg: '#DBEAFE' },
  low: { label: 'Low', color: '#6B7280', bg: '#F3F4F6' },
};

export const WishlistDetailScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<any, any>>();
  const itemId = route.params?.itemId as string;

  const { activeItem, selectItem, updateItem, allocateSavings, deleteItem } = useWishlistStore();
  const { categories, fetchCategories } = useCategoryStore();

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editPriority, setEditPriority] = useState<WishlistPriority>('important');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editCategoryId, setEditCategoryId] = useState<string | undefined>(undefined);
  const [editDescription, setEditDescription] = useState('');
  const [editProductUrl, setEditProductUrl] = useState('');
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Quick Savings Input
  const [customSavings, setCustomSavings] = useState('');

  useEffect(() => {
    if (itemId) {
      selectItem(itemId);
      fetchCategories();
    }
  }, [itemId]);

  const item = activeItem;
  const isPurchased = item?.status === 'purchased';
  const isAchieved = isPurchased || Boolean(
    item && item.estimatedPriceMinor > 0 && item.savedAmountMinor >= item.estimatedPriceMinor
  );

  const progress = useMemo(() => {
    if (!item) return { fundingPercentage: 0, remainingMinor: 0, isFullyFunded: false };
    return calculateWishlistProgress(item.estimatedPriceMinor, item.savedAmountMinor);
  }, [item]);

  const dateInfo = useMemo(() => {
    if (!item?.targetDate) return { days: null, statusText: 'No date', isOverdue: false };
    return calculateDaysRemaining(item.targetDate);
  }, [item?.targetDate]);

  const priority = item ? PRIORITY_CONFIG[item.priority] : PRIORITY_CONFIG.important;

  const handleOpenEdit = () => {
    if (!item) return;
    setEditName(item.name);
    setEditPrice((item.estimatedPriceMinor / 100).toString());
    setEditPriority(item.priority);
    setEditTargetDate(item.targetDate || '');
    setEditCategoryId(item.categoryId);
    setEditDescription(item.description || '');
    setEditProductUrl(item.productUrl || '');
    setIsEditModalOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!item) return;
    const estPriceMinor = editPrice ? toMinorUnits(editPrice) : 0;

    const validation = validateWishlistItem({
      name: editName,
      estimatedPriceMinor: estPriceMinor,
    });

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.error);
      return;
    }

    setIsSubmittingEdit(true);
    try {
      await updateItem(item.id, {
        name: editName.trim(),
        description: editDescription.trim() || undefined,
        estimatedPriceMinor: estPriceMinor,
        priority: editPriority,
        targetDate: editTargetDate.trim() || undefined,
        categoryId: editCategoryId,
        productUrl: editProductUrl.trim() || undefined,
      });

      setIsEditModalOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to update item');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleAddQuickSavings = async (amountMinor: number) => {
    if (!item) return;
    try {
      await allocateSavings(item.id, amountMinor);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add savings');
    }
  };

  const handleAddCustomSavings = async () => {
    if (!item || !customSavings) return;
    const amountMinor = toMinorUnits(customSavings);
    if (amountMinor <= 0) return;

    try {
      await allocateSavings(item.id, amountMinor);
      setCustomSavings('');
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to add savings');
    }
  };

  const handleDelete = () => {
    if (!item) return;
    Alert.alert('Delete Wishlist Item', 'Are you sure you want to delete this wishlist item?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteItem(item.id);
            navigation.goBack();
          } catch (err: any) {
            Alert.alert('Error', err?.message || 'Failed to delete item');
          }
        },
      },
    ]);
  };

  const handleOpenLink = () => {
    if (!item?.productUrl) return;
    Linking.openURL(item.productUrl).catch(() => {
      Alert.alert('Error', 'Unable to open link.');
    });
  };

  const handleConvertToExpense = () => {
    if (!item) return;
    (navigation as any).navigate('ConvertWishlist', { itemId: item.id });
  };

  if (!item) {
    return (
      <Screen style={styles.screenContainer}>
        <View style={styles.centerLoading}>
          <Text variant="body" color="textMuted">
            Loading goal details...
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
            {item.name}
          </Text>
          <Text variant="caption" color="textMuted">
            {isPurchased ? 'Achieved · Purchased' : isAchieved ? 'Achieved' : `${progress.fundingPercentage}% Funded`}
          </Text>
        </View>

        <View style={styles.navActions}>
          {!isPurchased && (
            <TouchableOpacity
              style={styles.navActionBtn}
              onPress={handleOpenEdit}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Edit2 size={18} color={theme.colors.textMuted} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.navActionBtn}
            onPress={handleDelete}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Trash2 size={18} color={theme.colors.expense} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Hero Goal Card */}
        <Card variant="elevated" style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <View>
              <Text variant="caption" color="textMuted">
                TARGET GOAL PRICE
              </Text>
              <Text variant="h1" weight="bold" style={{ color: theme.colors.primary }}>
                {formatCurrency(item.estimatedPriceMinor)}
              </Text>
            </View>

            <View style={styles.headerBadges}>
              <View
                style={[
                  styles.priorityBadge,
                  { backgroundColor: isDark ? `${priority.color}33` : priority.bg },
                ]}
              >
                <Text style={[styles.priorityText, { color: priority.color }]}>
                  {priority.label}
                </Text>
              </View>

              {isPurchased && (
                <Badge label="Purchased" variant="neutral" size="sm" style={{ marginTop: 4 }} />
              )}
            </View>
          </View>

          <Spacer y="sm" />

          {/* Progress Bar */}
          <View style={styles.progressBarSection}>
            <View style={styles.progressLabelRow}>
              <Text variant="caption" color="textSecondary">
                Saved: {formatCurrency(item.savedAmountMinor || 0)}
              </Text>
              <Text
                variant="caption"
                weight="bold"
                style={{ color: progress.isFullyFunded ? theme.colors.income : theme.colors.primary }}
              >
                {progress.fundingPercentage}%
              </Text>
            </View>

            <View style={[styles.progressBarTrack, { backgroundColor: theme.colors.borderSubtle }]}>
              <View
                style={[
                  styles.progressBarFill,
                  {
                    width: `${progress.fundingPercentage}%`,
                    backgroundColor: progress.isFullyFunded ? theme.colors.income : theme.colors.primary,
                  },
                ]}
              />
            </View>

            {!isPurchased && (
              <Text variant="caption" color="textMuted" style={{ marginTop: 6 }}>
                Remaining needed: {formatCurrency(progress.remainingMinor)}
              </Text>
            )}
          </View>

          {/* Target Date Banner */}
          {item.targetDate && (
            <View style={[styles.dateBanner, { borderTopColor: theme.colors.borderSubtle }]}>
              <Calendar size={16} color={dateInfo.isOverdue ? '#EF4444' : theme.colors.primary} />
              <Text
                style={[
                  styles.dateBannerText,
                  { color: dateInfo.isOverdue ? '#EF4444' : theme.colors.textPrimary },
                ]}
              >
                Planned Purchase: {item.targetDate} ({dateInfo.statusText})
              </Text>
            </View>
          )}

          {/* Purchased details */}
          {isPurchased && (
            <View style={[styles.dateBanner, { borderTopColor: theme.colors.borderSubtle }]}>
              <CheckCircle2 size={16} color={theme.colors.income} />
              <Text style={[styles.dateBannerText, { color: theme.colors.income }]}>
                Purchased on {item.purchasedAt?.split('T')[0] || 'Recently'} for{' '}
                {formatCurrency(item.actualPriceMinor || item.estimatedPriceMinor)}
              </Text>
            </View>
          )}

          {/* CTA: Convert to Expense */}
          {!isPurchased && (
            <View style={{ marginTop: 14 }}>
              <Button
                title={
                  progress.isFullyFunded
                    ? 'Goal Fully Funded! Mark as Bought'
                    : 'Purchase & Record as Expense'
                }
                variant="primary"
                onPress={handleConvertToExpense}
                leadingIcon={<CheckCircle2 size={18} color={theme.colors.textInverse} />}
              />
            </View>
          )}
        </Card>

        {/* Quick Savings Allocator Section */}
        {!isPurchased && (
          <Card variant="flat" style={styles.allocatorCard}>
            <View style={styles.allocatorHeader}>
              <PiggyBank size={18} color={theme.colors.primary} />
              <Text variant="caption" weight="bold" color="muted">
                QUICK SAVINGS ALLOCATOR
              </Text>
            </View>

            <Spacer y="sm" />

            <View style={styles.quickChipRow}>
              {[50000, 100000, 200000, 500000].map((minor) => (
                <TouchableOpacity
                  key={minor}
                  style={[
                    styles.quickChip,
                    {
                      backgroundColor: 'rgba(99, 102, 241, 0.12)',
                      borderColor: theme.colors.primary,
                    },
                  ]}
                  onPress={() => handleAddQuickSavings(minor)}
                >
                  <Text style={[styles.quickChipText, { color: theme.colors.primary }]}>
                    +{formatCurrency(minor)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Spacer y="sm" />

            <View style={styles.customSavingsRow}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Input
                  placeholder="Custom amount (e.g. 1500)"
                  keyboardType="numeric"
                  value={customSavings}
                  onChangeText={setCustomSavings}
                  leadingIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
                />
              </View>
              <Button title="Add" size="sm" onPress={handleAddCustomSavings} />
            </View>
          </Card>
        )}

        <Spacer y="sm" />

        {/* Details and Links Card */}
        <Card variant="flat" style={styles.detailsCard}>
          <Text variant="caption" weight="bold" color="textMuted" style={{ marginBottom: 8 }}>
            DETAILS & INFORMATION
          </Text>

          {Boolean(item.description) && (
            <View style={styles.infoRow}>
              <Text variant="caption" color="textMuted">
                Description:
              </Text>
              <Text variant="body" style={{ marginTop: 2 }}>
                {item.description}
              </Text>
            </View>
          )}

          {Boolean(item.categoryName) && (
            <View style={[styles.infoRow, { marginTop: 8 }]}>
              <Text variant="caption" color="textMuted">
                Category:
              </Text>
              <Text variant="body" weight="semibold" style={{ marginTop: 2 }}>
                {item.categoryName}
              </Text>
            </View>
          )}

          {Boolean(item.productUrl) && (
            <TouchableOpacity style={styles.urlButton} onPress={handleOpenLink}>
              <ExternalLink size={16} color={theme.colors.primary} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '600',
                  color: theme.colors.primary,
                  marginLeft: 6,
                }}
                numberOfLines={1}
              >
                View Product Link
              </Text>
            </TouchableOpacity>
          )}
        </Card>
      </ScrollView>

      {/* Edit Modal */}
      <Modal
        visible={isEditModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setIsEditModalOpen(false)}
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
                Edit Goal
              </Text>
              <TouchableOpacity onPress={() => setIsEditModalOpen(false)}>
                <X size={22} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380 }}>
              <Input
                label="Product Name"
                value={editName}
                onChangeText={setEditName}
              />

              <Spacer y="xs" />

              <Input
                label="Target Price"
                keyboardType="numeric"
                value={editPrice}
                onChangeText={setEditPrice}
                leadingIcon={<Text style={{ color: theme.colors.textMuted }}>₹</Text>}
              />

              <Spacer y="xs" />

              <Input
                label="Target Date (YYYY-MM-DD)"
                value={editTargetDate}
                onChangeText={setEditTargetDate}
              />

              <Spacer y="xs" />

              <Input
                label="Description"
                value={editDescription}
                onChangeText={setEditDescription}
              />

              <Spacer y="xs" />

              <Input
                label="Product URL"
                value={editProductUrl}
                onChangeText={setEditProductUrl}
              />
            </ScrollView>

            <Spacer y="lg" />

            <View style={styles.modalButtons}>
              <Button
                title="Cancel"
                variant="outline"
                style={{ flex: 1 }}
                onPress={() => setIsEditModalOpen(false)}
              />
              <Button
                title="Save Changes"
                style={{ flex: 1 }}
                loading={isSubmittingEdit}
                onPress={handleSaveEdit}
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
  heroCard: {
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerBadges: {
    alignItems: 'flex-end',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  progressBarSection: {
    marginTop: 12,
  },
  progressLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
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
  dateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  dateBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  allocatorCard: {
    padding: 16,
    borderRadius: 16,
    marginBottom: 14,
  },
  allocatorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  customSavingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailsCard: {
    padding: 16,
    borderRadius: 16,
  },
  infoRow: {
    marginBottom: 4,
  },
  urlButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    paddingVertical: 4,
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
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
});
