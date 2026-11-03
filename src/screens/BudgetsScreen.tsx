import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Screen, Text, Card, Button, Spacer, Divider, Badge } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { useTheme } from '@/theme';
import { useBudgetStore, useTransactionStore, useCategoryStore } from '@/stores';
import {
  formatCurrency,
  parseCurrencyInput,
  calculateBudgetStatus,
  getPeriodBounds,
} from '@/utils';
import {
  Target,
  Plus,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  X,
} from 'lucide-react-native';

export const BudgetsScreen: React.FC = () => {
  const { theme } = useTheme();
  const { budgets, fetchBudgets, setOverallMonthlyBudget, setCategoryBudget, deleteBudget } =
    useBudgetStore();
  const { transactions, fetchTransactions } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalTarget, setModalTarget] = useState<'overall' | 'category'>('overall');
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [limitInput, setLimitInput] = useState<string>('');

  const bounds = useMemo(() => getPeriodBounds('this_month'), []);

  useEffect(() => {
    fetchBudgets();
    fetchCategories();
    fetchTransactions({ startDate: bounds.start, endDate: bounds.end });
  }, []);

  // Overall monthly budget
  const overallBudget = useMemo(() => {
    return budgets.find((b) => !b.categoryId || b.id === 'budget_monthly_overall');
  }, [budgets]);

  // Total expense spent this month
  const totalExpenseSpentMinor = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amountMinor, 0);
  }, [transactions]);

  // Overall budget status
  const overallStatus = useMemo(() => {
    const limit = overallBudget?.limitMinor || 0;
    return calculateBudgetStatus(totalExpenseSpentMinor, limit);
  }, [overallBudget, totalExpenseSpentMinor]);

  // Category-specific budgets
  const categoryBudgets = useMemo(() => {
    return budgets.filter((b) => b.categoryId && b.id !== 'budget_monthly_overall');
  }, [budgets]);

  const handleOpenSetOverall = () => {
    setModalTarget('overall');
    setLimitInput(overallBudget ? (overallBudget.limitMinor / 100).toString() : '20000');
    setModalVisible(true);
  };

  const handleOpenSetCategory = (catId?: string) => {
    setModalTarget('category');
    const existing = budgets.find((b) => b.categoryId === catId);
    setSelectedCatId(catId || (categories[0]?.id ?? ''));
    setLimitInput(existing ? (existing.limitMinor / 100).toString() : '5000');
    setModalVisible(true);
  };

  const handleSaveBudget = async () => {
    const limitMinor = parseCurrencyInput(limitInput);
    if (limitMinor <= 0) {
      Alert.alert('Invalid Limit', 'Please enter a budget limit greater than zero.');
      return;
    }

    try {
      if (modalTarget === 'overall') {
        await setOverallMonthlyBudget(limitMinor, bounds.start, bounds.end);
      } else {
        if (!selectedCatId) {
          Alert.alert('Select Category', 'Please select a category for this budget.');
          return;
        }
        await setCategoryBudget(selectedCatId, limitMinor, bounds.start, bounds.end);
      }
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not save budget.');
    }
  };

  const handleDeleteBudget = (id: string) => {
    Alert.alert('Delete Budget', 'Are you sure you want to remove this budget?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteBudget(id);
        },
      },
    ]);
  };

  return (
    <Screen padding="none" scrollable>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="captionMedium" color="muted">
            SPENDING CONTROL
          </Text>
          <Text variant="h2" weight="700">
            Monthly Budgets
          </Text>
        </View>

        <Spacer y="md" />

        {/* Overall Monthly Budget Card */}
        <Card variant="elevated" padding="lg">
          <View style={styles.cardTopRow}>
            <View>
              <Text variant="captionMedium" color="muted">
                OVERALL MONTHLY BUDGET
              </Text>
              <Text variant="display" weight="700">
                {overallBudget ? formatCurrency(overallBudget.limitMinor) : 'Not Set'}
              </Text>
            </View>
            <TouchableOpacity onPress={handleOpenSetOverall} style={styles.editBtn}>
              <Edit2 size={18} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <Spacer y="md" />

          {overallBudget ? (
            <>
              {/* Progress Bar */}
              <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <View
                  style={[
                    styles.progressBar,
                    {
                      width: `${Math.min(overallStatus.percentageUsed, 100)}%`,
                      backgroundColor:
                        overallStatus.status === 'exceeded'
                          ? theme.colors.expense
                          : overallStatus.status === 'warning'
                          ? theme.colors.warning
                          : theme.colors.income,
                    },
                  ]}
                />
              </View>

              <Spacer y="sm" />

              {/* Status and Numbers */}
              <View style={styles.metricsRow}>
                <View>
                  <Text variant="caption" color="muted">
                    Spent so far
                  </Text>
                  <Text variant="bodyMedium" weight="600" color="expense">
                    {formatCurrency(totalExpenseSpentMinor)}
                  </Text>
                </View>

                <View style={styles.statusBadgeWrap}>
                  {overallStatus.status === 'safe' && (
                    <Badge label="Healthy" variant="income" />
                  )}
                  {overallStatus.status === 'warning' && (
                    <Badge label="Near Limit" variant="warning" />
                  )}
                  {overallStatus.status === 'exceeded' && (
                    <Badge label="Exceeded!" variant="expense" />
                  )}
                </View>

                <View style={styles.alignRight}>
                  <Text variant="caption" color="muted">
                    {overallStatus.status === 'exceeded' ? 'Over budget by' : 'Remaining'}
                  </Text>
                  <Text
                    variant="bodyMedium"
                    weight="600"
                    color={overallStatus.status === 'exceeded' ? 'expense' : 'income'}
                  >
                    {overallStatus.status === 'exceeded'
                      ? formatCurrency(totalExpenseSpentMinor - overallBudget.limitMinor)
                      : formatCurrency(overallStatus.remainingMinor)}
                  </Text>
                </View>
              </View>
            </>
          ) : (
            <View style={styles.emptyPrompt}>
              <Text variant="body" color="secondary" align="center">
                Set a monthly spending limit to monitor thresholds and prevent overspending.
              </Text>
              <Spacer y="md" />
              <Button title="Set Monthly Budget" onPress={handleOpenSetOverall} />
            </View>
          )}
        </Card>

        <Spacer y="xl" />

        {/* Category-specific budgets header */}
        <View style={styles.sectionHeader}>
          <Text variant="h3" weight="600">
            Category Budgets
          </Text>
          <TouchableOpacity
            style={[styles.addCatBtn, { backgroundColor: theme.colors.primarySubtle }]}
            onPress={() => handleOpenSetCategory()}
          >
            <Plus size={16} color={theme.colors.primary} />
            <Text variant="captionMedium" color="brand" weight="600">
              Add Budget
            </Text>
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {categoryBudgets.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Target size={40} color={theme.colors.textMuted} />
            <Spacer y="sm" />
            <Text variant="body" color="secondary" align="center">
              No category-specific budgets configured yet.
            </Text>
            <Spacer y="xs" />
            <Text variant="caption" color="muted" align="center">
              Target individual categories like Groceries or Dining to track spending closely.
            </Text>
          </Card>
        ) : (
          <View style={styles.catBudgetsList}>
            {categoryBudgets.map((b) => {
              const category = categories.find((c) => c.id === b.categoryId);
              const spent = transactions
                .filter((t) => t.categoryId === b.categoryId && t.type === 'expense')
                .reduce((sum, t) => sum + t.amountMinor, 0);

              const status = calculateBudgetStatus(spent, b.limitMinor);
              const catColor = category?.colorKey || theme.colors.primary;

              return (
                <Card key={b.id} variant="flat" padding="md" style={styles.catBudgetCard}>
                  <View style={styles.catCardTop}>
                    <View style={styles.catLeft}>
                      <View style={[styles.catIconWrap, { backgroundColor: catColor + '25' }]}>
                        <CategoryIcon
                          iconKey={category?.iconKey || 'MoreHorizontal'}
                          size={20}
                          color={catColor}
                        />
                      </View>
                      <View>
                        <Text variant="bodyMedium" weight="600">
                          {category?.name || 'Category'}
                        </Text>
                        <Text variant="caption" color="muted">
                          Limit: {formatCurrency(b.limitMinor)}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.catRight}>
                      <TouchableOpacity
                        onPress={() => handleDeleteBudget(b.id)}
                        style={styles.deleteIconBtn}
                      >
                        <Trash2 size={16} color={theme.colors.expense} />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <Spacer y="sm" />

                  {/* Progress bar */}
                  <View style={[styles.progressTrack, { backgroundColor: theme.colors.surfaceSubtle }]}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${Math.min(status.percentageUsed, 100)}%`,
                          backgroundColor:
                            status.status === 'exceeded'
                              ? theme.colors.expense
                              : status.status === 'warning'
                              ? theme.colors.warning
                              : theme.colors.income,
                        },
                      ]}
                    />
                  </View>

                  <Spacer y="xs" />

                  <View style={styles.metricsRow}>
                    <Text variant="caption" color="secondary">
                      Spent: {formatCurrency(spent)} ({Math.round(status.percentageUsed)}%)
                    </Text>
                    <Text
                      variant="caption"
                      weight="600"
                      color={status.status === 'exceeded' ? 'expense' : 'secondary'}
                    >
                      {status.status === 'exceeded'
                        ? 'Limit Exceeded'
                        : `${formatCurrency(status.remainingMinor)} left`}
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        )}

        <Spacer y="3xl" />
      </ScrollView>

      {/* Set Budget Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="600">
                {modalTarget === 'overall' ? 'Set Monthly Budget' : 'Set Category Budget'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            {modalTarget === 'category' && (
              <>
                <Text variant="captionMedium" color="muted">
                  SELECT CATEGORY
                </Text>
                <Spacer y="xs" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modalCatList}>
                  {categories.map((c) => {
                    const isSelected = c.id === selectedCatId;
                    return (
                      <TouchableOpacity
                        key={c.id}
                        onPress={() => setSelectedCatId(c.id)}
                        style={[
                          styles.modalCatPill,
                          {
                            backgroundColor: isSelected ? c.colorKey : theme.colors.surfaceSubtle,
                          },
                        ]}
                      >
                        <Text
                          variant="captionMedium"
                          color={isSelected ? 'inverse' : 'primary'}
                        >
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <Spacer y="md" />
              </>
            )}

            <Text variant="captionMedium" color="muted">
              BUDGET LIMIT (₹)
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.modalInput,
                {
                  color: theme.colors.textPrimary,
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.border,
                },
              ]}
              keyboardType="numeric"
              placeholder="e.g. 25000"
              placeholderTextColor={theme.colors.textMuted}
              value={limitInput}
              onChangeText={setLimitInput}
              autoFocus
            />

            <Spacer y="lg" />

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Limit"
                variant="primary"
                onPress={handleSaveBudget}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </Screen>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  header: {
    paddingVertical: 4,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editBtn: {
    padding: 6,
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 5,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusBadgeWrap: {
    alignItems: 'center',
  },
  alignRight: {
    alignItems: 'flex-end',
  },
  emptyPrompt: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  catBudgetsList: {
    gap: 12,
  },
  catBudgetCard: {
    marginBottom: 8,
  },
  catCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteIconBtn: {
    padding: 6,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    borderRadius: 20,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalCatList: {
    gap: 8,
    paddingVertical: 4,
  },
  modalCatPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
  },
  modalInput: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 18,
    fontWeight: '600',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
