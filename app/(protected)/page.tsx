'use client';

import PhotoBooth from '@/components/photo-booth';

export default function Home() {
  return (
    <div className='min-h-[calc(100vh-64px)] w-full overflow-x-hidden bg-[radial-gradient(circle_at_top,_rgba(244,114,182,0.12),_transparent_30%),radial-gradient(circle_at_top_right,_rgba(168,85,247,0.10),_transparent_32%),linear-gradient(180deg,_#fff7fb_0%,_#fdf4ff_42%,_#ffffff_100%)] px-4 py-5 sm:px-6 sm:py-6 lg:px-8'>
      <div className='mx-auto w-full max-w-[1440px]'>
        <PhotoBooth />
      </div>
    </div>
  );
}
