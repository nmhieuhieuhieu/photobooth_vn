'use client';

import { useState, useCallback, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2, Download, ExternalLink } from 'lucide-react';
import { useLanguage } from '@/hooks/use-language';
import { useLiveQuery } from 'dexie-react-hooks';
import { DexieGalleryRepository } from '@/features/gallery/infrastructure/repository';
import { GalleryAssetRecord } from '@/features/templates/infrastructure/database';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

function GalleryItem({ asset, onDelete }: { asset: GalleryAssetRecord, onDelete: (id: string) => void }) {
  const { t } = useLanguage();
  const [objectUrl, setObjectUrl] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(asset.blob);
    setObjectUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [asset.blob]);

  const handleDownload = useCallback(() => {
    setIsDownloading(true);
    try {
      const link = document.createElement('a');
      link.download = asset.filename || `photobooth-${asset.createdAt}.png`;
      link.href = objectUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } finally {
      setIsDownloading(false);
    }
  }, [asset.filename, asset.createdAt, objectUrl]);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <div className='shadow-sm cursor-pointer group relative aspect-[3/4] rounded-lg overflow-hidden border border-gray-200 bg-white'>
          {objectUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={objectUrl}
              alt={`Photo taken at ${new Date(asset.createdAt).toLocaleString()}`}
              className='w-full h-full object-cover transition-transform group-hover:scale-105'
            />
          ) : (
             <div className="w-full h-full bg-gray-100 animate-pulse" />
          )}
          <div className='absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center'>
            <Button variant='secondary' size='sm' className='rounded-full'>
              {t.view}
            </Button>
          </div>
        </div>
      </DialogTrigger>
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{new Date(asset.createdAt).toLocaleString()}</DialogTitle>
        </DialogHeader>
        <div className='flex flex-col items-center gap-4'>
          {objectUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={objectUrl}
              alt={new Date(asset.createdAt).toLocaleString()}
              className='max-h-[60vh] object-contain rounded-lg border border-gray-100 shadow-sm'
            />
          ) : (
            <div className="w-full h-[300px] bg-gray-100 animate-pulse rounded-lg" />
          )}
          <div className='flex gap-2 w-full justify-center'>
            <Button
              variant='outline'
              onClick={handleDownload}
              disabled={isDownloading || !objectUrl}>
              <Download className='h-4 w-4 mr-2' />
              {isDownloading ? t.downloading : t.download}
            </Button>
            <Button variant='destructive' onClick={() => onDelete(asset.id)}>
              <Trash2 className='h-4 w-4 mr-2' />
              {t.delete}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function PhotoGallery() {
  const { t } = useLanguage();
  const { data: session } = useSession();
  const router = useRouter();

  const assets = useLiveQuery(
    () => session?.user?.id ? DexieGalleryRepository.getAll(session.user.id) : [],
    [session?.user?.id]
  );

  const handleDelete = useCallback(async (id: string) => {
    if (session?.user?.id) {
       await DexieGalleryRepository.delete(id, session.user.id);
    }
  }, [session?.user?.id]);

  if (!assets) {
     return <div className="p-8 flex justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-fuchsia-600"></div></div>;
  }

  return (
    <div className='space-y-4'>
      <div className="flex justify-between items-center mb-2 px-1">
         <h3 className="font-semibold text-gray-800">Ảnh gần đây</h3>
         <Button variant="ghost" className="text-fuchsia-600 hover:text-fuchsia-700 hover:bg-fuchsia-50 text-sm font-medium px-3 h-8" onClick={() => router.push('/gallery')}>
            Mở thư viện toàn màn hình <ExternalLink className="w-4 h-4 ml-2" />
         </Button>
      </div>

      {assets.length === 0 ? (
        <div className='text-center p-8 bg-gray-50 rounded-xl border border-dashed border-gray-200'>
          <p className='text-gray-500 mb-4'>{t.galleryEmpty}</p>
          <Button variant="outline" onClick={() => router.push('/gallery')}>
             Đi tới Thư viện <ExternalLink className="w-4 h-4 ml-2" />
          </Button>
        </div>
      ) : (
        <div className='grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 max-h-[60vh] overflow-y-auto pr-2 custom-scrollbar'>
          {assets.map((asset) => (
             <GalleryItem key={asset.id} asset={asset} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
