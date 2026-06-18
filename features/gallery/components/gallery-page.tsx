'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { GalleryHeader } from './gallery-header';
import { GalleryToolbar } from './gallery-toolbar';
import { GalleryGrid } from './gallery-grid';
import { GalleryPreviewPanel } from './gallery-preview-panel';
import { sequenceStorage } from '../../templates/infrastructure/sequence-storage';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { useGalleryStore } from '../hooks/use-gallery-store';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSession } from 'next-auth/react';
import { DexieGalleryRepository } from '../infrastructure/repository';

export function GalleryPage() {
  const store = useGalleryStore();
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const { data: session } = useSession();

  // Use Dexie live query to automatically re-render when assets change
  const assets = useLiveQuery(
    () => session?.user?.id ? DexieGalleryRepository.getAll(session.user.id) : [],
    [session?.user?.id]
  );

  // Filter and sort logic
  const filteredAssets = useMemo(() => {
    if (!assets) return [];
    
    return assets.filter(asset => {
      // Status Filter
      if (store.statusFilter === 'unprinted' && asset.printCount > 0) return false;
      if (store.statusFilter === 'printed' && asset.printCount === 0) return false;
      if (store.statusFilter === 'emailed' && asset.emailSentCount === 0) return false;
      
      // Search
      if (store.searchQuery) {
        const query = store.searchQuery.toLowerCase();
        const matchName = asset.filename.toLowerCase().includes(query);
        const matchSession = asset.sessionId.toLowerCase().includes(query);
        if (!matchName && !matchSession) return false;
      }
      
      // Date Filter
      if (store.dateFilter !== 'all') {
        const now = Date.now();
        const diff = now - asset.createdAt;
        const days = diff / (1000 * 60 * 60 * 24);
        
        if (store.dateFilter === 'today' && days > 1) return false;
        if (store.dateFilter === '7days' && days > 7) return false;
        if (store.dateFilter === '30days' && days > 30) return false;
      }
      
      return true;
    }).sort((a, b) => {
      if (store.sortOrder === 'newest') return b.createdAt - a.createdAt;
      if (store.sortOrder === 'oldest') return a.createdAt - b.createdAt;
      if (store.sortOrder === 'filename') return a.filename.localeCompare(b.filename);
      return 0;
    });
  }, [assets, store.statusFilter, store.searchQuery, store.dateFilter, store.sortOrder]);

  const handleDeleteSelected = async () => {
    if (store.selectedAssetIds.length === 0) return;
    
    const confirmDelete = window.confirm(`Bạn có chắc chắn muốn xóa ${store.selectedAssetIds.length} ảnh này không? Hành động này không thể hoàn tác.`);
    if (!confirmDelete) return;

    try {
      // Delete from Dexie
      if (session?.user?.id) {
         for (const id of store.selectedAssetIds) {
            await DexieGalleryRepository.delete(id, session.user.id);
         }
      }
      
      // Clear selection
      if (store.activeAssetId && store.selectedAssetIds.includes(store.activeAssetId)) {
        store.setActiveAsset(null);
      }
      store.clearSelection();
    } catch (error) {
      console.error("Lỗi khi xóa ảnh:", error);
      alert("Đã xảy ra lỗi khi xóa ảnh.");
    }
  };

  const hasSelection = store.selectedAssetIds.length > 0;
  const showPreviewPanel = !!store.activeAssetId || hasSelection;

  if (!isClient) return null; // Hydration fix

  return (
    <div className="flex w-full h-[calc(100vh-80px)] mt-4 max-w-[1600px] mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
      
      {/* Left Column: Gallery Grid */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all ${showPreviewPanel ? 'lg:w-[70%]' : 'w-full'}`}>
        <div className="p-8 pb-4 shrink-0">
          <GalleryHeader />
          <GalleryToolbar />
        </div>
        
        <div className="flex-1 overflow-y-auto px-8 pb-8 custom-scrollbar relative">
          <GalleryGrid assets={filteredAssets} isLoading={assets === undefined} />
        </div>

        {/* Bulk Action Bar - Fixed at bottom of left column when items selected */}
        {hasSelection && (
          <div className="shrink-0 bg-purple-50 border-t border-purple-100 p-4 flex items-center justify-between px-8 z-10">
            <div className="flex items-center gap-4">
               <span className="font-semibold text-purple-900">{store.selectedAssetIds.length} ảnh đang chọn</span>
               <Button variant="outline" size="sm" className="bg-white" onClick={store.clearSelection}>
                 Bỏ chọn
               </Button>
            </div>
            <div className="flex gap-2">
               <Button variant="destructive" size="sm" onClick={handleDeleteSelected}>
                 <Trash2 className="w-4 h-4 mr-2" /> Xóa ảnh
               </Button>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Preview & Actions Panel */}
      {showPreviewPanel && (
        <div className="w-[380px] shrink-0 border-l border-gray-100 hidden lg:block">
           <GalleryPreviewPanel assets={assets || []} />
        </div>
      )}

      {/* Mobile Drawer/BottomSheet logic could be added here if needed */}
    </div>
  );
}
