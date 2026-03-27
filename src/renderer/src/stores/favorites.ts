import { defineStore } from 'pinia';
import { ref, watch } from 'vue';

export interface FavoriteItem {
  path: string;
  title: string;
  icon?: string;
  componentKey?: string;
}

const STORAGE_KEY = 'favorites_menus';

const loadFromStorage = (): FavoriteItem[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FavoriteItem[]) : [];
  } catch {
    return [];
  }
};

const saveToStorage = (items: FavoriteItem[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
};

export const useFavoritesStore = defineStore('favorites', () => {
  const favoriteMenus = ref<FavoriteItem[]>(loadFromStorage());

  watch(
    favoriteMenus,
    (newVal) => saveToStorage(newVal),
    { deep: true }
  );

  const isFavorite = (path: string): boolean => {
    return favoriteMenus.value.some(item => item.path === path);
  };

  const addFavorite = (item: FavoriteItem) => {
    if (!isFavorite(item.path)) {
      favoriteMenus.value.push({ ...item });
    }
  };

  const removeFavorite = (path: string) => {
    favoriteMenus.value = favoriteMenus.value.filter(item => item.path !== path);
  };

  const toggleFavorite = (item: FavoriteItem) => {
    if (isFavorite(item.path)) {
      removeFavorite(item.path);
    } else {
      addFavorite(item);
    }
  };

  const reorder = (newList: FavoriteItem[]) => {
    favoriteMenus.value = [...newList];
  };

  return {
    favoriteMenus,
    isFavorite,
    addFavorite,
    removeFavorite,
    toggleFavorite,
    reorder,
  };
});
