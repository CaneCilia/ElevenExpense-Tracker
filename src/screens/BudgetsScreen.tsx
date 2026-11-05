import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen, Text, Card, Button, Spacer, Divider, Badge } from '@/components/ui';
import { CategoryIcon } from '@/components/common';
import { BudgetProgressBar, BudgetAlertBanner } from '@/components/budget';
import { useTheme } from '@/theme';
import {
  useBudgetStore,
  useTransactionStore,
  useCategoryStore,
  useSettingsStore,
} from '@/stores';
import {
  formatRegionalCurrency,
  parseCurrencyInput,
  getBudgetPeriodBounds,
  evaluateBudget,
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
  Calendar,
  Layers,
  TrendingDown,
  Bell,
  ArrowLeft,
} from 'lucide-react-native';
import { BudgetPeriod, Budget, BudgetEvaluation } from '@/types';

export const BudgetsScreen: React.FC = () => {
  const { theme, isDark } = useTheme();
  const navigation = useNavigation();

  const {
    budgets,
    fetchBudgets,
    setBudgetForPeriod,
    deleteBudget,
    isLoading: isBudgetLoading,
  } = useBudgetStore();
  const { transactions, fetchTransactions, isLoading: isTxLoading } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { preferences, loadSettings } = useSettingsStore();

  const [activePeriod, setActivePeriod] = useState<BudgetPeriod>('monthly');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTarget, setModalTarget] = useState<'overall' | 'category'>('overall');
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const [limitInput, setLimitInput] = useState<string>('');
  const [modalPeriod, setModalPeriod] = useState<BudgetPeriod>('monthly');
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);

  // Configurable alert threshold states (50, 75, 90, 100)
  const [selectedThresholds, setSelectedThresholds] = useState<number[]>([50, 75, 90, 100]);

  // Current bounds for active period
  const bounds = useMemo(() => getBudgetPeriodBounds(activePeriod), [activePeriod]);

  useEffect(() => {
    loadAll();
  }, [activePeriod]);

  const loadAll = async () => {
    await Promise.all([
      fetchBudgets(),
      fetchCategories(),
      fetchTransactions({ startDate: bounds.start, endDate: bounds.end }),
      loadSettings(),
    ]);
  };

  // Filter budgets for active period
  const periodBudgets = useMemo(() => {
    return budgets.filter((b) => b.period === activePeriod);
  }, [budgets, activePeriod]);

  // Overall budget for active period
  const overallBudget = useMemo(() => {
    return periodBudgets.find((b) => !b.categoryId);
  }, [periodBudgets]);

  // Category budgets for active period
  const categoryBudgets = useMemo(() => {
    return periodBudgets.filter((b) => Boolean(b.categoryId));
  }, [periodBudgets]);

  // Evaluated overall budget
  const overallEvaluation: BudgetEvaluation | null = useMemo(() => {
    if (!overallBudget) return null;
    return evaluateBudget(overallBudget, transactions);
  }, [overallBudget, transactions]);

  // Evaluated category budgets
  const evaluatedCategoryBudgets: BudgetEvaluation[] = useMemo(() => {
    return categoryBudgets.map((b) => evaluateBudget(b, transactions));
  }, [categoryBudgets, transactions]);

  // Planned vs Actual Variance summary
  const plannedVsActual = useMemo(() => {
    const totalPlannedMinor = periodBudgets.reduce((sum, b) => sum + b.limitMinor, 0);
    const totalSpentMinor = evaluatedCategoryBudgets.reduce((sum, e) => sum + e.spentMinor, 0) ||
      (overallEvaluation ? overallEvaluation.spentMinor : 0);
    const varianceMinor = totalPlannedMinor - totalSpentMinor;
    return {
      totalPlannedMinor,
      totalSpentMinor,
      varianceMinor,
      isUnderBudget: varianceMinor >= 0,
    };
  }, [periodBudgets, evaluatedCategoryBudgets, overallEvaluation]);

  // Active alerts across period budgets
  const activeAlerts = useMemo(() => {
    const alerts: BudgetEvaluation[] = [];
    if (overallEvaluation && overallEvaluation.tier !== 'safe') {
      alerts.push(overallEvaluation);
    }
    for (const ev of evaluatedCategoryBudgets) {
      if (ev.tier !== 'safe') {
        alerts.push(ev);
      }
    }
    return alerts;
  }, [overallEvaluation, evaluatedCategoryBudgets]);

  const handleOpenCreate = (target: 'overall' | 'category', catId?: string) => {
    setEditingBudgetId(null);
    setModalTarget(target);
    setModalPeriod(activePeriod);
    setSelectedThresholds([50, 75, 90, 100]);

    if (target === 'category') {
      const defaultCat = catId || (categories.find((c) => c.transactionType === 'expense')?.id ?? categories[0]?.id ?? '');
      setSelectedCatId(defaultCat);
      setLimitInput('5000');
    } else {
      setLimitInput(overallBudget ? (overallBudget.limitMinor / 100).toString() : '20000');
    }
    setModalVisible(true);
  };

  const handleOpenEdit = (budget: Budget) => {
    setEditingBudgetId(budget.id);
    setModalTarget(budget.categoryId ? 'category' : 'overall');
    setModalPeriod(budget.period);
    setSelectedCatId(budget.categoryId || '');
    setLimitInput((budget.limitMinor / 100).toString());
    setSelectedThresholds(budget.alertThresholds || [50, 75, 90, 100]);
    setModalVisible(true);
  };

  const handleSaveBudget = async () => {
    const limitMinor = parseCurrencyInput(limitInput);
    if (limitMinor <= 0) {
      Alert.alert('Invalid Limit', 'Please enter a budget limit greater than zero.');
      return;
    }

    try {
      const targetCatId = modalTarget === 'category' ? selectedCatId : undefined;
      const cat = categories.find((c) => c.id === targetCatId);
      const name = modalTarget === 'category'
        ? `${cat?.name || 'Category'} Budget`
        : `Overall ${modalPeriod.charAt(0).toUpperCase() + modalPeriod.slice(1)} Budget`;

      await setBudgetForPeriod(
        modalPeriod,
        limitMinor,
        targetCatId,
        name,
        undefined,
        undefined,
        selectedThresholds
      );

      setModalVisible(false);
      await loadAll();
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
          await loadAll();
        },
      },
    ]);
  };

  const toggleThreshold = (thresh: number) => {
    if (selectedThresholds.includes(thresh)) {
      if (selectedThresholds.length === 1) return; // Keep at least one
      setSelectedThresholds(selectedThresholds.filter((t) => t !== thresh));
    } else {
      setSelectedThresholds([...selectedThresholds, thresh].sort((a, b) => a - b));
    }
  };

  const baseCurrency = preferences.baseCurrency;

  return (
    <Screen padding="none" scrollable>
      {/* Top Header & Period Switcher */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleWrap}>
            {navigation.canGoBack() && (
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={[styles.backBtn, { backgroundColor: theme.colors.surfaceSubtle }]}
                activeOpacity={0.7}
              >
                <ArrowLeft size={18} color={theme.colors.textPrimary} />
              </TouchableOpacity>
            )}
            <View>
              <Text variant="captionMedium" color="muted">
                FINANCIAL TARGETS
              </Text>
              <Text variant="h2" weight="700">
                Budgets & Caps
              </Text>
            </View>
          </View>
          <Button
            title="Set Budget"
            size="sm"
            variant="primary"
            leadingIcon={<Plus size={16} color={theme.colors.textInverse} />}
            onPress={() => handleOpenCreate('overall')}
          />
        </View>

        <Spacer y="sm" />

        {/* Period Segment Tabs */}
        <View style={[styles.periodSwitch, { backgroundColor: theme.colors.surfaceSubtle }]}>
          {(['monthly', 'weekly', 'daily', 'custom'] as BudgetPeriod[]).map((p) => {
            const isSelected = activePeriod === p;
            return (
              <TouchableOpacity
                key={p}
                onPress={() => setActivePeriod(p)}
                style={[
                  styles.periodTab,
                  isSelected && { backgroundColor: theme.colors.primary },
                ]}
              >
                <Text
                  variant="captionMedium"
                  weight={isSelected ? '700' : '500'}
                  color={isSelected ? 'inverse' : 'secondary'}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isBudgetLoading || isTxLoading} onRefresh={loadAll} />
        }
      >
        {/* Active Alert Banners (50%, 75%, 90%, Exceeded) */}
        {activeAlerts.map((ev) => (
          <BudgetAlertBanner key={ev.budget.id} evaluation={ev} />
        ))}

        {activeAlerts.length > 0 && <Spacer y="sm" />}

        {/* Overall Budget Card */}
        <Card variant="elevated" padding="lg" style={styles.overallCard}>
          <View style={styles.cardTopRow}>
            <View>
              <Text variant="captionMedium" color="muted">
                OVERALL {activePeriod.toUpperCase()} BUDGET
              </Text>
              <Text variant="display" weight="700">
                {overallBudget
                  ? formatRegionalCurrency(overallBudget.limitMinor, baseCurrency, {
                      numberFormat: preferences.numberFormat,
                    })
                  : 'Not Set'}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() =>
                overallBudget ? handleOpenEdit(overallBudget) : handleOpenCreate('overall')
              }
              style={[styles.editCircleBtn, { backgroundColor: theme.colors.surfaceSubtle }]}
            >
              <Edit2 size={16} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>

          <Spacer y="sm" />

          {overallEvaluation ? (
            <BudgetProgressBar
              spentMinor={overallEvaluation.spentMinor}
              limitMinor={overallEvaluation.budget.limitMinor}
              percentageUsed={overallEvaluation.percentageUsed}
              tier={overallEvaluation.tier}
              currencyCode={baseCurrency}
            />
          ) : (
            <Text variant="callout" color="muted">
              Tap the edit button above to set an overall {activePeriod} spending limit.
            </Text>
          )}
        </Card>

        <Spacer y="lg" />

        {/* Planned vs Actual Variance Analytics Card */}
        {periodBudgets.length > 0 && (
          <>
            <Card variant="outlined" padding="md" style={styles.varianceCard}>
              <View style={styles.varianceHeader}>
                <View style={styles.titleWithIcon}>
                  <TrendingDown size={18} color={theme.colors.primary} />
                  <Text variant="subtitle" weight="700">
                    Planned vs Actual Spending
                  </Text>
                </View>
                <Badge
                  label={plannedVsActual.isUnderBudget ? 'Under Budget' : 'Over Budget'}
                  variant={plannedVsActual.isUnderBudget ? 'income' : 'expense'}
                  size="sm"
                />
              </View>

              <Spacer y="sm" />

              <View style={styles.varianceRow}>
                <View style={styles.varianceItem}>
                  <Text variant="captionSmall" color="muted">
                    Total Planned
                  </Text>
                  <Spacer y="xs" />
                  <Text variant="bodyMedium" weight="700">
                    {formatRegionalCurrency(plannedVsActual.totalPlannedMinor, baseCurrency, {
                      numberFormat: preferences.numberFormat,
                    })}
                  </Text>
                </View>

                <View style={styles.varianceItem}>
                  <Text variant="captionSmall" color="muted">
                    Total Actual
                  </Text>
                  <Spacer y="xs" />
                  <Text variant="bodyMedium" weight="700" color="expense">
                    {formatRegionalCurrency(plannedVsActual.totalSpentMinor, baseCurrency, {
                      numberFormat: preferences.numberFormat,
                    })}
                  </Text>
                </View>

                <View style={styles.varianceItem}>
                  <Text variant="captionSmall" color="muted">
                    Net Headroom
                  </Text>
                  <Spacer y="xs" />
                  <Text
                    variant="bodyMedium"
                    weight="700"
                    color={plannedVsActual.isUnderBudget ? 'income' : 'expense'}
                  >
                    {plannedVsActual.isUnderBudget ? '+' : ''}
                    {formatRegionalCurrency(plannedVsActual.varianceMinor, baseCurrency, {
                      numberFormat: preferences.numberFormat,
                    })}
                  </Text>
                </View>
              </View>
            </Card>

            <Spacer y="lg" />
          </>
        )}

        {/* Category-Specific Budgets Section */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.titleWithIcon}>
            <Layers size={18} color={theme.colors.textSecondary} />
            <Text variant="h3" weight="700">
              Category Budgets
            </Text>
          </View>
          <Button
            title="Add Category"
            size="sm"
            variant="outline"
            onPress={() => handleOpenCreate('category')}
          />
        </View>

        <Spacer y="xs" />

        {evaluatedCategoryBudgets.length === 0 ? (
          <Card variant="flat" padding="lg" style={styles.emptyCard}>
            <Target size={36} color={theme.colors.textMuted} />
            <Spacer y="sm" />
            <Text variant="h3" color="secondary" align="center">
              No category budgets for this period
            </Text>
            <Spacer y="xs" />
            <Text variant="callout" color="muted" align="center">
              Create category limits (e.g. Groceries, Dining, Shopping) to prevent overspending.
            </Text>
            <Spacer y="md" />
            <Button
              title="Create First Category Budget"
              size="sm"
              onPress={() => handleOpenCreate('category')}
            />
          </Card>
        ) : (
          evaluatedCategoryBudgets.map((evalItem) => {
            const cat = categories.find((c) => c.id === evalItem.budget.categoryId);

            return (
              <Card
                key={evalItem.budget.id}
                variant="flat"
                padding="md"
                style={[
                  styles.categoryBudgetCard,
                  evalItem.isExceeded && { borderColor: theme.colors.expense, borderWidth: 1 },
                ]}
              >
                <View style={styles.catCardTop}>
                  <View style={styles.catLeft}>
                    <View
                      style={[
                        styles.catIconWrap,
                        { backgroundColor: (cat?.colorKey || '#64748B') + '25' },
                      ]}
                    >
                      <CategoryIcon
                        iconKey={cat?.iconKey || 'Target'}
                        size={18}
                        color={cat?.colorKey || '#64748B'}
                      />
                    </View>
                    <View style={styles.catTitleWrap}>
                      <Text variant="bodyMedium" weight="700">
                        {cat?.name || 'Category'}
                      </Text>
                      <Text variant="captionSmall" color="muted">
                        Limit:{' '}
                        {formatRegionalCurrency(evalItem.budget.limitMinor, baseCurrency, {
                          numberFormat: preferences.numberFormat,
                        })}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.catRightActions}>
                    <TouchableOpacity
                      onPress={() => handleOpenEdit(evalItem.budget)}
                      style={styles.actionIconBtn}
                    >
                      <Edit2 size={16} color={theme.colors.primary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleDeleteBudget(evalItem.budget.id)}
                      style={styles.actionIconBtn}
                    >
                      <Trash2 size={16} color={theme.colors.expense} />
                    </TouchableOpacity>
                  </View>
                </View>

                <Spacer y="sm" />

                <BudgetProgressBar
                  spentMinor={evalItem.spentMinor}
                  limitMinor={evalItem.budget.limitMinor}
                  percentageUsed={evalItem.percentageUsed}
                  tier={evalItem.tier}
                  currencyCode={baseCurrency}
                />
              </Card>
            );
          })
        )}

        <Spacer y="3xl" />
      </ScrollView>

      {/* Set / Edit Budget Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <Text variant="h3" weight="700">
                {editingBudgetId ? 'Edit Budget' : 'Create Budget'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.closeBtn}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            {/* Target Switch: Overall vs Category */}
            <View style={[styles.targetSwitch, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <TouchableOpacity
                onPress={() => setModalTarget('overall')}
                style={[
                  styles.targetTab,
                  modalTarget === 'overall' && { backgroundColor: theme.colors.primary },
                ]}
              >
                <Text
                  variant="captionMedium"
                  weight="600"
                  color={modalTarget === 'overall' ? 'inverse' : 'secondary'}
                >
                  Overall
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setModalTarget('category')}
                style={[
                  styles.targetTab,
                  modalTarget === 'category' && { backgroundColor: theme.colors.primary },
                ]}
              >
                <Text
                  variant="captionMedium"
                  weight="600"
                  color={modalTarget === 'category' ? 'inverse' : 'secondary'}
                >
                  By Category
                </Text>
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            {/* Category Selector if Category selected */}
            {modalTarget === 'category' && (
              <>
                <Text variant="captionMedium" color="muted">
                  SELECT CATEGORY
                </Text>
                <Spacer y="xs" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.modalCatScroll}>
                  {categories
                    .filter((c) => c.transactionType === 'expense' || c.transactionType === 'both')
                    .map((cat) => {
                      const isSelected = cat.id === selectedCatId;
                      return (
                        <TouchableOpacity
                          key={cat.id}
                          onPress={() => setSelectedCatId(cat.id)}
                          style={[
                            styles.catModalPill,
                            isSelected && {
                              backgroundColor: cat.colorKey + '20',
                              borderColor: cat.colorKey,
                            },
                            { borderColor: theme.colors.border },
                          ]}
                        >
                          <CategoryIcon
                            iconKey={cat.iconKey}
                            size={14}
                            color={isSelected ? cat.colorKey : theme.colors.textSecondary}
                          />
                          <Text
                            variant="captionSmall"
                            weight={isSelected ? '700' : '400'}
                            color={isSelected ? 'primary' : 'secondary'}
                            style={{ marginLeft: 6 }}
                          >
                            {cat.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                </ScrollView>
                <Spacer y="md" />
              </>
            )}

            {/* Period Selector */}
            <Text variant="captionMedium" color="muted">
              BUDGET PERIOD
            </Text>
            <Spacer y="xs" />
            <View style={styles.periodPillsRow}>
              {(['monthly', 'weekly', 'daily', 'custom'] as BudgetPeriod[]).map((p) => (
                <TouchableOpacity
                  key={p}
                  onPress={() => setModalPeriod(p)}
                  style={[
                    styles.periodModalPill,
                    modalPeriod === p && {
                      backgroundColor: theme.colors.primary,
                      borderColor: theme.colors.primary,
                    },
                    { borderColor: theme.colors.border },
                  ]}
                >
                  <Text
                    variant="captionSmall"
                    weight={modalPeriod === p ? '700' : '400'}
                    color={modalPeriod === p ? 'inverse' : 'secondary'}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Spacer y="md" />

            {/* Limit Input */}
            <Text variant="captionMedium" color="muted">
              LIMIT AMOUNT ({baseCurrency})
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.border,
                  color: theme.colors.textPrimary,
                },
              ]}
              value={limitInput}
              onChangeText={setLimitInput}
              keyboardType="decimal-pad"
              placeholder="e.g. 5000"
              placeholderTextColor={theme.colors.textMuted}
            />

            <Spacer y="md" />

            {/* Configurable Alert Thresholds */}
            <Text variant="captionMedium" color="muted">
              ALERT NOTIFICATION THRESHOLDS
            </Text>
            <Spacer y="xs" />
            <View style={styles.thresholdsRow}>
              {[50, 75, 90, 100].map((t) => {
                const isActive = selectedThresholds.includes(t);
                return (
                  <TouchableOpacity
                    key={t}
                    onPress={() => toggleThreshold(t)}
                    style={[
                      styles.thresholdChip,
                      isActive && {
                        backgroundColor: theme.colors.primary + '20',
                        borderColor: theme.colors.primary,
                      },
                      { borderColor: theme.colors.border },
                    ]}
                  >
                    <Bell size={12} color={isActive ? theme.colors.primary : theme.colors.textMuted} />
                    <Text
                      variant="captionSmall"
                      weight={isActive ? '700' : '400'}
                      color={isActive ? 'primary' : 'muted'}
                      style={{ marginLeft: 4 }}
                    >
                      {t}%
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Spacer y="lg" />

            {/* Modal Actions */}
            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Save Budget"
                variant="primary"
                size="md"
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
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodSwitch: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
  },
  periodTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 10,
  },
  scrollContent: {
    padding: 16,
  },
  overallCard: {
    borderRadius: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  editCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  varianceCard: {
    borderRadius: 14,
  },
  varianceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  varianceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  varianceItem: {
    flex: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    borderRadius: 14,
    marginTop: 8,
  },
  categoryBudgetCard: {
    borderRadius: 14,
    marginTop: 10,
  },
  catCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  catIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catTitleWrap: {
    marginLeft: 10,
    flex: 1,
  },
  catRightActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionIconBtn: {
    padding: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  closeBtn: {
    padding: 4,
  },
  targetSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  targetTab: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 8,
  },
  modalCatScroll: {
    flexDirection: 'row',
  },
  catModalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 6,
  },
  periodPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  periodModalPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '600',
  },
  thresholdsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  thresholdChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
