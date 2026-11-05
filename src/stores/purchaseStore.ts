import { create } from 'zustand';
import {
  PurchaseList,
  PurchaseListItem,
  PurchaseListStatus,
  PurchaseListWithStats,
  PurchasePriority,
  CompletePurchaseParams,
} from '@/types';
import { purchaseListRepository } from '@/db/repositories/purchaseListRepository';

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

interface PurchaseState {
  lists: PurchaseListWithStats[];
  activeList: PurchaseListWithStats | null;
  currentItems: PurchaseListItem[];
  filterStatus: PurchaseListStatus | 'all';
  isLoading: boolean;
  error: string | null;

  fetchLists: (status?: PurchaseListStatus) => Promise<void>;
  selectList: (id: string) => Promise<void>;
  createList: (data: { name: string; categoryId?: string; budgetMinor?: number }) => Promise<PurchaseList>;
  updateList: (
    id: string,
    updates: Partial<Pick<PurchaseList, 'name' | 'categoryId' | 'budgetMinor' | 'status' | 'completedAt'>>
  ) => Promise<void>;
  deleteList: (id: string) => Promise<void>;
  duplicateList: (id: string, newName?: string) => Promise<PurchaseList>;
  addItem: (data: {
    listId: string;
    name: string;
    quantity?: number;
    unit?: string;
    estimatedPriceMinor?: number;
    priority?: PurchasePriority;
    categoryId?: string;
    notes?: string;
  }) => Promise<void>;
  updateItem: (
    id: string,
    updates: Partial<Pick<PurchaseListItem, 'name' | 'quantity' | 'unit' | 'estimatedPriceMinor' | 'actualPriceMinor' | 'priority' | 'categoryId' | 'notes' | 'sortOrder'>>
  ) => Promise<void>;
  toggleItem: (id: string, isCompleted: boolean) => Promise<void>;
  deleteItem: (id: string) => Promise<void>;
  completePurchase: (params: CompletePurchaseParams) => Promise<{ transactionIds: string[] }>;
  setFilterStatus: (status: PurchaseListStatus | 'all') => void;
}

export const usePurchaseStore = create<PurchaseState>((set, get) => ({
  lists: [],
  activeList: null,
  currentItems: [],
  filterStatus: 'all',
  isLoading: false,
  error: null,

  fetchLists: async (status) => {
    set({ isLoading: true, error: null });
    try {
      const activeFilter = status !== undefined ? status : get().filterStatus === 'all' ? undefined : get().filterStatus;
      const targetFilter = activeFilter === 'all' ? undefined : activeFilter;
      const lists = await purchaseListRepository.getAll(targetFilter);
      set({ lists, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to fetch purchase lists', isLoading: false });
    }
  },

  selectList: async (id: string) => {
    set({ isLoading: true, error: null });
    try {
      const list = await purchaseListRepository.getById(id);
      const items = await purchaseListRepository.getItemsForList(id);
      set({ activeList: list, currentItems: items, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to select purchase list', isLoading: false });
    }
  },

  createList: async (data) => {
    const newList: Omit<PurchaseList, 'createdAt' | 'updatedAt'> = {
      id: generateId(),
      name: data.name.trim(),
      categoryId: data.categoryId,
      budgetMinor: data.budgetMinor || 0,
      status: 'active',
    };
    const created = await purchaseListRepository.createList(newList);
    await get().fetchLists();
    return created;
  },

  updateList: async (id, updates) => {
    await purchaseListRepository.updateList(id, updates);
    await get().fetchLists();
    if (get().activeList?.id === id) {
      await get().selectList(id);
    }
  },

  deleteList: async (id) => {
    await purchaseListRepository.deleteList(id);
    if (get().activeList?.id === id) {
      set({ activeList: null, currentItems: [] });
    }
    await get().fetchLists();
  },

  duplicateList: async (id, newName) => {
    const duplicated = await purchaseListRepository.duplicateList(id, newName);
    await get().fetchLists();
    return duplicated;
  },

  addItem: async (data) => {
    const newItem: Omit<PurchaseListItem, 'createdAt' | 'updatedAt'> = {
      id: generateId(),
      listId: data.listId,
      name: data.name.trim(),
      quantity: data.quantity ?? 1,
      unit: data.unit?.trim() || 'pcs',
      estimatedPriceMinor: data.estimatedPriceMinor || 0,
      priority: data.priority || 'important',
      categoryId: data.categoryId,
      notes: data.notes?.trim(),
      isCompleted: false,
      sortOrder: get().currentItems.length,
    };
    await purchaseListRepository.addItem(newItem);
    await get().selectList(data.listId);
    await get().fetchLists();
  },

  updateItem: async (id, updates) => {
    await purchaseListRepository.updateItem(id, updates);
    const active = get().activeList;
    if (active) {
      await get().selectList(active.id);
      await get().fetchLists();
    }
  },

  toggleItem: async (id, isCompleted) => {
    // Optimistic state update for instant UI feedback
    set((state) => ({
      currentItems: state.currentItems.map((item) =>
        item.id === id ? { ...item, isCompleted } : item
      ),
    }));

    await purchaseListRepository.toggleItemCompletion(id, isCompleted);
    const active = get().activeList;
    if (active) {
      const refreshedList = await purchaseListRepository.getById(active.id);
      set({ activeList: refreshedList });
      await get().fetchLists();
    }
  },

  deleteItem: async (id) => {
    await purchaseListRepository.deleteItem(id);
    const active = get().activeList;
    if (active) {
      await get().selectList(active.id);
      await get().fetchLists();
    }
  },

  completePurchase: async (params) => {
    const result = await purchaseListRepository.completePurchaseAndConvert(params);
    await get().selectList(params.listId);
    await get().fetchLists();
    return result;
  },

  setFilterStatus: (status) => {
    set({ filterStatus: status });
    get().fetchLists(status === 'all' ? undefined : status);
  },
}));
