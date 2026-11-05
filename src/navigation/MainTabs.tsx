import React from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  LayoutDashboard,
  ReceiptText,
  PieChart,
  ShoppingBag,
  Settings,
} from 'lucide-react-native';
import { useTheme } from '@/theme';
import { MainTabParamList } from './types';
import {
  HomeScreen,
  LedgerScreen,
  PurchaseListsScreen,
  ReportsScreen,
  SettingsScreen,
} from '@/screens';

const Tab = createBottomTabNavigator<MainTabParamList>();

interface TabIconProps {
  focused: boolean;
  color: string;
  icon: React.ComponentType<{ size: number; color: string; strokeWidth?: number }>;
  activeBg: string;
}

const TabIconItem: React.FC<TabIconProps> = ({ focused, color, icon: IconComponent, activeBg }) => {
  return (
    <View
      style={[
        styles.iconPill,
        focused && [styles.iconPillActive, { backgroundColor: activeBg }],
      ]}
    >
      <IconComponent size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
    </View>
  );
};

export const MainTabs: React.FC = () => {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const bottomPadding = Math.max(insets.bottom, Platform.OS === 'ios' ? 16 : 8);
  const tabHeight = 56 + bottomPadding;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: tabHeight,
          paddingBottom: bottomPadding,
          paddingTop: 6,
          ...theme.shadows.sm,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          letterSpacing: 0.2,
          marginTop: 2,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, focused }) => (
            <TabIconItem
              focused={focused}
              color={color}
              icon={LayoutDashboard}
              activeBg={theme.colors.primarySubtle}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Ledger"
        component={LedgerScreen}
        options={{
          tabBarLabel: 'Ledger',
          tabBarIcon: ({ color, focused }) => (
            <TabIconItem
              focused={focused}
              color={color}
              icon={ReceiptText}
              activeBg={theme.colors.primarySubtle}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarLabel: 'Reports',
          tabBarIcon: ({ color, focused }) => (
            <TabIconItem
              focused={focused}
              color={color}
              icon={PieChart}
              activeBg={theme.colors.primarySubtle}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Planner"
        component={PurchaseListsScreen}
        options={{
          tabBarLabel: 'Planner',
          tabBarIcon: ({ color, focused }) => (
            <TabIconItem
              focused={focused}
              color={color}
              icon={ShoppingBag}
              activeBg={theme.colors.primarySubtle}
            />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, focused }) => (
            <TabIconItem
              focused={focused}
              color={color}
              icon={Settings}
              activeBg={theme.colors.primarySubtle}
            />
          ),
        }}
      />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconPill: {
    width: 44,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconPillActive: {
    transform: [{ scale: 1.02 }],
  },
});
