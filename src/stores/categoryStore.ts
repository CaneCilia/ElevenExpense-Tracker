import { create } from 'zustand';
import { Category } from '@/types';
import { categoryRepository } from '@/db/repositories/categoryRepository';

interface CategoryState {
  categories: Category[];
  isLoading: boolean;
  error: string | null;

  fetchCategories: (transactionType?: 'expense' | 'income') => Promise<void>;
  addCategory: (category: Omit<Category, 'id' | 'isDefault' | 'isArchived'>) => Promise<Category>;
  getCategoryById: (id: string) => Category | undefined;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,
  error: null,

  fetchCategories: async (transactionType?: 'expense' | 'income') => {
    set({ isLoading: true, error: null });
    try {
      const list = await categoryRepository.getAll(transactionType);
      set({ categories: list, isLoading: false });
    } catch (err: any) {
      set({ error: err?.message || 'Failed to load categories', isLoading: false });
    }
  },

  addCategory: async (data) => {
    const id = `cat_${Date.now()}`;
    const newCategory: Category = {
      ...data,
      id,
      isDefault: false,
      isArchived: false,
      sortOrder: get().categories.length + 1,
    };
    await categoryRepository.create(newCategory);
    await get().fetchCategories();
    return newCategory;
  },

  getCategoryById: (id: string) => {
    return get().categories.find((c) => c.id === id);
  },
}));
