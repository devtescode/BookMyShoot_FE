import { create } from 'zustand';

export interface GalleryFilterState {
  categorySlug: string | null;
  setCategory: (slug: string | null) => void;
}

export const useGalleryFilterStore = create<GalleryFilterState>()((set) => ({
  categorySlug: null,
  setCategory: (categorySlug) => set({ categorySlug }),
}));
