import { create } from 'zustand';
import {
  WishlistItem,
  WishlistStatus,
  WishlistPriority,
  WishlistInsights,
  ConvertWishlistToExpenseParams,
} from '@/types';
import { wishlistRepository } from '@/db/repositories/wishlistRepository';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

interface WishlistState {
  items: WishlistItem[];
  activeItem: WishlistItem | null;
  insights: WishlistInsights | null;
  filterStatus: WishlistStatus | 'all';
  filterPriority: WishlistPriority | 'all';
  searchQuery: string;
  isLoading: boolean;
  error: string | null;

  fetchWishlist: () => Promise<void>;
  fetchInsights: () => Promise<void>;
  selectItem: (id: string) => Promise<void>;
  createItem: (data: {
    name: string;
    description?: string;
    estimatedPriceMinor: number;
    savedAmountMinor?: number;
    priority?: WishlistPriority;
    targetDate?: string;
    categoryId?: string;
    productUrl?: string;
  }) => Promise<WishlistItem>;
  updateItem: (
    id: string,
    updates: Partial<Pick<WishlistItem, 'name' | 'description' | 'estimatedPriceMinor' | 'savedAmountMinor' | 'priority' | 'targetDate' | 'categoryId' | 'productUrl' | 'status'>>
  ) => Promise<void>;
  allocateSavings: (id: string, amountToAddMinor: number) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  convertWishlistToExpense: (params: ConvertWishlistToExpenseParams) => Promise<{ transactionId: string }>;
  setFilterStatus: (status: WishlistStatus | 'all') => void;
  setFilterPriority: (priority: WishlistPriority | 'all') => void;
  setSearchQuery: (query: string) => void;
}

export const useWishlistStore = create<WishlistState>((set, get) => ({
  items: [],
  activeItem: null,
  insights: null,
  filterStatus: 'active',
  filterPriority: 'all',
  searchQuery: '',
  isLoading: false,
  error: null,

  fetchWishlist: async () => {
    set({ isLoading: true, error: null });
    try {
      const status: WishlistStatus | undefined =
        get().filterStatus === 'all' ? undefined : (get().filterStatus as WishlistStatus);
      const priority: WishlistPriority | undefined =
        get().filterPriority === 'all' ? undefined : (get().filterPriority as WishlistPriority);
      const items = await wishlistRepository.getAll(status, priority);
      const insights = await wishlistRepository.getInsights();
      set({ items, insights, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch wishlist', isLoading: false });
    }
  },

  fetchInsights: async () => {
    try {
      const insights = await wishlistRepository.getInsights();
      set({ insights });
    } catch (err: any) {
      // Non-fatal
    }
  },

  selectItem: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const item = await wishlistRepository.getById(id);
      set({ activeItem: item, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to select item', isLoading: false });
    }
  },

  createItem: async (data) => {
    const newItem: Omit<WishlistItem, 'createdAt' | 'updatedAt'> = {
      id: generateId(),
      name: data.name.trim(),
      description: data.description?.trim(),
      estimatedPriceMinor: data.estimatedPriceMinor,
      savedAmountMinor: data.savedAmountMinor || 0,
      priority: data.priority || 'important',
      targetDate: data.targetDate,
      categoryId: data.categoryId,
      productUrl: data.productUrl?.trim(),
      status: 'active',
    };

    const created = await wishlistRepository.create(newItem);
    await get().fetchWishlist();
    return created;
  },

  updateItem: async (id, updates) => {
    await wishlistRepository.update(id, updates);
    await get().fetchWishlist();
    if (get().activeItem?.id === id) {
      await get().selectItem(id);
    }
  },

  allocateSavings: async (id, amountToAddMinor) => {
    await wishlistRepository.allocateSavings(id, amountToAddMinor);
    await get().fetchWishlist();
    if (get().activeItem?.id === id) {
      await get().selectItem(id);
    }
  },

  deleteItem: async (id) => {
    await wishlistRepository.delete(id);
    if (get().activeItem?.id === id) {
      set({ activeItem: null });
    }
    await get().fetchWishlist();
  },

  convertWishlistToExpense: async (params) => {
    const result = await wishlistRepository.convertWishlistToExpense(params);
    await get().fetchWishlist();
    if (get().activeItem?.id === params.itemId) {
      await get().selectItem(params.itemId);
    }
    return result;
  },

  setFilterStatus: (status) => {
    set({ filterStatus: status });
    get().fetchWishlist();
  },

  setFilterPriority: (priority) => {
    set({ filterPriority: priority });
    get().fetchWishlist();
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query });
  },
}));
