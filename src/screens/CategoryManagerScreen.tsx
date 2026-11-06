import React, { useState } from 'react';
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
import { useCategoryStore } from '@/stores';
import { Category } from '@/types';
import { Plus, X, ArrowLeft, Check, Shield } from 'lucide-react-native';
import { useNavigation } from '@react-navigation/native';

const COLOR_PALETTE = [
  '#EF4444', // Red
  '#F97316', // Orange
  '#F59E0B', // Amber
  '#10B981', // Emerald
  '#06B6D4', // Cyan
  '#3B82F6', // Blue
  '#6366F1', // Indigo
  '#8B5CF6', // Purple
  '#EC4899', // Pink
  '#64748B', // Slate
];

const AVAILABLE_ICONS = [
  'Utensils',
  'ShoppingCart',
  'Car',
  'ShoppingBag',
  'Receipt',
  'Film',
  'HeartPulse',
  'GraduationCap',
  'Tag',
  'Briefcase',
  'Laptop',
  'TrendingUp',
  'Gift',
  'PlusCircle',
  'MoreHorizontal',
];

export const CategoryManagerScreen: React.FC = () => {
  const { theme } = useTheme();
  const navigation = useNavigation();
  const { categories, addCategory } = useCategoryStore();

  const [activeTab, setActiveTab] = useState<'expense' | 'income'>('expense');
  const [modalVisible, setModalVisible] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense');
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0]);
  const [newCatIcon, setNewCatIcon] = useState(AVAILABLE_ICONS[0]);

  const filtered = categories.filter(
    (c) => c.transactionType === activeTab || c.transactionType === 'both'
  );

  const handleOpenAdd = () => {
    setNewCatName('');
    setNewCatType(activeTab);
    setNewCatColor(COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)]);
    setNewCatIcon(AVAILABLE_ICONS[0]);
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!newCatName.trim()) {
      Alert.alert('Required', 'Please enter a category name.');
      return;
    }

    try {
      await addCategory({
        name: newCatName.trim(),
        transactionType: newCatType,
        colorKey: newCatColor,
        iconKey: newCatIcon,
      });
      setModalVisible(false);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not add category.');
    }
  };

  return (
    <Screen padding="none" scrollable>
      {/* Top Header */}
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <ArrowLeft size={24} color={theme.colors.textPrimary} />
          </TouchableOpacity>
          <Text variant="h3" weight="600">
            Manage Categories
          </Text>
          <TouchableOpacity
            onPress={handleOpenAdd}
            style={[styles.addBtn, { backgroundColor: theme.colors.primary }]}
            activeOpacity={0.8}
          >
            <Plus size={18} color={theme.colors.textInverse} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <Spacer y="sm" />

        {/* Expense / Income Tab Switcher */}
        <View style={[styles.tabsWrap, { backgroundColor: theme.colors.surfaceSubtle }]}>
          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'expense' && { backgroundColor: theme.colors.expense },
            ]}
            onPress={() => setActiveTab('expense')}
          >
            <Text
              variant="captionMedium"
              weight="600"
              color={activeTab === 'expense' ? 'inverse' : 'secondary'}
            >
              Expense Categories
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.tabBtn,
              activeTab === 'income' && { backgroundColor: theme.colors.income },
            ]}
            onPress={() => setActiveTab('income')}
          >
            <Text
              variant="captionMedium"
              weight="600"
              color={activeTab === 'income' ? 'inverse' : 'secondary'}
            >
              Income Categories
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <Divider subtle />

      {/* Category List */}
      <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
        <Card variant="flat" padding="none">
          {filtered.map((cat, idx) => {
            const isLast = idx === filtered.length - 1;
            return (
              <View key={cat.id}>
                <View style={styles.categoryRow}>
                  <View style={styles.catLeft}>
                    <View style={[styles.catIconWrap, { backgroundColor: cat.colorKey + '20' }]}>
                      <CategoryIcon iconKey={cat.iconKey} size={20} color={cat.colorKey} />
                    </View>
                    <View>
                      <Text variant="bodyMedium" weight="600">
                        {cat.name}
                      </Text>
                      <Text variant="caption" color="muted">
                        {cat.transactionType.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.catRight}>
                    {cat.isDefault && (
                      <View style={styles.defaultBadge}>
                        <Shield size={12} color={theme.colors.textMuted} />
                        <Text variant="caption" color="muted">
                          Default
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
                {!isLast && <Divider subtle />}
              </View>
            );
          })}
        </Card>

        <Spacer y="3xl" />
      </ScrollView>

      {/* Create Category Modal */}
      <Modal visible={modalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text variant="h3" weight="600">
                New Category
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={20} color={theme.colors.textMuted} />
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            {/* Type selector in modal */}
            <View style={[styles.tabsWrap, { backgroundColor: theme.colors.surfaceSubtle }]}>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  newCatType === 'expense' && { backgroundColor: theme.colors.expense },
                ]}
                onPress={() => setNewCatType('expense')}
              >
                <Text
                  variant="captionMedium"
                  weight="600"
                  color={newCatType === 'expense' ? 'inverse' : 'secondary'}
                >
                  Expense
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tabBtn,
                  newCatType === 'income' && { backgroundColor: theme.colors.income },
                ]}
                onPress={() => setNewCatType('income')}
              >
                <Text
                  variant="captionMedium"
                  weight="600"
                  color={newCatType === 'income' ? 'inverse' : 'secondary'}
                >
                  Income
                </Text>
              </TouchableOpacity>
            </View>

            <Spacer y="md" />

            <Text variant="captionMedium" color="muted">
              CATEGORY NAME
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
              placeholder="e.g. Subscriptions, Freelance"
              placeholderTextColor={theme.colors.textMuted}
              value={newCatName}
              onChangeText={setNewCatName}
              autoFocus
            />

            <Spacer y="md" />

            {/* Color Palette */}
            <Text variant="captionMedium" color="muted">
              COLOR
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
              {COLOR_PALETTE.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[styles.colorCircle, { backgroundColor: c }]}
                  onPress={() => setNewCatColor(c)}
                >
                  {newCatColor === c && <Check size={16} color="#FFFFFF" />}
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Spacer y="md" />

            {/* Icon Picker */}
            <Text variant="captionMedium" color="muted">
              ICON
            </Text>
            <Spacer y="xs" />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.colorRow}>
              {AVAILABLE_ICONS.map((ic) => {
                const isSelected = newCatIcon === ic;
                return (
                  <TouchableOpacity
                    key={ic}
                    style={[
                      styles.iconPickCircle,
                      {
                        backgroundColor: isSelected ? newCatColor : theme.colors.surfaceSubtle,
                        borderColor: isSelected ? newCatColor : theme.colors.border,
                      },
                    ]}
                    onPress={() => setNewCatIcon(ic)}
                  >
                    <CategoryIcon iconKey={ic} size={18} color={isSelected ? '#FFFFFF' : newCatColor} />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <Spacer y="xl" />

            <View style={styles.modalBtnRow}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Add Category"
                variant="primary"
                onPress={handleSave}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    padding: 4,
  },
  addBtn: {
    padding: 8,
    borderRadius: 16,
  },
  tabsWrap: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  catIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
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
  modalInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 16,
  },
  colorRow: {
    gap: 8,
    paddingVertical: 4,
  },
  colorCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPickCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 12,
  },
});
