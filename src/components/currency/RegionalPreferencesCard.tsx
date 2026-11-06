import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Globe, Calendar, Hash, ChevronDown, ChevronUp, Check, SlidersHorizontal } from 'lucide-react-native';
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
import { Card, Text, Spacer } from '@/components/ui';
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
  const [isExpanded, setIsExpanded] = useState(false);

  const activeCountry = COUNTRIES[preferences.country] || COUNTRIES.IN;
  const activeCurrencyMeta = CURRENCIES[preferences.baseCurrency] || CURRENCIES.INR;

  const sampleDate = new Date();
  const sampleAmountMinor = 125000000; // 12,50,000 or 1,250,000

  return (
    <Card variant="flat" padding="none" style={styles.cardContainer}>
      {/* Accordion Toggle Header */}
      <TouchableOpacity
        style={styles.headerButton}
        onPress={() => setIsExpanded(!isExpanded)}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.iconBox, { backgroundColor: theme.colors.surfaceSubtle }]}>
            <Globe size={18} color={theme.colors.textPrimary} />
          </View>
          <View style={styles.headerTextCol}>
            <Text variant="subtitle" weight="600">
              Regional & Formatting
            </Text>
            <Text variant="caption" color="secondary">
              {activeCountry.name} · {activeCurrencyMeta.code} ({activeCurrencyMeta.symbol}) · {preferences.dateFormat}
            </Text>
          </View>
        </View>

        <View style={[styles.expandToggleBadge, { backgroundColor: theme.colors.surfaceSubtle }]}>
          <Text variant="caption" weight="600" color="secondary" style={styles.expandLabel}>
            {isExpanded ? 'Hide' : 'Customize'}
          </Text>
          {isExpanded ? (
            <ChevronUp size={14} color={theme.colors.textSecondary} />
          ) : (
            <ChevronDown size={14} color={theme.colors.textSecondary} />
          )}
        </View>
      </TouchableOpacity>

      {/* Collapsed Summary Chips */}
      {!isExpanded && (
        <View style={[styles.summaryRow, { borderTopColor: theme.colors.border }]}>
          <View style={[styles.summaryChip, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
            <Text variant="caption" weight="700" color="brand">
              {preferences.country}
            </Text>
            <Text variant="caption" color="secondary">
              {activeCountry.name}
            </Text>
          </View>

          <View style={[styles.summaryChip, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
            <Text variant="caption" weight="700" color="brand">
              {activeCurrencyMeta.symbol}
            </Text>
            <Text variant="caption" color="secondary">
              {activeCurrencyMeta.code}
            </Text>
          </View>

          <View style={[styles.summaryChip, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
            <Text variant="caption" color="secondary">
              {preferences.dateFormat}
            </Text>
          </View>

          <View style={[styles.summaryChip, { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border }]}>
            <Text variant="caption" color="secondary">
              {preferences.numberFormat === 'indian' ? 'Lakhs' : 'Millions'}
            </Text>
          </View>
        </View>
      )}

      {/* Expanded Interactive Configuration Panel */}
      {isExpanded && (
        <View style={[styles.expandedContent, { borderTopColor: theme.colors.border }]}>
          {/* 1. Country Selector */}
          <View style={styles.section}>
            <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
              TARGET REGION
            </Text>
            <Spacer y="xs" />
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
                          ? theme.colors.primarySubtle
                          : theme.colors.surfaceSubtle,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                    onPress={() => onUpdateCountry(code)}
                    activeOpacity={0.7}
                  >
                    <View
                      style={[
                        styles.countryCodeBadge,
                        {
                          backgroundColor: isSelected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        variant="caption"
                        weight="700"
                        style={{ color: isSelected ? theme.colors.textInverse : theme.colors.textPrimary }}
                      >
                        {code}
                      </Text>
                    </View>
                    <Text
                      variant="captionMedium"
                      weight={isSelected ? '600' : '400'}
                      color={isSelected ? 'brand' : 'primary'}
                    >
                      {country.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <Spacer y="md" />

          {/* 2. Base Currency */}
          <View style={styles.section}>
            <Text variant="captionMedium" color="muted" style={styles.sectionTitle}>
              BASE LEDGER CURRENCY
            </Text>
            <Spacer y="xs" />
            <TouchableOpacity
              style={[
                styles.selectorRow,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  borderColor: theme.colors.border,
                },
              ]}
              onPress={() => setCurrencyModalVisible(true)}
              activeOpacity={0.7}
            >
              <View style={styles.selectorLeft}>
                <View style={[styles.currencySymbolBadge, { backgroundColor: theme.colors.primarySubtle }]}>
                  <Text variant="subtitle" weight="700" color="brand">
                    {activeCurrencyMeta.symbol}
                  </Text>
                </View>
                <View style={styles.currencyDetails}>
                  <Text variant="body" weight="600">
                    {activeCurrencyMeta.code} ({activeCurrencyMeta.symbol}) - {activeCurrencyMeta.name}
                  </Text>
                  <Text variant="caption" color="secondary">
                    All accounts and analytics balance in this unit
                  </Text>
                </View>
              </View>
              <View style={[styles.changeBadge, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                <Text variant="captionMedium" weight="600" color="brand">
                  Change
                </Text>
              </View>
            </TouchableOpacity>
          </View>

          <Spacer y="md" />

          {/* 3. Date Format Pattern */}
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Calendar size={13} color={theme.colors.textMuted} />
              <Text variant="captionMedium" color="muted" style={styles.sectionTitleWithIcon}>
                DATE FORMAT
              </Text>
            </View>
            <Spacer y="xs" />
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
                          ? theme.colors.primarySubtle
                          : theme.colors.surfaceSubtle,
                        borderColor: isSelected ? theme.colors.primary : theme.colors.border,
                      },
                    ]}
                    onPress={() => onUpdatePreferences({ dateFormat: pattern })}
                    activeOpacity={0.7}
                  >
                    <Text
                      variant="captionMedium"
                      weight={isSelected ? '700' : '500'}
                      color={isSelected ? 'brand' : 'primary'}
                    >
                      {pattern}
                    </Text>
                    <Text variant="caption" color="secondary" style={styles.optionPreview}>
                      {formatRegionalDate(sampleDate, pattern)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <Spacer y="md" />

          {/* 4. Number Format Style */}
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Hash size={13} color={theme.colors.textMuted} />
              <Text variant="captionMedium" color="muted" style={styles.sectionTitleWithIcon}>
                NUMBERING SYSTEM
              </Text>
            </View>
            <Spacer y="xs" />
            <View style={styles.gridRow}>
              <TouchableOpacity
                style={[
                  styles.optionButton,
                  {
                    backgroundColor:
                      preferences.numberFormat === 'indian'
                        ? theme.colors.primarySubtle
                        : theme.colors.surfaceSubtle,
                    borderColor:
                      preferences.numberFormat === 'indian'
                        ? theme.colors.primary
                        : theme.colors.border,
                  },
                ]}
                onPress={() => onUpdatePreferences({ numberFormat: 'indian' })}
                activeOpacity={0.7}
              >
                <Text
                  variant="captionMedium"
                  weight={preferences.numberFormat === 'indian' ? '700' : '500'}
                  color={preferences.numberFormat === 'indian' ? 'brand' : 'primary'}
                >
                  Indian (Lakhs / Crores)
                </Text>
                <Text variant="caption" color="secondary" style={styles.optionPreview}>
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
                        ? theme.colors.primarySubtle
                        : theme.colors.surfaceSubtle,
                    borderColor:
                      preferences.numberFormat === 'standard'
                        ? theme.colors.primary
                        : theme.colors.border,
                  },
                ]}
                onPress={() => onUpdatePreferences({ numberFormat: 'standard' })}
                activeOpacity={0.7}
              >
                <Text
                  variant="captionMedium"
                  weight={preferences.numberFormat === 'standard' ? '700' : '500'}
                  color={preferences.numberFormat === 'standard' ? 'brand' : 'primary'}
                >
                  Standard (Millions)
                </Text>
                <Text variant="caption" color="secondary" style={styles.optionPreview}>
                  {formatRegionalCurrency(sampleAmountMinor, preferences.baseCurrency, {
                    numberFormat: 'standard',
                  })}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <Spacer y="md" />

          {/* Quick Collapse Action */}
          <TouchableOpacity
            style={[styles.collapseBtn, { borderColor: theme.colors.border }]}
            onPress={() => setIsExpanded(false)}
            activeOpacity={0.7}
          >
            <Text variant="captionMedium" weight="600" color="secondary">
              Collapse Options
            </Text>
            <ChevronUp size={14} color={theme.colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {/* Base Currency Modal */}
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
    borderRadius: 16,
    overflow: 'hidden',
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextCol: {
    flex: 1,
  },
  expandToggleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 4,
  },
  expandLabel: {
    fontSize: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 16,
    paddingBottom: 14,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  summaryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
  },
  expandedContent: {
    padding: 16,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  section: {
    marginTop: 2,
  },
  sectionTitle: {
    letterSpacing: 0.5,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sectionTitleWithIcon: {
    letterSpacing: 0.5,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  countryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  countryCodeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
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
    gap: 12,
    flex: 1,
  },
  currencySymbolBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  currencyDetails: {
    flex: 1,
  },
  changeBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionButton: {
    flex: 1,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionPreview: {
    marginTop: 3,
  },
  collapseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    gap: 6,
    marginTop: 4,
  },
});
