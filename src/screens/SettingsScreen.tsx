import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '@/navigation/types';
import { Screen, Text, Card, Button, Spacer, Divider, Badge } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  useTransactionStore,
  useCategoryStore,
  useAccountStore,
  useBudgetStore,
  useSettingsStore,
} from '@/stores';
import { exportToCSV, exportToJSON, parseJSONBackup, formatRegionalCurrency } from '@/utils';
import {
  Settings as SettingsIcon,
  Sun,
  Moon,
  Smartphone,
  DollarSign,
  Download,
  Upload,
  ShieldCheck,
  Tag,
  CreditCard,
  ChevronRight,
  RefreshCw,
  TrendingUp,
  Repeat,
} from 'lucide-react-native';
import { RegionalPreferencesCard, ExchangeRateModal } from '@/components/currency';
import { CURRENCIES, SupportedCurrency } from '@/types';

export const SettingsScreen: React.FC = () => {
  const { theme, mode, setMode, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const { transactions } = useTransactionStore();
  const { categories } = useCategoryStore();
  const { accounts, paymentMethods } = useAccountStore();
  const { budgets } = useBudgetStore();

  const {
    preferences,
    rates,
    loadSettings,
    updateCountry,
    updatePreferences,
    updateExchangeRate,
    getRate,
  } = useSettingsStore();

  const [rateModalVisible, setRateModalVisible] = useState(false);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleExportCSV = () => {
    if (transactions.length === 0) {
      Alert.alert('No Transactions', 'There are no transactions to export yet.');
      return;
    }

    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const accMap = new Map(accounts.map((a) => [a.id, a.name]));
    const csvData = exportToCSV(transactions, catMap, accMap);

    Alert.alert(
      'CSV Export Generated',
      `Exported ${transactions.length} records successfully!\n\nPreview (first 100 chars):\n${csvData.slice(
        0,
        120
      )}...`,
      [{ text: 'OK' }]
    );
  };

  const handleExportJSON = () => {
    const json = exportToJSON(transactions, categories, accounts, budgets);
    Alert.alert(
      'JSON Backup Created',
      `Full backup generated with ${transactions.length} transactions, ${categories.length} categories, and ${budgets.length} budgets.\n\nAll data is stored offline and privately.`,
      [{ text: 'Great' }]
    );
  };

  const foreignCurrencies: SupportedCurrency[] = (['INR', 'EUR', 'GBP', 'USD'] as SupportedCurrency[]).filter(
    (c) => c !== preferences.baseCurrency
  );

  return (
    <Screen padding="none" scrollable>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text variant="captionMedium" color="muted">
            PREFERENCES & DATA
          </Text>
          <Text variant="h2" weight="700">
            Settings
          </Text>
        </View>

        <Spacer y="md" />

        {/* Offline & Privacy Banner */}
        <Card variant="flat" padding="md" style={[styles.privacyCard, { backgroundColor: theme.colors.primarySubtle }]}>
          <View style={styles.privacyRow}>
            <ShieldCheck size={28} color={theme.colors.primary} />
            <View style={styles.privacyTextCol}>
              <Text variant="subtitle" weight="600" color="brand">
                100% Offline & Private
              </Text>
              <Text variant="caption" color="secondary">
                Your financial data never leaves your device. SQLite database with WAL persistence.
              </Text>
            </View>
          </View>
        </Card>

        <Spacer y="lg" />

        {/* Section: Regional & Currency Configuration */}
        <RegionalPreferencesCard
          preferences={preferences}
          onUpdateCountry={updateCountry}
          onUpdatePreferences={updatePreferences}
        />

        <Spacer y="md" />

        {/* Section: Exchange Rates Overview & Editor */}
        <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
          OFFLINE EXCHANGE RATES
        </Text>
        <Spacer y="xs" />

        <Card variant="flat" padding="md" style={styles.ratesCard}>
          <View style={styles.ratesHeaderRow}>
            <View style={styles.ratesTitleCol}>
              <Text variant="bodyMedium" weight="600">
                Conversion Rates to {preferences.baseCurrency}
              </Text>
              <Text variant="caption" color="muted">
                Used for offline multi-currency transaction entry
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.editRatesBtn, { backgroundColor: theme.colors.primarySubtle }]}
              onPress={() => setRateModalVisible(true)}
              activeOpacity={0.7}
            >
              <RefreshCw size={14} color={theme.colors.primary} />
              <Text variant="captionMedium" color="brand" weight="600" style={{ marginLeft: 4 }}>
                Edit Rates
              </Text>
            </TouchableOpacity>
          </View>

          <Spacer y="sm" />
          <Divider subtle />
          <Spacer y="sm" />

          <View style={styles.ratesGrid}>
            {foreignCurrencies.map((fc) => {
              const meta = CURRENCIES[fc];
              const rateVal = getRate(fc, preferences.baseCurrency);
              return (
                <View key={fc} style={[styles.rateBadge, { backgroundColor: isDark ? '#1E293B' : '#F8FAFC' }]}>
                  <Text style={styles.rateFlag}>{meta.flag}</Text>
                  <Text variant="caption" color="muted">
                    1 {fc} =
                  </Text>
                  <Text variant="bodyMedium" weight="700" color="brand">
                    {CURRENCIES[preferences.baseCurrency]?.symbol}
                    {rateVal.toFixed(2)}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        <Spacer y="lg" />

        {/* Section: Appearance */}
        <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
          APPEARANCE & THEME
        </Text>
        <Spacer y="xs" />

        <Card variant="flat" padding="md">
          <View style={styles.themeOptionsRow}>
            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                mode === 'light' && {
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primarySubtle,
                },
                { borderColor: theme.colors.border },
              ]}
              onPress={() => setMode('light')}
            >
              <Sun size={20} color={mode === 'light' ? theme.colors.primary : theme.colors.textMuted} />
              <Spacer y="xs" />
              <Text
                variant="captionMedium"
                color={mode === 'light' ? 'brand' : 'secondary'}
                weight={mode === 'light' ? '600' : '400'}
              >
                Light
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                mode === 'dark' && {
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primarySubtle,
                },
                { borderColor: theme.colors.border },
              ]}
              onPress={() => setMode('dark')}
            >
              <Moon size={20} color={mode === 'dark' ? theme.colors.primary : theme.colors.textMuted} />
              <Spacer y="xs" />
              <Text
                variant="captionMedium"
                color={mode === 'dark' ? 'brand' : 'secondary'}
                weight={mode === 'dark' ? '600' : '400'}
              >
                Dark
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.themeOptionBtn,
                mode === 'system' && {
                  borderColor: theme.colors.primary,
                  backgroundColor: theme.colors.primarySubtle,
                },
                { borderColor: theme.colors.border },
              ]}
              onPress={() => setMode('system')}
            >
              <Smartphone size={20} color={mode === 'system' ? theme.colors.primary : theme.colors.textMuted} />
              <Spacer y="xs" />
              <Text
                variant="captionMedium"
                color={mode === 'system' ? 'brand' : 'secondary'}
                weight={mode === 'system' ? '600' : '400'}
              >
                System
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        <Spacer y="lg" />

        {/* Section: Data Backup & Export */}
        <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
          BACKUP & EXPORT
        </Text>
        <Spacer y="xs" />

        <Card variant="flat" padding="none">
          <TouchableOpacity style={styles.actionRow} onPress={handleExportCSV}>
            <View style={styles.actionLeft}>
              <View style={[styles.actionIconWrap, { backgroundColor: theme.colors.incomeSubtle }]}>
                <Download size={18} color={theme.colors.income} />
              </View>
              <View>
                <Text variant="bodyMedium" weight="500">
                  Export to CSV
                </Text>
                <Text variant="caption" color="muted">
                  Download spreadsheet with all transaction records
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>

          <Divider subtle />

          <TouchableOpacity style={styles.actionRow} onPress={handleExportJSON}>
            <View style={styles.actionLeft}>
              <View style={[styles.actionIconWrap, { backgroundColor: theme.colors.primarySubtle }]}>
                <Upload size={18} color={theme.colors.primary} />
              </View>
              <View>
                <Text variant="bodyMedium" weight="500">
                  Full JSON Backup
                </Text>
                <Text variant="caption" color="muted">
                  Create snapshot of transactions, categories & budgets
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </Card>

        <Spacer y="lg" />

        {/* Section: Categories & Accounts Counts */}
        <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
          ORGANIZATION
        </Text>
        <Spacer y="xs" />

        <Card variant="flat" padding="none">
          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => navigation.navigate('CategoryManager')}
          >
            <View style={styles.actionLeft}>
              <View style={[styles.actionIconWrap, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <Tag size={18} color={theme.colors.textSecondary} />
              </View>
              <View>
                <Text variant="bodyMedium" weight="500">
                  Active Categories
                </Text>
                <Text variant="caption" color="muted">
                  {categories.length} categories configured
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>

          <Divider subtle />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => navigation.navigate('AccountManager')}
          >
            <View style={styles.actionLeft}>
              <View style={[styles.actionIconWrap, { backgroundColor: theme.colors.surfaceSubtle }]}>
                <CreditCard size={18} color={theme.colors.textSecondary} />
              </View>
              <View>
                <Text variant="bodyMedium" weight="500">
                  Payment Methods & Wallets
                </Text>
                <Text variant="caption" color="muted">
                  {paymentMethods.length} methods (UPI, Cash, Cards)
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>

          <Divider subtle />

          <TouchableOpacity
            style={styles.actionRow}
            onPress={() => (navigation as any).navigate('Subscriptions')}
          >
            <View style={styles.actionLeft}>
              <View style={[styles.actionIconWrap, { backgroundColor: isDark ? '#2D1F3D' : '#F3E8FF' }]}>
                <Repeat size={18} color={isDark ? '#C084FC' : '#9333EA'} />
              </View>
              <View>
                <Text variant="bodyMedium" weight="500">
                  Subscriptions & Recurring
                </Text>
                <Text variant="caption" color="muted">
                  Manage Netflix, gym, bills & payment calendar
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={theme.colors.textMuted} />
          </TouchableOpacity>
        </Card>

        <Spacer y="xl" />

        {/* About App */}
        <View style={styles.aboutContainer}>
          <Text variant="caption" color="muted" align="center">
            Expense Tracker v1.0.0
          </Text>
          <Text variant="caption" color="muted" align="center">
            Built with React Native, Expo & SQLite WAL Mode
          </Text>
        </View>

        <Spacer y="3xl" />
      </ScrollView>

      {/* Exchange Rate Modal */}
      <ExchangeRateModal
        visible={rateModalVisible}
        baseCurrency={preferences.baseCurrency}
        rates={rates}
        onSaveRate={updateExchangeRate}
        onClose={() => setRateModalVisible(false)}
      />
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
  privacyCard: {
    borderRadius: 16,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  privacyTextCol: {
    flex: 1,
  },
  sectionTitle: {
    paddingHorizontal: 4,
  },
  ratesCard: {
    borderRadius: 16,
  },
  ratesHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ratesTitleCol: {
    flex: 1,
  },
  editRatesBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  ratesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rateBadge: {
    flex: 1,
    minWidth: 95,
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    gap: 2,
  },
  rateFlag: {
    fontSize: 18,
    marginBottom: 2,
  },
  themeOptionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  themeOptionBtn: {
    flex: 1,
    height: 70,
    borderRadius: 14,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  actionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  aboutContainer: {
    alignItems: 'center',
    gap: 4,
  },
});
