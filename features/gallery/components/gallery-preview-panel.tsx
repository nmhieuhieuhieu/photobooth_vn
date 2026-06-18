'use client';

import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { useGalleryStore } from '../hooks/use-gallery-store';
import { PrintPanel } from './print-panel';
import { EmailSharePanel } from './email-share-panel';
import { QrSharePanel } from './qr-share-panel';

interface GalleryPreviewPanelProps {
  assets: GalleryAssetRecord[];
}

function formatDateTime(value: number) {
  return new Intl.DateTimeFormat('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(value));
}

export function GalleryPreviewPanel({ assets }: GalleryPreviewPanelProps) {
  const store = useGalleryStore();
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  const isBulkMode = store.selectedAssetIds.length > 1 && !store.activeAssetId;
  const activeAsset = store.activeAssetId ? assets.find((asset) => asset.id === store.activeAssetId) : null;
  const targetAssets = isBulkMode
    ? assets.filter((asset) => store.selectedAssetIds.includes(asset.id))
    : activeAsset
      ? [activeAsset]
      : [];

  useEffect(() => {
    let url: string | null = null;

    if (activeAsset?.blob) {
      url = URL.createObjectURL(activeAsset.blob);
      setBlobUrl(url);
    } else {
      setBlobUrl(null);
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [activeAsset]);

  if (!store.isPreviewOpen && store.selectedAssetIds.length === 0 && !store.activeAssetId) {
    return null;
  }

  const navigateAsset = (direction: 'prev' | 'next') => {
    if (!activeAsset) {
      return;
    }

    const currentIndex = assets.findIndex((asset) => asset.id === activeAsset.id);
    if (currentIndex === -1) {
      return;
    }

    let nextIndex = direction === 'prev' ? currentIndex - 1 : currentIndex + 1;
    if (nextIndex < 0) {
      nextIndex = assets.length - 1;
    }
    if (nextIndex >= assets.length) {
      nextIndex = 0;
    }

    store.setActiveAsset(assets[nextIndex].id);
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto border-l border-gray-200 bg-white custom-scrollbar">
      <div className="flex items-center justify-between border-b border-gray-100 p-4 shrink-0">
        <h2 className="font-semibold text-gray-900">
          {isBulkMode ? `Dang xu ly ${targetAssets.length} anh` : 'Xem truoc'}
        </h2>
        <button
          onClick={() => {
            store.setActiveAsset(null);
            store.clearSelection();
            store.setPreviewOpen(false);
          }}
          className="p-1 text-gray-400 hover:text-gray-600"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {!isBulkMode && activeAsset && (
        <div className="flex shrink-0 flex-col items-center p-4">
          <div className="relative flex aspect-[3/4] w-full max-w-[280px] items-center justify-center overflow-hidden rounded-xl border border-gray-200 bg-gray-50 shadow-sm">
            {blobUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={blobUrl} alt={activeAsset.filename} className="max-h-full max-w-full object-contain" />
            ) : (
              <div className="text-gray-400">Loading...</div>
            )}

            <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-2 opacity-0 transition-opacity hover:opacity-100">
              <button
                onClick={() => navigateAsset('prev')}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md hover:bg-white"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={() => navigateAsset('next')}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-gray-700 shadow-md hover:bg-white"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <button className="absolute bottom-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition-colors hover:bg-black/70">
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex items-center gap-2 text-xs text-gray-500">
            <span>
              {assets.findIndex((asset) => asset.id === activeAsset.id) + 1} / {assets.length}
            </span>
          </div>
        </div>
      )}

      {isBulkMode && (
        <div className="flex shrink-0 flex-col items-center justify-center p-8 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 text-purple-600">
            <span className="text-2xl font-bold">{targetAssets.length}</span>
          </div>
          <p className="text-sm text-gray-600">
            Ban dang chon nhieu anh. Cac hanh dong ben duoi se duoc ap dung cho toan bo anh da chon.
          </p>
        </div>
      )}

      {!isBulkMode && activeAsset && (
        <div className="grid grid-cols-2 gap-y-2 border-t border-gray-100 px-6 py-4 text-xs shrink-0">
          <div className="text-gray-500">Thoi gian chup</div>
          <div className="text-right font-medium text-gray-900">{formatDateTime(activeAsset.capturedAt)}</div>

          <div className="text-gray-500">Kich thuoc</div>
          <div className="text-right font-medium text-gray-900">
            {activeAsset.width} x {activeAsset.height} px
          </div>

          <div className="text-gray-500">Dung luong</div>
          <div className="text-right font-medium text-gray-900">
            {(activeAsset.sizeBytes / 1024 / 1024).toFixed(2)} MB
          </div>

          <div className="text-gray-500">Loai anh</div>
          <div className="text-right font-medium capitalize text-gray-900">{activeAsset.type}</div>
        </div>
      )}

      <div className="flex-1 space-y-4 px-4 pb-8 shrink-0">
        <PrintPanel assets={targetAssets} />
        <div className="relative group">
           <div className="absolute inset-0 bg-white/60 z-10 flex flex-col items-center justify-center text-center p-4 backdrop-blur-[1px] rounded-2xl border border-gray-100">
              <span className="text-xs font-semibold bg-gray-100 text-gray-600 px-2 py-1 rounded-full mb-1">Coming Soon</span>
              <span className="text-[11px] text-gray-500 font-medium">Cần kết nối Server để dùng tính năng này</span>
           </div>
           <div className="opacity-40 pointer-events-none space-y-4">
              <EmailSharePanel assets={targetAssets} />
              <QrSharePanel assets={targetAssets} />
           </div>
        </div>
      </div>
    </div>
  );
}
