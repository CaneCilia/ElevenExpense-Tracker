import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '@/theme';
import { RootStackParamList } from './types';
import { MainTabs } from './MainTabs';
import {
  AddTransactionScreen,
  TransactionDetailScreen,
  CategoryManagerScreen,
  AccountManagerScreen,
  PurchaseListDetailScreen,
  CompletePurchaseScreen,
  WishlistDetailScreen,
  ConvertWishlistScreen,
  OnlinePurchasesScreen,
  SubscriptionsScreen,
  BudgetsScreen,
  GetStartedScreen,
} from '@/screens';
import { useSettingsStore } from '@/stores/settingsStore';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { theme, isDark } = useTheme();
  const hasOnboarded = useSettingsStore((state) => state.hasOnboarded);

  return (
    <NavigationContainer
      theme={{
        dark: isDark,
        colors: {
          primary: theme.colors.primary,
          background: theme.colors.background,
          card: theme.colors.surface,
          text: theme.colors.textPrimary,
          border: theme.colors.borderSubtle,
          notification: theme.colors.expense,
        },
        fonts: {
          regular: { fontFamily: 'System', fontWeight: '400' },
          medium: { fontFamily: 'System', fontWeight: '500' },
          bold: { fontFamily: 'System', fontWeight: '700' },
          heavy: { fontFamily: 'System', fontWeight: '900' },
        },
      }}
    >
      <Stack.Navigator
        initialRouteName={hasOnboarded ? 'MainTabs' : 'GetStarted'}
        screenOptions={{
          headerStyle: {
            backgroundColor: theme.colors.surface,
          },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: {
            fontWeight: '600',
            fontSize: 17,
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      >
        <Stack.Screen
          name="GetStarted"
          component={GetStartedScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="MainTabs"
          component={MainTabs}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="Budgets"
          component={BudgetsScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="AddTransaction"
          component={AddTransactionScreen}
          options={{
            presentation: 'modal',
            title: 'Add Transaction',
          }}
        />
        <Stack.Screen
          name="TransactionDetail"
          component={TransactionDetailScreen}
          options={{
            title: 'Transaction Details',
          }}
        />
        <Stack.Screen
          name="CategoryManager"
          component={CategoryManagerScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="AccountManager"
          component={AccountManagerScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="PurchaseListDetail"
          component={PurchaseListDetailScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="CompletePurchase"
          component={CompletePurchaseScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="WishlistDetail"
          component={WishlistDetailScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="ConvertWishlist"
          component={ConvertWishlistScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="OnlinePurchases"
          component={OnlinePurchasesScreen}
          options={{
            headerShown: false,
          }}
        />
        <Stack.Screen
          name="Subscriptions"
          component={SubscriptionsScreen}
          options={{
            headerShown: false,
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
