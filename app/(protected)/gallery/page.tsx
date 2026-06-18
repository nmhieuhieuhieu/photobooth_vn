import React from 'react';
import { GalleryPage } from '@/features/gallery/components/gallery-page';

export const metadata = {
  title: 'Thư viện ảnh',
};

export default function Page() {
  return (
    <div className="min-h-screen bg-[#fcfaff]">
       <GalleryPage />
    </div>
  );
}
