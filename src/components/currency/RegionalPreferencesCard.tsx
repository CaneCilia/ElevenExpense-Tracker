import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Globe, DollarSign, Calendar, Hash, Check } from 'lucide-react-native';
import { useTheme } from '@/theme';
import {
  SupportedCountry,
  SupportedCurrency,
  DateFormatPattern,
  NumberFormatStyle,
  RegionalPreferences,
  COUNTRIES,
  CURRENCIES,
} from '@/types';
import { formatRegionalCurrency, formatRegionalDate } from '@/utils';
import { Card } from '@/components/ui';
import { CurrencySelectorModal } from './CurrencySelectorModal';

interface RegionalPreferencesCardProps {
  preferences: RegionalPreferences;
  onUpdateCountry: (country: SupportedCountry) => void;
  onUpdatePreferences: (updates: Partial<RegionalPreferences>) => void;
}

const COUNTRY_OPTIONS: SupportedCountry[] = ['IN', 'IE', 'GB', 'US', 'EU'];
const DATE_FORMATS: DateFormatPattern[] = ['DD/MM/YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD'];

export const RegionalPreferencesCard: React.FC<RegionalPreferencesCardProps> = ({
  preferences,
  onUpdateCountry,
  onUpdatePreferences,
}) => {
  const { theme, isDark } = useTheme();
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);

  const activeCountry = COUNTRIES[preferences.country] || COUNTRIES.IN;
  const activeCurrencyMeta = CURRENCIES[preferences.baseCurrency] || CURRENCIES.INR;

  const sampleDate = new Date();
  const sampleAmountMinor = 125000000; // 12,50,000 or 1,250,000

  return (
    <Card variant="elevated" padding="md" style={styles.cardContainer}>
      {/* Card Header */}
      <View style={styles.headerRow}>
        <View style={[styles.iconBox, { backgroundColor: isDark ? '#1E293B' : '#EEF2FF' }]}>
          <Globe size={20} color={theme.colors.primary} />
        </View>
        <View style={styles.headerTextContainer}>
          <Text style={[styles.headerTitle, { color: theme.colors.textPrimary }]}>
            Regional & Currency Settings
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Target country, base currency, and format defaults
          </Text>
        </View>
      </View>

      {/* 1. Country Selector */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
          Country / Region
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {COUNTRY_OPTIONS.map((code) => {
            const country = COUNTRIES[code];
            const isSelected = preferences.country === code;
            return (
              <TouchableOpacity
                key={code}
                style={[
                  styles.countryChip,
                  {
                    backgroundColor: isSelected
                      ? theme.colors.primary
                      : isDark
                      ? '#1E293B'
                      : '#F1F5F9',
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
                onPress={() => onUpdateCountry(code)}
                activeOpacity={0.7}
              >
                <Text style={styles.chipFlag}>{country.flag}</Text>
                <Text
                  style={[
                    styles.chipText,
                    { color: isSelected ? '#FFFFFF' : theme.colors.textPrimary },
                    isSelected && styles.chipTextBold,
                  ]}
                >
                  {country.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* 2. Base Currency */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary }]}>
          Base Currency
        </Text>
        <TouchableOpacity
          style={[
            styles.selectorRow,
            {
              backgroundColor: isDark ? '#1E293B' : '#F8FAFC',
              borderColor: theme.colors.border,
            },
          ]}
          onPress={() => setCurrencyModalVisible(true)}
          activeOpacity={0.7}
        >
          <View style={styles.selectorLeft}>
            <Text style={styles.flagIcon}>{activeCurrencyMeta.flag}</Text>
            <View>
              <Text style={[styles.selectorValue, { color: theme.colors.textPrimary }]}>
                {activeCurrencyMeta.code} ({activeCurrencyMeta.symbol}) - {activeCurrencyMeta.name}
              </Text>
              <Text style={[styles.selectorHint, { color: theme.colors.textSecondary }]}>
                All financial accounts and analytics are consolidated in this currency
              </Text>
            </View>
          </View>
          <View style={[styles.changeBadge, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
            <Text style={[styles.changeText, { color: theme.colors.primary }]}>Change</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 3. Date Format Pattern */}
      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <Calendar size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginLeft: 4 }]}>
            Date Format
          </Text>
        </View>
        <View style={styles.gridRow}>
          {DATE_FORMATS.map((pattern) => {
            const isSelected = preferences.dateFormat === pattern;
            return (
              <TouchableOpacity
                key={pattern}
                style={[
                  styles.optionButton,
                  {
                    backgroundColor: isSelected
                      ? isDark
                        ? '#1E3A8A'
                        : '#EFF6FF'
                      : isDark
                      ? '#1E293B'
                      : '#F8FAFC',
                    borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                  },
                ]}
                onPress={() => onUpdatePreferences({ dateFormat: pattern })}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.optionTitle,
                    { color: isSelected ? theme.colors.primary : theme.colors.textPrimary },
                  ]}
                >
                  {pattern}
                </Text>
                <Text style={[styles.optionPreview, { color: theme.colors.textSecondary }]}>
                  {formatRegionalDate(sampleDate, pattern)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 4. Number Format Style (Indian Lakhs vs Standard) */}
      <View style={styles.section}>
        <View style={styles.sectionTitleRow}>
          <Hash size={14} color={theme.colors.textSecondary} />
          <Text style={[styles.sectionLabel, { color: theme.colors.textSecondary, marginLeft: 4 }]}>
            Numbering Style
          </Text>
        </View>
        <View style={styles.gridRow}>
          <TouchableOpacity
            style={[
              styles.optionButton,
              {
                backgroundColor:
                  preferences.numberFormat === 'indian'
                    ? isDark
                      ? '#1E3A8A'
                      : '#EFF6FF'
                    : isDark
                    ? '#1E293B'
                    : '#F8FAFC',
                borderColor:
                  preferences.numberFormat === 'indian' ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => onUpdatePreferences({ numberFormat: 'indian' })}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.optionTitle,
                {
                  color:
                    preferences.numberFormat === 'indian'
                      ? theme.colors.primary
                      : theme.colors.textPrimary,
                },
              ]}
            >
              Indian (Lakhs / Crores)
            </Text>
            <Text style={[styles.optionPreview, { color: theme.colors.textSecondary }]}>
              {formatRegionalCurrency(sampleAmountMinor, preferences.baseCurrency, {
                numberFormat: 'indian',
              })}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.optionButton,
              {
                backgroundColor:
                  preferences.numberFormat === 'standard'
                    ? isDark
                      ? '#1E3A8A'
                      : '#EFF6FF'
                    : isDark
                    ? '#1E293B'
                    : '#F8FAFC',
                borderColor:
                  preferences.numberFormat === 'standard' ? theme.colors.primary : theme.colors.border,
              },
            ]}
            onPress={() => onUpdatePreferences({ numberFormat: 'standard' })}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.optionTitle,
                {
                  color:
                    preferences.numberFormat === 'standard'
                      ? theme.colors.primary
                      : theme.colors.textPrimary,
                },
              ]}
            >
              Standard (Thousands / Millions)
            </Text>
            <Text style={[styles.optionPreview, { color: theme.colors.textSecondary }]}>
              {formatRegionalCurrency(sampleAmountMinor, preferences.baseCurrency, {
                numberFormat: 'standard',
              })}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Currency Modal */}
      <CurrencySelectorModal
        visible={currencyModalVisible}
        selectedCurrency={preferences.baseCurrency}
        onSelect={(newCurrency) => {
          onUpdatePreferences({ baseCurrency: newCurrency });
        }}
        onClose={() => setCurrencyModalVisible(false)}
        title="Select Base Currency"
      />
    </Card>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    marginVertical: 10,
    borderRadius: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  section: {
    marginTop: 14,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  countryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    gap: 6,
  },
  chipFlag: {
    fontSize: 16,
  },
  chipText: {
    fontSize: 13,
  },
  chipTextBold: {
    fontWeight: '700',
  },
  selectorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  selectorLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  flagIcon: {
    fontSize: 24,
  },
  selectorValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  selectorHint: {
    fontSize: 11,
    marginTop: 2,
    maxWidth: 220,
  },
  changeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  changeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  optionPreview: {
    fontSize: 11,
    marginTop: 3,
  },
});
