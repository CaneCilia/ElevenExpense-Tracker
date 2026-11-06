import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Image,
  TouchableOpacity,
  Pressable,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { useTheme } from '@/theme';
import { Text, Button, Card, Badge, Spacer } from '@/components/ui';
import { useSettingsStore } from '@/stores/settingsStore';
import {
  ShieldCheck,
  Database,
  Coins,
  CalendarClock,
  ArrowRight,
  CheckCircle2,
  Zap,
  Lock,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  Sparkles,
  Layers,
} from 'lucide-react-native';

type Props = NativeStackScreenProps<RootStackParamList, 'GetStarted'>;

interface MockTx {
  id: string;
  title: string;
  type: 'expense' | 'income';
  category: string;
  account: string;
  amount: string;
  date: string;
}

const MOCK_TRANSACTIONS: MockTx[] = [
  {
    id: 'tx_1',
    title: 'Consulting Retainer',
    type: 'income',
    category: 'Income',
    account: 'Bank Account',
    amount: '+₹85,000.00',
    date: 'Today',
  },
  {
    id: 'tx_2',
    title: 'Fresh Groceries & Pantry',
    type: 'expense',
    category: 'Groceries',
    account: 'UPI · Primary',
    amount: '-₹2,450.00',
    date: 'Today',
  },
  {
    id: 'tx_3',
    title: 'Fiber Internet & Utilities',
    type: 'expense',
    category: 'Bills',
    account: 'Auto-Debit',
    amount: '-₹1,299.00',
    date: 'Yesterday',
  },
  {
    id: 'tx_4',
    title: 'Artisan Coffee Roasters',
    type: 'expense',
    category: 'Food',
    account: 'Cash',
    amount: '-₹280.00',
    date: 'Yesterday',
  },
];

export const GetStartedScreen: React.FC<Props> = ({ navigation, route }) => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useSettingsStore();
  const fromSettings = route.params?.fromSettings ?? false;

  const [activeFilter, setActiveFilter] = useState<'all' | 'expense' | 'income'>('all');

  const filteredMocks = MOCK_TRANSACTIONS.filter((tx) => {
    if (activeFilter === 'all') return true;
    return tx.type === activeFilter;
  });

  const handleStart = async () => {
    await completeOnboarding();
    if (fromSettings) {
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.navigate('MainTabs', { screen: 'Settings' });
      }
    } else {
      navigation.reset({
        index: 0,
        routes: [{ name: 'MainTabs' }],
      });
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Floating Header for Settings return or top brand anchor */}
      {fromSettings && (
        <View
          style={[
            styles.fromSettingsHeader,
            {
              paddingTop: Math.max(insets.top, 12),
              borderBottomColor: theme.colors.borderSubtle,
              backgroundColor: theme.colors.surface,
            },
          ]}
        >
          <View style={styles.brandRowCompact}>
            <Image
              source={require('../../assets/elevencraft-logo.png')}
              style={styles.logoMini}
              resizeMode="contain"
            />
            <Text variant="captionMedium" weight="700" color="primary">
              ElevenExpense Architecture
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              if (navigation.canGoBack()) navigation.goBack();
              else navigation.navigate('MainTabs', { screen: 'Settings' });
            }}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[
              styles.closeCircle,
              { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
            ]}
          >
            <X size={18} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: fromSettings ? 16 : Math.max(insets.top + 16, 28),
            paddingBottom: Math.max(insets.bottom + 90, 110),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Brand Identity Badge */}
        <View style={styles.topBadgeContainer}>
          <View
            style={[
              styles.pillBadge,
              {
                backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.04)',
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Image
              source={require('../../assets/elevencraft-logo.png')}
              style={styles.logoPill}
              resizeMode="contain"
            />
            <Text variant="caption" weight="600" color="primary">
              Built by ElevenCraft Inc
            </Text>
            <View style={styles.pillDot} />
            <Text variant="caption" color="muted">
              v1.0.0
            </Text>
          </View>
        </View>

        <Spacer y="md" />

        {/* Hero Section: Plain, category-first H1 and hard fact */}
        <View style={styles.heroBlock}>
          <Text variant="display" weight="700" color="primary" style={styles.heroTitle}>
            Offline Personal Ledger & Expense Tracker
          </Text>
          <Spacer y="xs" />
          <Text variant="body" color="muted" style={styles.heroSubline}>
            Track expenses, manage budgets, and project recurring commitments directly on your device.
            Zero cloud trackers, zero remote servers, complete financial sovereignty.
          </Text>
        </View>

        {/* First Screen Hard Fact Strip */}
        <Spacer y="md" />
        <View
          style={[
            styles.hardFactStrip,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.factItem}>
            <Text variant="subtitle" weight="700" color="primary">
              0
            </Text>
            <Text variant="caption" color="muted">
              Cloud Trackers
            </Text>
          </View>
          <View style={[styles.factDivider, { backgroundColor: theme.colors.borderSubtle }]} />
          <View style={styles.factItem}>
            <Text variant="subtitle" weight="700" color="primary">
              100%
            </Text>
            <Text variant="caption" color="muted">
              SQLite WAL
            </Text>
          </View>
          <View style={[styles.factDivider, { backgroundColor: theme.colors.borderSubtle }]} />
          <View style={styles.factItem}>
            <Text variant="subtitle" weight="700" color="primary">
              3
            </Text>
            <Text variant="caption" color="muted">
              Currencies
            </Text>
          </View>
          <View style={[styles.factDivider, { backgroundColor: theme.colors.borderSubtle }]} />
          <View style={styles.factItem}>
            <Text variant="subtitle" weight="700" color="primary">
              &lt; 1ms
            </Text>
            <Text variant="caption" color="muted">
              Query Latency
            </Text>
          </View>
        </View>

        {/* Real Product UI Mock: App-Frame Showcase */}
        <Spacer y="xl" />
        <View style={styles.sectionHeader}>
          <Text variant="captionMedium" weight="700" color="muted" style={styles.sectionOverline}>
            LIVE INTERACTION MOCKUP
          </Text>
          <Text variant="h3" weight="700" color="primary">
            The ElevenExpense Ledger
          </Text>
          <Text variant="caption" color="muted">
            Tap filter controls to preview local-first real-time reactivity.
          </Text>
        </View>

        <Spacer y="sm" />
        <View
          style={[
            styles.appFrame,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              shadowColor: isDark ? '#000000' : '#18181B',
            },
          ]}
        >
          {/* Frame Top Navigation Status Bar */}
          <View
            style={[
              styles.appFrameHeader,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.frameStatusLeft}>
              <View style={styles.greenPulseDot} />
              <Text variant="caption" weight="600" color="primary" style={styles.monoLabel}>
                SQLite WAL Active
              </Text>
            </View>
            <View
              style={[
                styles.currencyChip,
                {
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Text variant="caption" weight="700" color="primary">
                INR (₹)
              </Text>
            </View>
          </View>

          {/* Frame Body: Balance Card */}
          <View style={styles.appFrameBody}>
            <View
              style={[
                styles.mockBalanceCard,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.mockBalanceRow}>
                <View>
                  <Text variant="caption" color="muted">
                    Total Liquid Balance
                  </Text>
                  <Text variant="h2" weight="700" color="primary" style={styles.mockAmountText}>
                    ₹81,251.00
                  </Text>
                </View>
                <View
                  style={[
                    styles.mockDeltaBadge,
                    {
                      backgroundColor: isDark ? 'rgba(16, 185, 129, 0.15)' : '#ECFDF5',
                      borderColor: theme.colors.income,
                    },
                  ]}
                >
                  <ArrowUpRight size={14} color={theme.colors.income} />
                  <Text variant="caption" weight="700" color="income">
                    +18.4%
                  </Text>
                </View>
              </View>
            </View>

            <Spacer y="md" />

            {/* Mock Filter Pills */}
            <View style={styles.mockFilterRow}>
              {(['all', 'expense', 'income'] as const).map((filter) => {
                const isSelected = activeFilter === filter;
                return (
                  <TouchableOpacity
                    key={filter}
                    activeOpacity={0.7}
                    onPress={() => setActiveFilter(filter)}
                    style={[
                      styles.mockFilterTab,
                      isSelected
                        ? {
                            backgroundColor: theme.colors.primary,
                            borderColor: theme.colors.primary,
                          }
                        : {
                            backgroundColor: theme.colors.surfaceSubtle,
                            borderColor: theme.colors.borderSubtle,
                          },
                    ]}
                  >
                    <Text
                      variant="captionMedium"
                      weight="600"
                      color={isSelected ? 'inverse' : 'secondary'}
                    >
                      {filter === 'all'
                        ? 'All Entries'
                        : filter === 'expense'
                        ? 'Expenses'
                        : 'Income'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Spacer y="sm" />

            {/* Mock Ledger Rows */}
            <View style={styles.mockLedgerList}>
              {filteredMocks.map((tx, idx) => (
                <View
                  key={tx.id}
                  style={[
                    styles.mockLedgerItem,
                    idx < filteredMocks.length - 1 && {
                      borderBottomColor: theme.colors.borderSubtle,
                      borderBottomWidth: StyleSheet.hairlineWidth,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.mockTxIconCircle,
                      {
                        backgroundColor:
                          tx.type === 'income'
                            ? isDark
                              ? 'rgba(16, 185, 129, 0.15)'
                              : '#ECFDF5'
                            : isDark
                            ? 'rgba(239, 68, 68, 0.15)'
                            : '#FEF2F2',
                      },
                    ]}
                  >
                    {tx.type === 'income' ? (
                      <ArrowDownLeft size={16} color={theme.colors.income} />
                    ) : (
                      <ArrowUpRight size={16} color={theme.colors.expense} />
                    )}
                  </View>

                  <View style={styles.mockTxInfo}>
                    <Text variant="bodyMedium" weight="600" color="primary" numberOfLines={1}>
                      {tx.title}
                    </Text>
                    <Text variant="caption" color="muted">
                      {tx.account} · {tx.date}
                    </Text>
                  </View>

                  <Text
                    variant="bodyMedium"
                    weight="700"
                    color={tx.type === 'income' ? 'income' : 'expense'}
                  >
                    {tx.amount}
                  </Text>
                </View>
              ))}
            </View>

            {/* Frame Integrity Footer */}
            <View
              style={[
                styles.frameFooterStrip,
                {
                  borderTopColor: theme.colors.borderSubtle,
                  backgroundColor: theme.colors.surfaceSubtle,
                },
              ]}
            >
              <View style={styles.footerGuardsRow}>
                <CheckCircle2 size={13} color={theme.colors.income} />
                <Text variant="caption" color="muted" style={styles.microText}>
                  Foreign Key Integrity Guard Active
                </Text>
              </View>
              <Text variant="caption" color="muted" style={styles.microText}>
                0 KB Cloud Data
              </Text>
            </View>
          </View>
        </View>

        {/* Architectural Pillars Section */}
        <Spacer y="2xl" />
        <View style={styles.sectionHeader}>
          <Text variant="captionMedium" weight="700" color="muted" style={styles.sectionOverline}>
            CORE ARCHITECTURE
          </Text>
          <Text variant="h3" weight="700" color="primary">
            Built for Integrity & Speed
          </Text>
          <Text variant="caption" color="muted">
            Engineered from ground up without third-party analytics or server dependencies.
          </Text>
        </View>

        <Spacer y="md" />

        {/* Feature Card 1: Zero Cloud Sync */}
        <View
          style={[
            styles.featureCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.featureHeaderRow}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
            >
              <ShieldCheck size={20} color={theme.colors.income} />
            </View>
            <Badge label="100% Offline" variant="income" size="sm" />
          </View>
          <Spacer y="xs" />
          <Text variant="subtitle" weight="700" color="primary">
            Zero Cloud Sync, Total Sovereignty
          </Text>
          <Spacer y="2xs" />
          <Text variant="body" color="muted">
            Your transactions and financial accounts never leave your device. Encrypted and stored
            in a local SQLite database in WAL mode with zero telemetry.
          </Text>
        </View>

        <Spacer y="sm" />

        {/* Feature Card 2: Foreign Key Constraint Integrity */}
        <View
          style={[
            styles.featureCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.featureHeaderRow}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
            >
              <Database size={20} color={theme.colors.primary} />
            </View>
            <Badge label="ACID Guaranteed" variant="neutral" size="sm" />
          </View>
          <Spacer y="xs" />
          <Text variant="subtitle" weight="700" color="primary">
            Strict Relational Foreign Key Guard
          </Text>
          <Spacer y="2xs" />
          <Text variant="body" color="muted">
            Every transaction is bound by relational foreign keys to categories and accounts.
            Automated repository resolution eliminates orphan records and prevents constraint failures.
          </Text>
        </View>

        <Spacer y="sm" />

        {/* Feature Card 3: Multi-Currency Engine */}
        <View
          style={[
            styles.featureCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.featureHeaderRow}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
            >
              <Coins size={20} color={theme.colors.warning} />
            </View>
            <Badge label="INR · USD · EUR" variant="primary" size="sm" />
          </View>
          <Spacer y="xs" />
          <Text variant="subtitle" weight="700" color="primary">
            Multi-Currency Minor-Unit Engine
          </Text>
          <Spacer y="2xs" />
          <Text variant="body" color="muted">
            Log transactions across INR, USD, and EUR with custom exchange rates, automated inverse
            pairings, and zero floating-point rounding errors.
          </Text>
        </View>

        <Spacer y="sm" />

        {/* Feature Card 4: Budgets & Recurring Subscriptions */}
        <View
          style={[
            styles.featureCard,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.featureHeaderRow}>
            <View
              style={[
                styles.featureIconBox,
                { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
              ]}
            >
              <CalendarClock size={20} color={theme.colors.info} />
            </View>
            <Badge label="Automated Pacing" variant="neutral" size="sm" />
          </View>
          <Spacer y="xs" />
          <Text variant="subtitle" weight="700" color="primary">
            Budget Pacing & Subscription Cycles
          </Text>
          <Spacer y="2xs" />
          <Text variant="body" color="muted">
            Track monthly recurring bills, inspect upcoming cash flow requirements, and log
            scheduled payments directly into the double-entry ledger.
          </Text>
        </View>

        {/* Footer Brand Credit */}
        <Spacer y="2xl" />
        <View style={styles.brandFooter}>
          <View
            style={[
              styles.brandLogoBox,
              {
                backgroundColor: theme.colors.surfaceSubtle,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Image
              source={require('../../assets/elevencraft-logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />
          </View>
          <Spacer y="xs" />
          <Text variant="bodyMedium" weight="700" color="primary" align="center">
            Built by ElevenCraft Inc
          </Text>
          <Text variant="caption" color="muted" align="center">
            ElevenExpense Tracker · Local-First Architecture
          </Text>
        </View>
      </ScrollView>

      {/* High-Contrast Bottom Floating CTA Bar */}
      <View
        style={[
          styles.bottomCtaBar,
          {
            paddingBottom: Math.max(insets.bottom, 16),
            backgroundColor: theme.colors.surface,
            borderTopColor: theme.colors.border,
            shadowColor: isDark ? '#000000' : '#18181B',
          },
        ]}
      >
        <Button
          title={fromSettings ? 'Return to Workspace' : 'Start Tracking Expenses'}
          variant="primary"
          size="lg"
          fullWidth
          trailingIcon={<ArrowRight size={18} color={theme.colors.textInverse} />}
          onPress={handleStart}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContainer: {
    paddingHorizontal: 20,
  },
  fromSettingsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    zIndex: 10,
  },
  brandRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoMini: {
    width: 22,
    height: 22,
  },
  closeCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  logoPill: {
    width: 16,
    height: 16,
  },
  pillDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: '#71717A',
  },
  heroBlock: {
    marginTop: 4,
  },
  heroTitle: {
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
  },
  heroSubline: {
    fontSize: 15,
    lineHeight: 22,
  },
  hardFactStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  factItem: {
    alignItems: 'center',
    flex: 1,
  },
  factDivider: {
    width: 1,
    height: 24,
  },
  sectionHeader: {
    marginTop: 8,
  },
  sectionOverline: {
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  appFrame: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  appFrameHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  frameStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  greenPulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  monoLabel: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  currencyChip: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: StyleSheet.hairlineWidth,
  },
  appFrameBody: {
    padding: 14,
  },
  mockBalanceCard: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  mockBalanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mockAmountText: {
    fontSize: 22,
    lineHeight: 28,
    marginTop: 2,
  },
  mockDeltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
  mockFilterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  mockFilterTab: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockLedgerList: {
    marginTop: 4,
  },
  mockLedgerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  mockTxIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mockTxInfo: {
    flex: 1,
  },
  frameFooterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderTopWidth: 1,
    marginTop: 10,
  },
  footerGuardsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  microText: {
    fontSize: 10,
  },
  featureCard: {
    padding: 18,
    borderRadius: 14,
    borderWidth: 1,
  },
  featureHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featureIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandFooter: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  brandLogoBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  brandLogo: {
    width: '100%',
    height: '100%',
  },
  bottomCtaBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 12,
    paddingHorizontal: 20,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 8,
  },
});
