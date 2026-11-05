import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Ledger: undefined;
  Planner: { section?: 'budgets' | 'lists' | 'wishlist' } | undefined;
  Reports: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  AddTransaction: {
    transactionId?: string;
    mode?: 'create' | 'edit';
    defaultType?: 'expense' | 'income';
  } | undefined;
  TransactionDetail: {
    transactionId: string;
  };
  CategoryManager: undefined;
  AccountManager: undefined;
  PurchaseListDetail: {
    listId: string;
  };
  CompletePurchase: {
    listId: string;
  };
  WishlistDetail: {
    itemId: string;
  };
  ConvertWishlist: {
    itemId: string;
  };
  OnlinePurchases: undefined;
  Subscriptions: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
