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

const SECTIONS: { id: FinanceSection; label: string; icon: typeof BookOpen }[] = [
  { id: 'ledger', label: 'Expense Ledger', icon: BookOpen },
  { id: 'shopping', label: 'Shopping List', icon: ShoppingBag },
  { id: 'wishlist', label: 'Wishlist Goals', icon: Target },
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
        <View
          accessibilityRole="tablist"
          style={[
            styles.segment,
            { backgroundColor: theme.colors.surfaceSubtle, borderColor: theme.colors.border },
          ]}
        >
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const selected = section === id;

            return (
              <TouchableOpacity
                key={id}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                accessibilityLabel={label}
                onPress={() => setSection(id)}
                activeOpacity={0.75}
                style={[
                  styles.segmentButton,
                  selected && {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
              >
                <Icon size={14} color={selected ? theme.colors.primary : theme.colors.textMuted} />
                <Text
                  variant="caption"
                  weight={selected ? '700' : '500'}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={{ color: selected ? theme.colors.textPrimary : theme.colors.textMuted }}
                >
                  {label}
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
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { marginBottom: 10 },
  segment: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  segmentButton: {
    flex: 1,
    minWidth: 0,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    gap: 4,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  content: { flex: 1 },
});
