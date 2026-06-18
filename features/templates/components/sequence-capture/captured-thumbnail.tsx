import React, { useEffect, useState } from 'react';
import { sequenceStorage } from '../../infrastructure/sequence-storage';
import { CheckCircle2, Image as ImageIcon } from 'lucide-react';

interface CapturedThumbnailProps {
  photoId: number | undefined;
  className?: string;
}

export function CapturedThumbnail({ photoId, className = "" }: CapturedThumbnailProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);

  useEffect(() => {
    let url: string | null = null;
    let isMounted = true;

    if (photoId !== undefined) {
      sequenceStorage.getCapturedPhoto(photoId).then((blob: Blob | undefined) => {
        if (blob && isMounted) {
          url = URL.createObjectURL(blob);
          setBlobUrl(url);
        }
      });
    } else {
      setBlobUrl(null);
    }

    return () => {
      isMounted = false;
      if (url) {
        URL.revokeObjectURL(url);
      }
    };
  }, [photoId]);

  if (!photoId || !blobUrl) {
    return (
      <div className={`bg-gray-800 border border-gray-700 border-dashed rounded-lg flex items-center justify-center ${className}`}>
        <ImageIcon className="w-4 h-4 text-gray-600" />
      </div>
    );
  }

  return (
    <div className={`relative rounded-lg overflow-hidden border border-gray-700 ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={blobUrl} alt="Captured slot" className="w-full h-full object-cover scale-x-[-1]" />
      <div className="absolute bottom-1 right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center border border-black shadow-sm">
        <CheckCircle2 className="w-3 h-3 text-white" />
      </div>
    </div>
  );
}
