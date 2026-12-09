import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Home: undefined;
  Reports: undefined;
  FinancePlanner: { section?: 'ledger' | 'shopping' | 'wishlist' } | undefined;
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
