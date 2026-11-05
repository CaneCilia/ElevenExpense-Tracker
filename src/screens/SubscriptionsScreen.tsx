import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  FlatList,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Card, Text, Spacer } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  RecurringExpense,
  RecurringStatus,
  DetectedRecurringPattern,
  SupportedCurrency,
} from '@/types';
import {
  useRecurringStore,
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  useSettingsStore,
} from '@/stores';
import { formatRegionalCurrency } from '@/utils';
import {
  SubscriptionCard,
  RecurringReminderBanner,
  UpcomingCalendarCard,
  RecurringDetectionModal,
} from '@/components/recurring';
import { AddRecurringModal } from './AddRecurringModal';
import {
  Plus,
  ArrowLeft,
  Sparkles,
  Calendar,
  Layers,
  CheckCircle,
  PauseCircle,
  XCircle,
} from 'lucide-react-native';

type TabType = 'active' | 'paused' | 'cancelled' | 'calendar' | 'all';

export const SubscriptionsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { theme, isDark } = useTheme();

  const {
    items,
    isLoading,
    fetchRecurring,
    deleteRecurring,
    setStatus,
    recordPayment,
    getSummary,
    getReminders,
    getProjectedCalendar,
    scanForRecurringPatterns,
    dismissDetectedPattern,
    detectedPatterns,
  } = useRecurringStore();

  const { transactions, fetchTransactions } = useTransactionStore();
  const { categories, fetchCategories } = useCategoryStore();
  const { accounts, paymentMethods, fetchAccounts, fetchPaymentMethods } = useAccountStore();
  const { preferences } = useSettingsStore();

  const [currentTab, setCurrentTab] = useState<TabType>('active');
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<RecurringExpense | null>(null);
  const [detectionModalVisible, setDetectionModalVisible] = useState(false);
  const [patternToAdd, setPatternToAdd] = useState<DetectedRecurringPattern | null>(null);

  useEffect(() => {
    fetchRecurring();
    fetchTransactions();
    fetchCategories();
    fetchAccounts();
    fetchPaymentMethods();
  }, []);

  const summary = getSummary();
  const reminders = getReminders();
  const timeline = getProjectedCalendar(60);

  // Filter items
  const filteredItems = items.filter((item) => {
    if (currentTab === 'active') return item.status === 'active';
    if (currentTab === 'paused') return item.status === 'paused';
    if (currentTab === 'cancelled') return item.status === 'cancelled';
    if (currentTab === 'all') return true;
    return false;
  });

  const handleScan = () => {
    scanForRecurringPatterns(transactions);
    setDetectionModalVisible(true);
  };

  const handleConfirmPattern = (pattern: DetectedRecurringPattern) => {
    setDetectionModalVisible(false);
    setPatternToAdd(pattern);
    setEditingItem(null);
    setModalVisible(true);
  };

  const handlePay = (item: RecurringExpense) => {
    Alert.alert(
      'Confirm Payment',
      `Record payment of ${formatRegionalCurrency(item.amountMinor, (item.currencyCode || preferences.baseCurrency) as SupportedCurrency)} for ${item.name}? This will create a confirmed expense and schedule the next cycle.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Record Payment',
          onPress: async () => {
            try {
              await recordPayment(item.id, {
                accountId: item.accountId || accounts[0]?.id,
                paymentMethodId: item.paymentMethodId || paymentMethods[0]?.id,
              });
              Alert.alert('Success', `Recorded payment for ${item.name}! Next due date advanced.`);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to record payment.');
            }
          },
        },
      ]
    );
  };

  const handleDelete = (item: RecurringExpense) => {
    Alert.alert('Delete Rule', `Are you sure you want to delete ${item.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteRecurring(item.id);
        },
      },
    ]);
  };

  const handleToggleStatus = async (item: RecurringExpense) => {
    const nextStatus: RecurringStatus = item.status === 'active' ? 'paused' : 'active';
    await setStatus(item.id, nextStatus);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <ArrowLeft size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>

        <Text variant="h2" weight="700">
          Subscriptions & Recurring
        </Text>

        <TouchableOpacity
          onPress={() => {
            setEditingItem(null);
            setPatternToAdd(null);
            setModalVisible(true);
          }}
          style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}
        >
          <Plus size={18} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={isLoading} onRefresh={fetchRecurring} tintColor={theme.colors.primary} />
        }
      >
        {/* Analytics Summary Cards */}
        <View style={styles.summaryGrid}>
          <Card variant="elevated" padding="md" style={styles.metricCard}>
            <Text variant="caption" color="muted" weight="600">
              MONTHLY COMMITMENT
            </Text>
            <Spacer y="xs" />
            <Text variant="amountLarge" weight="700" color="primary">
              {formatRegionalCurrency(summary.totalMonthlyCommitmentMinor, preferences.baseCurrency)}
            </Text>
            <Text variant="caption" color="muted">
              {summary.activeCount} active commitment{summary.activeCount !== 1 ? 's' : ''}
            </Text>
          </Card>

          <Card variant="elevated" padding="md" style={styles.metricCard}>
            <Text variant="caption" color="muted" weight="600">
              ANNUAL COMMITMENT
            </Text>
            <Spacer y="xs" />
            <Text variant="amountLarge" weight="700">
              {formatRegionalCurrency(summary.totalAnnualCommitmentMinor, preferences.baseCurrency)}
            </Text>
            <Text variant="caption" color="muted">
              Projected yearly spend
            </Text>
          </Card>
        </View>

        <Spacer y="sm" />

        {/* Scan History Trigger Banner */}
        <TouchableOpacity
          style={[
            styles.scanBanner,
            { backgroundColor: isDark ? '#2D1F3D' : '#F5F3FF', borderColor: isDark ? '#5B21B6' : '#DDD6FE' },
          ]}
          onPress={handleScan}
          activeOpacity={0.8}
        >
          <View style={styles.scanLeft}>
            <Sparkles size={20} color={isDark ? '#C084FC' : '#7C3AED'} />
            <Spacer x="sm" />
            <View>
              <Text variant="captionMedium" weight="700" style={{ color: isDark ? '#E9D5FF' : '#6D28D9' }}>
                Auto-Detect Recurring Payments
              </Text>
              <Text variant="caption" color="muted">
                Scan your past transactions for repeating services
              </Text>
            </View>
          </View>
          <Text variant="captionMedium" weight="600" style={{ color: isDark ? '#C084FC' : '#7C3AED' }}>
            Scan Now
          </Text>
        </TouchableOpacity>

        {/* Urgent Reminders Banner */}
        <RecurringReminderBanner
          reminders={reminders}
          currencyCode={preferences.baseCurrency}
          onPressViewAll={() => setCurrentTab('active')}
          onPressPayItem={(r) => {
            const matched = items.find((i) => i.id === r.recurringId);
            if (matched) handlePay(matched);
          }}
        />

        <Spacer y="md" />

        {/* Filter Tabs */}
        <View style={styles.tabsRow}>
          {(['active', 'paused', 'calendar', 'cancelled', 'all'] as TabType[]).map((tab) => {
            const isSelected = currentTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.tabChip,
                  {
                    backgroundColor: isSelected ? theme.colors.primary : theme.colors.surfaceSubtle,
                  },
                ]}
                onPress={() => setCurrentTab(tab)}
              >
                <Text
                  variant="caption"
                  weight={isSelected ? '700' : '500'}
                  style={{
                    color: isSelected ? '#FFFFFF' : theme.colors.textSecondary,
                    textTransform: 'capitalize',
                  }}
                >
                  {tab === 'calendar' ? 'Calendar' : tab}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Spacer y="md" />

        {/* Tab Content */}
        {currentTab === 'calendar' ? (
          <UpcomingCalendarCard timeline={timeline} currencyCode={preferences.baseCurrency} />
        ) : filteredItems.length === 0 ? (
          <Card variant="outlined" padding="lg" style={styles.emptyCard}>
            <Layers size={36} color={theme.colors.textMuted} />
            <Spacer y="sm" />
            <Text variant="bodyLarge" weight="600" align="center">
              No {currentTab !== 'all' ? currentTab : ''} subscriptions found
            </Text>
            <Spacer y="xs" />
            <Text variant="caption" color="muted" align="center">
              Tap "+" to add a subscription or recurring bill (like Netflix, rent, WiFi).
            </Text>
          </Card>
        ) : (
          filteredItems.map((item) => {
            const cat = categories.find((c) => c.id === item.categoryId);
            const acc = accounts.find((a) => a.id === item.accountId);
            return (
              <SubscriptionCard
                key={item.id}
                item={item}
                categoryName={cat?.name}
                accountName={acc?.name}
                currencyCode={preferences.baseCurrency}
                onPressPay={() => handlePay(item)}
                onPressEdit={() => {
                  setEditingItem(item);
                  setPatternToAdd(null);
                  setModalVisible(true);
                }}
                onPressToggleStatus={() => handleToggleStatus(item)}
                onPressDelete={() => handleDelete(item)}
              />
            );
          })
        )}

        <Spacer y="xl" />
      </ScrollView>

      {/* Add / Edit Modal */}
      <AddRecurringModal
        visible={modalVisible}
        editItem={editingItem}
        initialPattern={patternToAdd}
        onClose={() => {
          setModalVisible(false);
          setEditingItem(null);
          setPatternToAdd(null);
        }}
      />

      {/* Pattern Detection Review Modal */}
      <RecurringDetectionModal
        visible={detectionModalVisible}
        patterns={detectedPatterns}
        currencyCode={preferences.baseCurrency}
        onConfirmPattern={handleConfirmPattern}
        onDismissPattern={dismissDetectedPattern}
        onClose={() => setDetectionModalVisible(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
  },
  backBtn: {
    padding: 6,
  },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollContent: {
    padding: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  metricCard: {
    flex: 1,
  },
  scanBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 4,
  },
  scanLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 36,
    marginTop: 12,
  },
});
