import React, { useState } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useRoute, RouteProp } from '@react-navigation/native';
import { BookOpen, ShoppingBag, Target } from 'lucide-react-native';
import { Screen, Text } from '@/components/ui';
import { LedgerScreen } from './LedgerScreen';
import { PurchaseListsScreen } from './PurchaseListsScreen';
import { WishlistScreen } from './WishlistScreen';
import { useTheme } from '@/theme';

type FinanceSection = 'ledger' | 'shopping' | 'wishlist';
type FinanceRoute = RouteProp<{ FinancePlanner: { section?: FinanceSection } | undefined }, 'FinancePlanner'>;

const SECTIONS: { id: FinanceSection; label: string; description: string; icon: typeof BookOpen }[] = [
  { id: 'ledger', label: 'Expense Ledger', description: 'Income & spending', icon: BookOpen },
  { id: 'shopping', label: 'Shopping List', description: 'Plan purchases', icon: ShoppingBag },
  { id: 'wishlist', label: 'Wishlist Goals', description: 'Save for later', icon: Target },
];

export const FinancePlannerScreen: React.FC = () => {
  const { theme } = useTheme();
  const route = useRoute<FinanceRoute>();
  const [section, setSection] = useState<FinanceSection>(route.params?.section ?? 'ledger');

  return (
    <Screen padding="none" style={styles.screen}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border }]}>
        <Text variant="h2" weight="700" style={styles.title}>
          Expense Planner
        </Text>
        <View accessibilityRole="tablist" style={styles.sectionCards}>
          {SECTIONS.map(({ id, label, description, icon: Icon }) => {
            const selected = section === id;
            const thumbnailBackground =
              id === 'shopping'
                ? theme.colors.incomeSubtle
                : id === 'wishlist'
                  ? theme.colors.primarySubtle
                  : theme.colors.surfaceSubtle;
            const iconColor =
              id === 'shopping' ? theme.colors.income : theme.colors.primary;

            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={label}
                onPress={() => setSection(id)}
                activeOpacity={0.75}
                style={[
                  styles.sectionCard,
                  { backgroundColor: theme.colors.surface, borderColor: theme.colors.border },
                  selected && {
                    borderColor: theme.colors.primary,
                    backgroundColor: theme.colors.primarySubtle,
                  },
                ]}
              >
                <View style={[styles.thumbnail, { backgroundColor: thumbnailBackground }]}>
                  <Icon size={20} color={iconColor} strokeWidth={2} />
                  {id === 'shopping' && (
                    <View style={[styles.thumbnailDetail, styles.shoppingDetail, { backgroundColor: theme.colors.income }]} />
                  )}
                  {id === 'wishlist' && (
                    <View style={[styles.thumbnailDetail, styles.wishlistDetail, { backgroundColor: theme.colors.primary }]} />
                  )}
                </View>
                <Text
                  variant="caption"
                  weight={selected ? '700' : '500'}
                  numberOfLines={2}
                  style={[styles.sectionLabel, { color: selected ? theme.colors.textPrimary : theme.colors.textSecondary }]}
                >
                  {label}
                </Text>
                <Text numberOfLines={1} style={[styles.sectionDescription, { color: theme.colors.textMuted }]}>
                  {description}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.content}>
        {section === 'ledger' && <LedgerScreen />}
        {section === 'shopping' && <PurchaseListsScreen />}
        {section === 'wishlist' && <WishlistScreen embedded />}
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { marginBottom: 12 },
  sectionCards: {
    flexDirection: 'row',
    gap: 8,
  },
  sectionCard: {
    flex: 1,
    minWidth: 0,
    padding: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  thumbnail: {
    height: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    overflow: 'hidden',
  },
  thumbnailDetail: {
    position: 'absolute',
    borderRadius: 3,
    opacity: 0.8,
  },
  shoppingDetail: {
    width: 18,
    height: 3,
    right: 7,
    bottom: 8,
    transform: [{ rotate: '-35deg' }],
  },
  wishlistDetail: {
    width: 10,
    height: 10,
    right: 8,
    top: 7,
    borderRadius: 5,
    opacity: 0.35,
  },
  sectionLabel: { fontSize: 11, lineHeight: 14, minHeight: 28 },
  sectionDescription: { fontSize: 9, lineHeight: 12, marginTop: 2 },
  content: { flex: 1 },
});
