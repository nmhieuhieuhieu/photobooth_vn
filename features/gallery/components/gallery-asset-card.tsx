import React, { useEffect, useState } from 'react';
import { GalleryAssetRecord } from '../../templates/infrastructure/database';
import { useGalleryStore } from '../hooks/use-gallery-store';
import { CheckCircle2, Eye, Share2, Mail, Download } from 'lucide-react';

function formatDateTime(value: number) {
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

interface GalleryAssetCardProps {
  asset: GalleryAssetRecord;
}

export function GalleryAssetCard({ asset }: GalleryAssetCardProps) {
  const store = useGalleryStore();
  const isSelected = store.selectedAssetIds.includes(asset.id);
  
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    if (asset.thumbnailBlob) {
      url = URL.createObjectURL(asset.thumbnailBlob);
      setThumbnailUrl(url);
    } else if (asset.blob) {
      url = URL.createObjectURL(asset.blob);
      setThumbnailUrl(url);
    }

    return () => {
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [asset.thumbnailBlob, asset.blob]);

  const toggleSelect = (e: React.MouseEvent) => {
    e.stopPropagation();
    store.toggleAsset(asset.id);
  };

  const handleCardClick = () => {
    store.setActiveAsset(asset.id);
  };

  // Determine badges
  const isPrinted = asset.printCount > 0;
  const isEmailed = asset.emailSentCount > 0;

  return (
    <div 
      className={`relative group rounded-2xl border transition-all cursor-pointer overflow-hidden ${
        isSelected ? 'border-purple-500 shadow-md ring-1 ring-purple-500' : 'border-gray-200 hover:border-purple-300 hover:shadow-sm'
      }`}
      onClick={handleCardClick}
    >
      {/* Thumbnail */}
      <div className="aspect-[3/4] bg-gray-100 relative overflow-hidden">
        {thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumbnailUrl} alt={asset.filename} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-gray-400">Loading...</div>
        )}
        
        {/* Selection Checkbox */}
        <div 
          className={`absolute top-3 right-3 w-6 h-6 rounded-full border-2 flex items-center justify-center z-10 transition-colors ${
            isSelected ? 'bg-purple-600 border-purple-600' : 'bg-white/50 border-white hover:bg-white'
          }`}
          onClick={toggleSelect}
        >
          {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
        </div>
      </div>

      {/* Info */}
      <div className="p-4 bg-white">
        <div className="flex items-start justify-between mb-2">
          <div>
            <div className="text-xs font-semibold text-gray-900">
              {formatDateTime(asset.createdAt)}
            </div>
            <div className="text-xs text-gray-500 truncate max-w-[150px]" title={asset.filename}>
              {asset.filename}
            </div>
          </div>
          
          <div className="flex flex-col gap-1 items-end">
            {isPrinted ? (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-green-100 text-green-700">Đã in</span>
            ) : (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-yellow-100 text-yellow-700">Chưa in</span>
            )}
            {isEmailed && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-100 text-blue-700">Đã gửi email</span>
            )}
          </div>
        </div>

        {/* Hover Actions */}
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
          <button className="text-gray-400 hover:text-purple-600 transition-colors" title="Xem" onClick={(e) => { e.stopPropagation(); store.setActiveAsset(asset.id); }}>
            <Eye className="w-4 h-4" />
          </button>
          <button className="text-gray-400 hover:text-purple-600 transition-colors" title="Chia sẻ" onClick={(e) => { e.stopPropagation(); store.setActiveAsset(asset.id); }}>
            <Share2 className="w-4 h-4" />
          </button>
          <button className="text-gray-400 hover:text-purple-600 transition-colors" title="Gửi Email" onClick={(e) => { e.stopPropagation(); store.setActiveAsset(asset.id); }}>
            <Mail className="w-4 h-4" />
          </button>
          <button className="text-gray-400 hover:text-purple-600 transition-colors" title="Tải xuống">
             <Download className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
