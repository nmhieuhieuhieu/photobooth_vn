import React, { useEffect, useState, useRef } from 'react';
import { useSession } from 'next-auth/react';
import { sequenceStorage } from '../../infrastructure/sequence-storage';
import { DexieGalleryRepository } from '@/features/gallery/infrastructure/repository';
import { Template } from '../../domain/template.types';
import { SequenceReviewItem } from '../../hooks/use-capture-sequence-controller';
import { useFabricStickers } from '@/hooks/use-fabric-stickers';
import { StickerSelector } from '@/components/sticker-selector';
import { BackgroundFrameSelector } from '@/components/background-frame-selector';
import { Button } from '@/components/ui/button';
import { Save, RefreshCw, Trash2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface SequenceReviewContainerProps {
  controller: any;
  templates: Template[];
  onComplete: () => void;
  onCancel: () => void;
}

export function SequenceReviewContainer({ controller, templates, onComplete, onCancel }: SequenceReviewContainerProps) {
  const { data: session } = useSession();
  const fabricStickers = useFabricStickers();
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [draftUrls, setDraftUrls] = useState<Record<string, string>>({});
  const [isSwitching, setIsSwitching] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveProgress, setSaveProgress] = useState({ current: 0, total: 0 });
  
  const prevActiveItemIdRef = useRef<string | null>(null);
  const switchingRef = useRef(false);
  const savingRef = useRef(false);

  const activeItem = controller.reviewItems.find((i: SequenceReviewItem) => i.id === activeItemId);
  const validItems = controller.reviewItems.filter((i: SequenceReviewItem) => i.status !== 'REMOVED');

  // Load draft blobs into object URLs
  useEffect(() => {
    const loadDrafts = async () => {
      const urls: Record<string, string> = { ...draftUrls };
      let changed = false;
      
      for (const item of controller.reviewItems) {
        if (!urls[item.renderedAssetId] && item.status !== 'REMOVED') {
          const draft = await sequenceStorage.db.sequenceDraftAssets.get(item.renderedAssetId);
          if (draft && draft.blob) {
            urls[item.renderedAssetId] = URL.createObjectURL(draft.blob);
            changed = true;
          }
        }
      }
      
      if (changed) {
        setDraftUrls(urls);
      }
    };
    
    loadDrafts();
  }, [controller.reviewItems]);

  const draftUrlsRef = useRef<Record<string, string>>({});
  useEffect(() => {
    draftUrlsRef.current = draftUrls;
  }, [draftUrls]);

  // Cleanup object URLs and Fabric on unmount
  useEffect(() => {
    return () => {
      Object.values(draftUrlsRef.current).forEach(url => URL.revokeObjectURL(url));
      fabricStickers.cleanup();
    };
  }, [fabricStickers]);

  // Initialize active item if null
  useEffect(() => {
    if (!activeItemId && validItems.length > 0) {
      setActiveItemId(validItems[0].id);
    }
  }, [activeItemId, validItems]);

  // Handle switching items
  useEffect(() => {
    const handleSwitch = async () => {
      if (switchingRef.current || !activeItemId) return;
      
      // Don't run switch if it's the same item we just processed
      if (prevActiveItemIdRef.current === activeItemId) return;

      switchingRef.current = true;
      setIsSwitching(true);

      try {
        // 1. Save previous state
        if (prevActiveItemIdRef.current) {
          const prevState = fabricStickers.exportState();
          if (prevState) {
            controller.updateReviewItem(prevActiveItemIdRef.current, prevState);
          }
        }
        
        prevActiveItemIdRef.current = activeItemId;

        // 2. Load new state
        if (activeItem) {
          const bgUrl = draftUrls[activeItem.renderedAssetId];
          
          // Ensure canvas is ready
          fabricStickers.initializeFabricCanvas('preview');

          // Wait a bit for fabric canvas to initialize if it just mounted
          if (!fabricStickers.isFabricReady) return;

          if (activeItem.fabricJson) {
            await fabricStickers.loadState(activeItem);
          } else if (bgUrl) {
            fabricStickers.clearAllStickers();
            fabricStickers.setBackgroundImage(bgUrl);
          }
        }
      } finally {
        switchingRef.current = false;
        setIsSwitching(false);
      }
    };

    handleSwitch();
  }, [activeItemId, activeItem, fabricStickers.isFabricReady, draftUrls]);

  const handleSaveAll = async () => {
    if (savingRef.current || isSaving) return;

    if (!session?.user?.id) {
       toast({ title: 'Lỗi', description: 'Vui lòng đăng nhập', variant: 'destructive' });
       return;
    }
    if (validItems.length === 0) {
       toast({ title: 'Lỗi', description: 'Không có ảnh nào để lưu', variant: 'destructive' });
       return;
    }

    savingRef.current = true;
    setIsSaving(true);
    setSaveProgress({ current: 0, total: validItems.length });

    try {
      // 1. Save current active item's state first
      if (activeItemId) {
        const currentState = fabricStickers.exportState();
        if (currentState) {
          controller.updateReviewItem(activeItemId, currentState);
        }
      }

      // Update local ref to use the latest items
      const latestItems = controller.reviewItems.filter((i: SequenceReviewItem) => i.status !== 'REMOVED');

      // Giai đoạn 1: Export toàn bộ ảnh ra Blob (ngoài transaction Dexie)
      const finalAssetsToSave: any[] = [];
      let processedCount = 0;

      for (const item of latestItems) {
        let finalBlob: Blob | null = null;

        if (item.id === activeItemId && fabricStickers.isFabricReady) {
           finalBlob = await fabricStickers.exportCanvasAsBlob();
        } else if (item.fabricJson) {
           await fabricStickers.loadState(item);
           finalBlob = await fabricStickers.exportCanvasAsBlob();
        } else {
           const draft = await sequenceStorage.db.sequenceDraftAssets.get(item.renderedAssetId);
           if (draft) finalBlob = draft.blob;
        }

        if (!finalBlob) {
           throw new Error(`Export lỗi ở ảnh ${processedCount + 1}`);
        }

        finalAssetsToSave.push({
            id: crypto.randomUUID(),
            source: finalBlob,
            userId: session.user.id,
            type: 'SEQUENCE',
            templateId: item.templateId,
            sequenceId: item.sequenceId
        });
        
        processedCount++;
        setSaveProgress({ current: processedCount, total: latestItems.length });
      }

      // Giai đoạn 2: Dexie Transaction
      const draftIds = controller.reviewItems.map((i: SequenceReviewItem) => i.renderedAssetId);
      
      await sequenceStorage.db.transaction(
        'rw',
        sequenceStorage.db.galleryAssets,
        sequenceStorage.db.sequenceDraftAssets,
        async () => {
           // Insert all to gallery
           for (const asset of finalAssetsToSave) {
              await DexieGalleryRepository.save(asset);
           }
           // Delete all drafts
           await sequenceStorage.db.sequenceDraftAssets.bulkDelete(draftIds);
        }
      );

      toast({ title: 'Hoàn tất', description: `Đã lưu ${processedCount} ảnh vào thư viện.` });
      controller.clearSession();
      if (onComplete) onComplete();
      
    } catch (error) {
      console.error('Error saving all sequence items:', error);
      toast({ title: 'Lỗi', description: 'Có lỗi khi lưu ảnh. Vui lòng thử lại.', variant: 'destructive' });
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  const handleRetake = () => {
    if (!activeItem) return;
    // Save current state just in case, though retaking will clear it
    controller.retakeLayout(activeItem.sequenceId);
  };

  const handleRemove = () => {
    if (!activeItem) return;
    if (validItems.length <= 1) {
       toast({ title: 'Lỗi', description: 'Cần giữ lại ít nhất 1 ảnh để lưu.', variant: 'destructive' });
       return;
    }
    controller.updateReviewItem(activeItem.id, { status: 'REMOVED' });
    
    // Switch to another valid item
    const nextItem = validItems.find(i => i.id !== activeItem.id);
    if (nextItem) setActiveItemId(nextItem.id);
  };

  return (
    <div className="flex flex-col h-full bg-[#fcfaff] absolute inset-0 z-50">
      <div className="p-4 bg-white border-b flex justify-between items-center z-10 shrink-0">
        <h2 className="text-xl font-bold text-gray-800">Chỉnh sửa dải ảnh</h2>
        <Button variant="outline" onClick={onCancel} disabled={isSaving}>Hủy & Xóa toàn bộ</Button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Left column: Editor */}
        <div className="flex-1 flex flex-col min-w-0 bg-gray-50/50">
          {/* Main preview area */}
          <div className="flex-1 overflow-auto flex items-center justify-center p-8 relative">
             {isSaving && (
                <div className="absolute inset-0 bg-white/80 z-50 flex flex-col items-center justify-center backdrop-blur-sm">
                   <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                   <h3 className="text-xl font-bold text-gray-800">Đang lưu ảnh...</h3>
                   <p className="text-gray-500 mt-2">{saveProgress.current} / {saveProgress.total} ảnh</p>
                </div>
             )}
             <div className="relative shadow-2xl ring-1 ring-black/5 rounded-xl overflow-hidden bg-white">
                <canvas ref={fabricStickers.fabricCanvasElementRef} />
             </div>
          </div>

          {/* Thumbnail Carousel */}
          <div className="h-32 bg-white border-t border-gray-200 p-4 shrink-0 flex items-center gap-4 overflow-x-auto custom-scrollbar">
             {validItems.map((item: SequenceReviewItem, idx: number) => {
               const url = draftUrls[item.renderedAssetId];
               const isActive = item.id === activeItemId;
               return (
                 <div 
                   key={item.id}
                   onClick={() => !isSaving && !isSwitching && setActiveItemId(item.id)}
                   className={`relative h-full aspect-[2/3] rounded-lg overflow-hidden cursor-pointer transition-all ${
                     isActive ? 'ring-4 ring-indigo-500 scale-105' : 'hover:scale-105 opacity-70 hover:opacity-100 ring-1 ring-gray-200'
                   } ${isSwitching ? 'pointer-events-none opacity-50' : ''}`}
                 >
                   {url ? (
                     // eslint-disable-next-line @next/next/no-img-element
                     <img src={url} alt={`Layout ${idx + 1}`} className="w-full h-full object-cover" />
                   ) : (
                     <div className="w-full h-full bg-gray-100 animate-pulse"></div>
                   )}
                   <div className="absolute top-1 right-1 bg-black/60 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                     {idx + 1}
                   </div>
                 </div>
               );
             })}
          </div>
        </div>

        {/* Right column: Tools */}
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col shrink-0">
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
             <div className="space-y-3 pb-6 border-b border-gray-100">
               <h3 className="font-semibold text-gray-900 text-sm uppercase tracking-wider">Hành động ảnh này</h3>
               <div className="flex gap-2">
                 <Button variant="outline" size="sm" className="flex-1 h-9" onClick={handleRetake} disabled={isSaving}>
                   <RefreshCw className="w-4 h-4 mr-2" />
                   Chụp lại
                 </Button>
                 <Button variant="outline" size="sm" className="flex-1 h-9 text-red-600 hover:text-red-700 hover:bg-red-50 border-red-200" onClick={handleRemove} disabled={isSaving || validItems.length <= 1}>
                   <Trash2 className="w-4 h-4 mr-2" />
                   Bỏ ảnh
                 </Button>
               </div>
             </div>

             <div>
               <h3 className="font-semibold text-gray-900 mb-4 text-sm uppercase tracking-wider">Trang trí</h3>
               {/* Pass fabricStickers state up so toolbars know the selection */}
               <BackgroundFrameSelector 
                 onSelectBackground={fabricStickers.applyBackground}
                 onSelectFrame={fabricStickers.applyFrame}
                 selectedBackground={fabricStickers.selectedBackground}
                 selectedFrame={fabricStickers.selectedFrame}
               />
               
               <div className="mt-8">
                 <StickerSelector onSelectSticker={fabricStickers.addSticker} />
               </div>
             </div>
          </div>
          
          <div className="p-4 border-t border-gray-200 bg-gray-50 shrink-0">
             <Button 
               className="w-full h-12 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl shadow-lg shadow-indigo-200"
               onClick={handleSaveAll}
               disabled={isSaving}
             >
               <Save className="w-5 h-5 mr-2" />
               Lưu tất cả {validItems.length} ảnh
             </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
