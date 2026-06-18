import { create } from 'zustand';

export type GalleryState = {
  selectedAssetIds: string[];
  activeAssetId: string | null;

  searchQuery: string;
  statusFilter: string;
  typeFilter: string;
  dateFilter: string;
  sortOrder: string;

  isPreviewOpen: boolean;
  isPrinting: boolean;
  isSendingEmail: boolean;
  isCreatingShareLink: boolean;

  // Actions
  selectAsset: (id: string) => void;
  deselectAsset: (id: string) => void;
  toggleAsset: (id: string) => void;
  selectAll: (ids: string[]) => void;
  clearSelection: () => void;
  
  setActiveAsset: (id: string | null) => void;
  
  setSearchQuery: (query: string) => void;
  setStatusFilter: (filter: string) => void;
  setTypeFilter: (filter: string) => void;
  setDateFilter: (filter: string) => void;
  setSortOrder: (order: string) => void;

  setPreviewOpen: (isOpen: boolean) => void;
  setPrinting: (isPrinting: boolean) => void;
  setSendingEmail: (isSending: boolean) => void;
  setCreatingShareLink: (isCreating: boolean) => void;
};

export const useGalleryStore = create<GalleryState>((set) => ({
  selectedAssetIds: [],
  activeAssetId: null,

  searchQuery: '',
  statusFilter: 'all',
  typeFilter: 'all',
  dateFilter: 'all',
  sortOrder: 'newest',

  isPreviewOpen: false,
  isPrinting: false,
  isSendingEmail: false,
  isCreatingShareLink: false,

  selectAsset: (id) => set((state) => ({ 
    selectedAssetIds: state.selectedAssetIds.includes(id) ? state.selectedAssetIds : [...state.selectedAssetIds, id] 
  })),
  
  deselectAsset: (id) => set((state) => ({ 
    selectedAssetIds: state.selectedAssetIds.filter(assetId => assetId !== id) 
  })),

  toggleAsset: (id) => set((state) => ({
    selectedAssetIds: state.selectedAssetIds.includes(id)
      ? state.selectedAssetIds.filter(assetId => assetId !== id)
      : [...state.selectedAssetIds, id]
  })),

  selectAll: (ids) => set({ selectedAssetIds: ids }),
  
  clearSelection: () => set({ selectedAssetIds: [] }),
  
  setActiveAsset: (id) => set({ activeAssetId: id, isPreviewOpen: !!id }),

  setSearchQuery: (query) => set({ searchQuery: query }),
  setStatusFilter: (filter) => set({ statusFilter: filter }),
  setTypeFilter: (filter) => set({ typeFilter: filter }),
  setDateFilter: (filter) => set({ dateFilter: filter }),
  setSortOrder: (order) => set({ sortOrder: order }),

  setPreviewOpen: (isOpen) => set({ isPreviewOpen: isOpen }),
  setPrinting: (isPrinting) => set({ isPrinting }),
  setSendingEmail: (isSending) => set({ isSendingEmail: isSending }),
  setCreatingShareLink: (isCreating) => set({ isCreatingShareLink: isCreating }),
}));
