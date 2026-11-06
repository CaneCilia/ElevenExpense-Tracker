import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { Card, Text, Spacer, Button } from '@/components/ui';
import { useTheme } from '@/theme';
import {
  RecurringExpense,
  RecurrenceFrequency,
  IntervalUnit,
  POPULAR_SUBSCRIPTION_TEMPLATES,
  SubscriptionTemplate,
  SupportedCurrency,
} from '@/types';
import { useRecurringStore, useCategoryStore, useAccountStore, useSettingsStore } from '@/stores';
import { parseCurrencyInput, formatRegionalCurrency } from '@/utils';
import { X, Bookmark } from 'lucide-react-native';

interface Props {
  visible: boolean;
  editItem?: RecurringExpense | null;
  initialPattern?: {
    merchant: string;
    averageAmountMinor: number;
    currencyCode: string;
    frequency: RecurrenceFrequency;
    suggestedCategoryId?: string | null;
    suggestedPaymentMethodId?: string | null;
  } | null;
  onClose: () => void;
}

const FREQUENCIES: { key: RecurrenceFrequency; label: string }[] = [
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'quarterly', label: 'Quarterly' },
  { key: 'daily', label: 'Daily' },
  { key: 'custom', label: 'Custom' },
];

export const AddRecurringModal: React.FC<Props> = ({
  visible,
  editItem,
  initialPattern,
  onClose,
}) => {
  const { theme, isDark } = useTheme();
  const { createRecurring, updateRecurring } = useRecurringStore();
  const { categories } = useCategoryStore();
  const { accounts, paymentMethods } = useAccountStore();
  const { preferences } = useSettingsStore();

  const [name, setName] = useState(editItem?.name || initialPattern?.merchant || '');
  const [amountStr, setAmountStr] = useState(
    editItem
      ? (editItem.amountMinor / 100).toString()
      : initialPattern
      ? (initialPattern.averageAmountMinor / 100).toString()
      : ''
  );
  const [frequency, setFrequency] = useState<RecurrenceFrequency>(
    editItem?.frequency || initialPattern?.frequency || 'monthly'
  );
  const [intervalCount, setIntervalCount] = useState(editItem?.intervalCount?.toString() || '1');
  const [intervalUnit, setIntervalUnit] = useState<IntervalUnit>(editItem?.intervalUnit || 'month');
  const [startDate, setStartDate] = useState(
    editItem?.startDate || new Date().toISOString().split('T')[0]
  );
  const [nextDueDate, setNextDueDate] = useState(
    editItem?.nextDueDate || new Date().toISOString().split('T')[0]
  );
  const defaultCatId =
    editItem?.categoryId ||
    initialPattern?.suggestedCategoryId ||
    categories.find((c) => c.id === 'cat_bills')?.id ||
    categories.find((c) => c.transactionType === 'expense')?.id ||
    categories[0]?.id;

  const [categoryId, setCategoryId] = useState<string | undefined>(defaultCatId);
  const [accountId, setAccountId] = useState<string | undefined>(
    editItem?.accountId || accounts[0]?.id || undefined
  );
  const [paymentMethodId, setPaymentMethodId] = useState<string | undefined>(
    editItem?.paymentMethodId || initialPattern?.suggestedPaymentMethodId || paymentMethods[0]?.id || undefined
  );
  const [isSubscription, setIsSubscription] = useState<boolean>(
    editItem ? editItem.isSubscription : true
  );
  const [subscriptionTier, setSubscriptionTier] = useState(editItem?.subscriptionTier || '');
  const [cancellationUrl, setCancellationUrl] = useState(editItem?.cancellationUrl || '');
  const [reminderDaysBefore, setReminderDaysBefore] = useState(
    (editItem?.reminderDaysBefore ?? 3).toString()
  );
  const [notes, setNotes] = useState(editItem?.notes || '');
  const [isSaving, setIsSaving] = useState(false);

  // Apply template
  const applyTemplate = (t: SubscriptionTemplate) => {
    setName(t.name);
    setFrequency(t.defaultFrequency);
    if (t.suggestedTier) setSubscriptionTier(t.suggestedTier);
    setIsSubscription(true);

    const matchedCat = categories.find(
      (c) => c.name.toLowerCase() === t.categoryName.toLowerCase()
    );
    if (matchedCat) {
      setCategoryId(matchedCat.id);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Validation Error', 'Please enter a service or expense name.');
      return;
    }
    const minor = parseCurrencyInput(amountStr);
    if (minor <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid payment amount.');
      return;
    }

    setIsSaving(true);
    try {
      if (editItem) {
        await updateRecurring(editItem.id, {
          name: name.trim(),
          amountMinor: minor,
          frequency,
          intervalCount: parseInt(intervalCount, 10) || 1,
          intervalUnit,
          startDate,
          nextDueDate,
          categoryId: categoryId || null,
          accountId: accountId || null,
          paymentMethodId: paymentMethodId || null,
          isSubscription,
          subscriptionTier: subscriptionTier.trim() || null,
          cancellationUrl: cancellationUrl.trim() || null,
          reminderDaysBefore: parseInt(reminderDaysBefore, 10) || 3,
          notes: notes.trim() || null,
        });
      } else {
        await createRecurring({
          name: name.trim(),
          amountMinor: minor,
          currencyCode: preferences.baseCurrency,
          frequency,
          intervalCount: parseInt(intervalCount, 10) || 1,
          intervalUnit,
          startDate,
          nextDueDate,
          categoryId: categoryId || null,
          accountId: accountId || null,
          paymentMethodId: paymentMethodId || null,
          isSubscription,
          subscriptionTier: subscriptionTier.trim() || null,
          cancellationUrl: cancellationUrl.trim() || null,
          reminderDaysBefore: parseInt(reminderDaysBefore, 10) || 3,
          notes: notes.trim() || null,
        });
      }
      onClose();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save recurring item.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text variant="h3" weight="700">
            {editItem ? 'Edit Recurring Rule' : 'Add Subscription / Recurring'}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={22} color={theme.colors.textPrimary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Quick Popular Subscription Templates */}
          {!editItem && (
            <View>
              <View style={styles.templateHeader}>
                <Bookmark size={16} color={theme.colors.primary} />
                <Spacer x="xs" />
                <Text variant="captionMedium" weight="700" color="secondary">
                  POPULAR SUBSCRIPTIONS
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateScroll}>
                {POPULAR_SUBSCRIPTION_TEMPLATES.map((tmpl) => (
                  <TouchableOpacity
                    key={tmpl.name}
                    style={[
                      styles.templateChip,
                      {
                        backgroundColor: isDark ? '#1E293B' : '#F1F5F9',
                        borderColor: name === tmpl.name ? theme.colors.primary : 'transparent',
                      },
                    ]}
                    onPress={() => applyTemplate(tmpl)}
                  >
                    <Text
                      variant="caption"
                      weight={name === tmpl.name ? '700' : '500'}
                      color={name === tmpl.name ? 'primary' : 'primaryText'}
                    >
                      {tmpl.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
              <Spacer y="md" />
            </View>
          )}

          {/* Form Card */}
          <Card variant="elevated" padding="md" style={styles.formCard}>
            {/* Service Name */}
            <Text variant="caption" weight="600" color="muted">
              NAME / SERVICE
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              placeholder="e.g. Netflix, Gym, Home WiFi"
              placeholderTextColor={theme.colors.textMuted}
              value={name}
              onChangeText={setName}
            />

            <Spacer y="md" />

            {/* Amount */}
            <Text variant="caption" weight="600" color="muted">
              RECURRING AMOUNT ({preferences.baseCurrency})
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              placeholder="0.00"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="decimal-pad"
              value={amountStr}
              onChangeText={setAmountStr}
            />

            <Spacer y="md" />

            {/* Billing Frequency */}
            <Text variant="caption" weight="600" color="muted">
              BILLING FREQUENCY
            </Text>
            <Spacer y="xs" />
            <View style={styles.freqRow}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f.key}
                  style={[
                    styles.freqChip,
                    {
                      backgroundColor:
                        frequency === f.key
                          ? theme.colors.primary
                          : theme.colors.surfaceSubtle,
                    },
                  ]}
                  onPress={() => setFrequency(f.key)}
                >
                  <Text
                    variant="caption"
                    weight={frequency === f.key ? '700' : '500'}
                    color={frequency === f.key ? 'inverse' : 'secondary'}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Custom Interval Settings */}
            {frequency === 'custom' && (
              <View style={styles.customIntervalBox}>
                <Spacer y="sm" />
                <Text variant="caption" color="muted">
                  Every N days/weeks/months:
                </Text>
                <View style={styles.customRow}>
                  <TextInput
                    style={[
                      styles.input,
                      {
                        width: 70,
                        backgroundColor: theme.colors.surfaceSubtle,
                        color: theme.colors.textPrimary,
                        borderColor: theme.colors.borderSubtle,
                      },
                    ]}
                    keyboardType="number-pad"
                    value={intervalCount}
                    onChangeText={setIntervalCount}
                  />
                  <Spacer x="sm" />
                  {(['day', 'week', 'month', 'year'] as IntervalUnit[]).map((u) => (
                    <TouchableOpacity
                      key={u}
                      style={[
                        styles.unitChip,
                        {
                          backgroundColor:
                            intervalUnit === u ? theme.colors.primary : theme.colors.surfaceSubtle,
                        },
                      ]}
                      onPress={() => setIntervalUnit(u)}
                    >
                      <Text
                        variant="caption"
                        color={intervalUnit === u ? 'inverse' : 'secondary'}
                      >
                        {u}s
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            <Spacer y="md" />

            {/* Next Due Date */}
            <Text variant="caption" weight="600" color="muted">
              NEXT DUE DATE (YYYY-MM-DD)
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.colors.textMuted}
              value={nextDueDate}
              onChangeText={setNextDueDate}
            />

            <Spacer y="md" />

            {/* Is Subscription Toggle */}
            <View style={styles.switchRow}>
              <View>
                <Text variant="bodyMedium" weight="600">
                  Track as Digital Subscription
                </Text>
                <Text variant="caption" color="muted">
                  Includes plan tier, cancellation link, and digital tags
                </Text>
              </View>
              <Switch
                value={isSubscription}
                onValueChange={setIsSubscription}
                trackColor={{ true: theme.colors.primary, false: theme.colors.surfaceSubtle }}
              />
            </View>

            {isSubscription && (
              <View>
                <Spacer y="md" />
                <Text variant="caption" weight="600" color="muted">
                  PLAN / TIER (OPTIONAL)
                </Text>
                <Spacer y="xs" />
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.colors.surfaceSubtle,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.borderSubtle,
                    },
                  ]}
                  placeholder="e.g. Standard HD, Premium Family"
                  placeholderTextColor={theme.colors.textMuted}
                  value={subscriptionTier}
                  onChangeText={setSubscriptionTier}
                />

                <Spacer y="md" />
                <Text variant="caption" weight="600" color="muted">
                  CANCELLATION URL (OPTIONAL)
                </Text>
                <Spacer y="xs" />
                <TextInput
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.colors.surfaceSubtle,
                      color: theme.colors.textPrimary,
                      borderColor: theme.colors.borderSubtle,
                    },
                  ]}
                  placeholder="https://..."
                  placeholderTextColor={theme.colors.textMuted}
                  value={cancellationUrl}
                  onChangeText={setCancellationUrl}
                />
              </View>
            )}

            <Spacer y="md" />

            {/* Category Selector */}
            <Text variant="caption" weight="600" color="muted">
              CATEGORY
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.catScroll}>
              {categories
                .filter((c) => c.transactionType === 'expense' || c.transactionType === 'both')
                .map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={[
                      styles.catChip,
                      {
                        backgroundColor:
                          categoryId === cat.id ? theme.colors.primary : theme.colors.surfaceSubtle,
                      },
                    ]}
                    onPress={() => setCategoryId(cat.id)}
                  >
                    <Text
                      variant="caption"
                      color={categoryId === cat.id ? 'inverse' : 'secondary'}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>

            <Spacer y="md" />

            {/* Reminder Days Before */}
            <Text variant="caption" weight="600" color="muted">
              REMINDER DAYS BEFORE
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              placeholder="3"
              placeholderTextColor={theme.colors.textMuted}
              keyboardType="number-pad"
              value={reminderDaysBefore}
              onChangeText={setReminderDaysBefore}
            />

            <Spacer y="md" />

            {/* Notes */}
            <Text variant="caption" weight="600" color="muted">
              NOTES (OPTIONAL)
            </Text>
            <Spacer y="xs" />
            <TextInput
              style={[
                styles.input,
                styles.notesInput,
                {
                  backgroundColor: theme.colors.surfaceSubtle,
                  color: theme.colors.textPrimary,
                  borderColor: theme.colors.borderSubtle,
                },
              ]}
              placeholder="Account ID, renewal conditions, etc."
              placeholderTextColor={theme.colors.textMuted}
              multiline
              value={notes}
              onChangeText={setNotes}
            />
          </Card>

          <Spacer y="lg" />

          {/* Save Button */}
          <Button
            title={editItem ? 'Save Changes' : 'Create Recurring Rule'}
            onPress={handleSave}
            loading={isSaving}
          />

          <Spacer y="xl" />
        </ScrollView>
      </View>
    </Modal>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#CBD5E1',
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 16,
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  templateScroll: {
    flexDirection: 'row',
  },
  templateChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
    borderWidth: 1,
  },
  formCard: {
    marginTop: 4,
  },
  input: {
    height: 44,
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 15,
    borderWidth: 1,
  },
  notesInput: {
    height: 72,
    textAlignVertical: 'top',
    paddingTop: 8,
  },
  freqRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  freqChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  customIntervalBox: {
    marginTop: 6,
  },
  customRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  unitChip: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    marginRight: 6,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  catScroll: {
    flexDirection: 'row',
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginRight: 8,
  },
});
