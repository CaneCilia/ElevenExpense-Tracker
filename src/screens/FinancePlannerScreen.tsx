import React, { useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ArrowRight, BookOpen, ChevronLeft, ShoppingBag, Target } from 'lucide-react-native';
import { Card, Screen, Text } from '@/components/ui';
import { LedgerScreen } from './LedgerScreen';
import { PurchaseListsScreen } from './PurchaseListsScreen';
import { WishlistScreen } from './WishlistScreen';
import { useTheme } from '@/theme';

type PlannerModule = 'ledger' | 'shopping' | 'wishlist';

const MODULES: {
  id: PlannerModule;
  title: string;
  description: string;
  icon: typeof BookOpen;
}[] = [
  {
    id: 'ledger',
    title: 'Expense Ledger',
    description: 'Track income, expenses, and your balance.',
    icon: BookOpen,
  },
  {
    id: 'shopping',
    title: 'Shopping List',
    description: 'Organize purchases and mark items bought.',
    icon: ShoppingBag,
  },
  {
    id: 'wishlist',
    title: 'Wishlist Goals',
    description: 'Plan future purchases and track your savings.',
    icon: Target,
  },
];

export const FinancePlannerScreen: React.FC = () => {
  const { theme } = useTheme();
  const [activeModule, setActiveModule] = useState<PlannerModule | null>(null);

  if (activeModule) {
    return (
      <Screen padding="none" style={styles.screen}>
        <View style={[styles.backBar, { borderBottomColor: theme.colors.border }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Back to Expense Planner options"
            onPress={() => setActiveModule(null)}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <ChevronLeft size={18} color={theme.colors.primary} />
            <Text variant="captionMedium" color="brand" weight="600">
              All features
            </Text>
          </TouchableOpacity>
        </View>
        <View style={styles.moduleContent}>
          {activeModule === 'ledger' && <LedgerScreen />}
          {activeModule === 'shopping' && <PurchaseListsScreen />}
          {activeModule === 'wishlist' && <WishlistScreen embedded />}
        </View>
      </Screen>
    );
  }

  return (
    <Screen padding="none" style={styles.screen}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.hubContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.intro}>
          <Text variant="h2" weight="700">
            Expense Planner
          </Text>
          <Text variant="body" color="secondary" style={styles.introDescription}>
            Choose what you want to manage.
          </Text>
        </View>

        <View style={styles.moduleList}>
          {MODULES.map(({ id, title, description, icon: Icon }) => {
            const iconBackground =
              id === 'shopping'
                ? theme.colors.incomeSubtle
                : id === 'wishlist'
                  ? theme.colors.surfaceSubtle
                  : theme.colors.primarySubtle;
            const iconColor = id === 'shopping' ? theme.colors.income : theme.colors.primary;

            return (
              <Card
                key={id}
                variant="default"
                padding="md"
                onPress={() => setActiveModule(id)}
                style={styles.moduleCard}
              >
                <View style={styles.cardRow}>
                  <View style={[styles.iconTile, { backgroundColor: iconBackground }]}>
                    <Icon size={22} color={iconColor} strokeWidth={2} />
                  </View>
                  <View style={styles.cardCopy}>
                    <Text variant="h3" weight="600">
                      {title}
                    </Text>
                    <Text variant="caption" color="secondary" style={styles.cardDescription}>
                      {description}
                    </Text>
                  </View>
                  <ArrowRight size={18} color={theme.colors.primary} />
                </View>
                <Text variant="captionMedium" color="brand" weight="600" style={styles.exploreLabel}>
                  Explore
                </Text>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scroll: { flex: 1 },
  hubContent: {
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 24,
  },
  intro: {
    marginBottom: 22,
  },
  introDescription: {
    marginTop: 6,
  },
  moduleList: {
    gap: 12,
  },
  moduleCard: {
    minHeight: 112,
    borderRadius: 16,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconTile: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardCopy: {
    flex: 1,
  },
  cardDescription: {
    marginTop: 4,
  },
  exploreLabel: {
    alignSelf: 'flex-end',
    marginTop: 10,
  },
  backBar: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
  },
  moduleContent: { flex: 1 },
});
