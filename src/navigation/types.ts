import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Ledger: undefined;
  Reports: undefined;
  Planner: { section?: 'lists' | 'wishlist' } | undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  GetStarted: { fromSettings?: boolean } | undefined;
  MainTabs: NavigatorScreenParams<MainTabParamList>;
  Budgets: undefined;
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
