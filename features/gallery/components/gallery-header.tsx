import React from 'react';
import { useGalleryStore } from '../hooks/use-gallery-store';
import { Image as ImageIcon, ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function GalleryHeader() {
  const router = useRouter();

  return (
    <div className="mb-6">
      <Button 
        variant="ghost" 
        onClick={() => router.push('/')}
        className="text-gray-500 hover:text-purple-600 mb-4 -ml-4 px-4 h-8"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Quay lại buồng chụp
      </Button>
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-purple-100 flex items-center justify-center">
          <ImageIcon className="w-6 h-6 text-purple-600" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Thư viện ảnh</h1>
          <p className="text-gray-500 text-sm">Lưu trữ ảnh đã chụp, in ảnh và chia sẻ nhanh.</p>
        </div>
      </div>
    </div>
  );
}
