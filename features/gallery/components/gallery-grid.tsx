import React from 'react';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { GalleryAssetCard } from './gallery-asset-card';
import { useGalleryStore } from '../hooks/use-gallery-store';

interface GalleryGridProps {
  assets: GalleryAssetRecord[];
  isLoading: boolean;
}

export function GalleryGrid({ assets, isLoading }: GalleryGridProps) {
  const store = useGalleryStore();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        Đang tải thư viện...
      </div>
    );
  }

  if (assets.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-gray-500 border-2 border-dashed border-gray-200 rounded-3xl bg-gray-50/50">
        <p>Không tìm thấy ảnh nào.</p>
        <p className="text-sm">Hãy thử thay đổi bộ lọc hoặc chụp thêm ảnh mới.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 text-sm text-gray-500">
        Tổng cộng {assets.length} ảnh
        {store.selectedAssetIds.length > 0 && (
          <span className="ml-2 font-medium text-purple-600">
            (Đã chọn {store.selectedAssetIds.length})
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {assets.map((asset) => (
          <GalleryAssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </div>
  );
}
