'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Camera, Download, RefreshCw, ImageIcon, Film, Trash2 } from 'lucide-react';
import StickerSelector from './sticker-selector';
import BackgroundFrameSelector from './background-frame-selector';
import PhotoGallery from './photo-gallery';
import TimerIndicator from './timer-indicator';
import TemplateSelector from './template-selector';
import PhotoStrip from './photo-strip';
import { stickers } from '@/lib/frames';
import { backgrounds } from '@/lib/backgrounds';
import { toast } from '@/hooks/use-toast';
import { useLanguage } from '@/hooks/use-language';
import { useTemplates } from '@/features/templates/hooks/use-template-repository';
import { downloadImage } from '@/lib/composite-image-utils';
import { createPhotoStrip } from '@/lib/photo-strip-utils';

import { useCamera } from '@/hooks/use-camera';
import { useFabricStickers } from '@/hooks/use-fabric-stickers';
import { useSession } from 'next-auth/react';
import { DexieGalleryRepository } from '@/features/gallery/infrastructure/repository';
import { useSequenceSelection } from '@/features/templates/hooks/use-sequence-selection';
import { useCaptureSequenceStore } from '@/features/templates/hooks/use-capture-sequence-store';
import { SelectedSequencePanel } from '@/features/templates/components/selected-sequence-panel';
import { CaptureSequencePreview } from '@/features/templates/components/capture-sequence-preview';
import { CaptureSequenceContainer } from '@/features/templates/components/sequence-capture/capture-sequence-container';

export type SessionFlowStatus = "selecting" | "sequence-preview" | "capturing" | "reviewing" | "completed" | "sequence-capturing";

export default function PhotoBooth() {
  const { t } = useLanguage();
  const { templates, isLoading, getTemplateAssets } = useTemplates();

  const [activeTab, setActiveTab] = useState('camera');
  const [isDownloading, setIsDownloading] = useState(false);
  const [stripPhotos, setStripPhotos] = useState<string[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>(''); // Kept for legacy compatibility for now
  const [isTimerActive, setIsTimerActive] = useState(false);
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);

  const { data: session } = useSession();
  const [sessionFlow, setSessionFlow] = useState<SessionFlowStatus>('selecting');
  const sequenceSelection = useSequenceSelection(templates);
  const initializeSequence = useCaptureSequenceStore((state) => state.initializeSequence);

  useEffect(() => {
    if (isLoading || templates.length === 0) return;

    const templateFromUrl = new URLSearchParams(window.location.search).get('template');
    const hasTemplateFromUrl = templateFromUrl && templates.some((template) => template.id === templateFromUrl);

    if (hasTemplateFromUrl && selectedTemplate !== templateFromUrl) {
      setSelectedTemplate(templateFromUrl);
      return;
    }

    if (!selectedTemplate || !templates.some((template) => template.id === selectedTemplate)) {
      setSelectedTemplate(templates[0].id);
    }
  }, [isLoading, selectedTemplate, templates]);

  const camera = useCamera();
  const fabricStickers = useFabricStickers();
  const [isSaving, setIsSaving] = useState(false);

  const stripCaptureTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentTemplate = templates.find((template) => template.id === selectedTemplate) || templates[0];

  useEffect(() => {
    if (!isLoading && currentTemplate && activeTab === 'camera' && !camera.isCameraReady) {
      const timer = setTimeout(() => {
        camera.startCamera();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isLoading, currentTemplate, activeTab, camera.isCameraReady, camera]);

  useEffect(() => {
    const timeoutRef = stripCaptureTimeoutRef;

    return () => {
      camera.stopCamera();
      fabricStickers.cleanup();
      const timeoutId = timeoutRef.current;
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reapplyCurrentBackground = useCallback(() => {
    if (fabricStickers.selectedBackground) {
      const currentBackground = backgrounds.find((background) => background.id === fabricStickers.selectedBackground);
      if (currentBackground) {
        fabricStickers.applyBackground(currentBackground);
      }
    }
  }, [fabricStickers]);

  useEffect(() => {
    if (activeTab === 'preview' && camera.capturedImage) {
      const timer = setTimeout(() => {
        if (!fabricStickers.isFabricReady) {
          fabricStickers.initializeFabricCanvas(activeTab);
        }

        if (
          fabricStickers.isFabricReady &&
          fabricStickers.fabricCanvasElementRef.current &&
          camera.capturedImage
        ) {
          fabricStickers.setBackgroundImage(camera.capturedImage);
          setTimeout(reapplyCurrentBackground, 200);
        }
      }, 100);

      return () => clearTimeout(timer);
    }

    if (activeTab !== 'preview') {
      fabricStickers.resetFabricCanvas();
    }
  }, [activeTab, camera.capturedImage, fabricStickers, reapplyCurrentBackground]);

  const startPhotoStripCapture = useCallback(() => {
    setStripPhotos([]);
    setCurrentPhotoIndex(0);
    setIsTimerActive(true);

    toast({
      title: 'Strip capture started!',
      description: `Taking ${currentTemplate?.captureSettings?.totalPhotos || 1} photos, one every 5 seconds.`,
    });
  }, [currentTemplate?.captureSettings?.totalPhotos]);

  const createCompositeStripImage = useCallback(
    async (photos: string[]) => {
      const assetObjectUrls: string[] = [];

      try {
        if (photos.length === 0) return null;

        const templateAssets = currentTemplate ? await getTemplateAssets(currentTemplate.id) : [];
        const assetUrls: Record<string, string> = {};
        for (const asset of templateAssets) {
          const url = URL.createObjectURL(asset.blob);
          assetUrls[asset.id] = url;
          assetObjectUrls.push(url);
        }

        const stripImage = await createPhotoStrip({
          template: currentTemplate!,
          photos,
          assetUrls,
        });

        return stripImage;
      } catch {
        return null;
      } finally {
        assetObjectUrls.forEach((url) => URL.revokeObjectURL(url));
      }
    },
    [currentTemplate, getTemplateAssets],
  );

  const handleStripTimerComplete = useCallback(async () => {
    try {
      const capturedImageUrl = await camera.capturePhoto();

      if (!capturedImageUrl) {
        toast({
          title: t.errorTitle,
          description: 'Failed to capture photo. Please try again.',
          variant: 'destructive',
        });
        return;
      }

      const template = templates.find((item) => item.id === selectedTemplate);
      const requiredPhotos = template?.captureSettings?.totalPhotos ?? 1;
      const updatedStripPhotos = [...stripPhotos, capturedImageUrl];
      const photosCount = updatedStripPhotos.length;

      setStripPhotos(updatedStripPhotos);

      if (photosCount >= requiredPhotos) {
        setIsTimerActive(false);

        const usesCustomSlotLayout = !template?.legacyLayout;

        if (requiredPhotos === 1 && !usesCustomSlotLayout) {
          camera.setCapturedImageImmediately(capturedImageUrl);
          setActiveTab('preview');
          camera.stopCamera();
          toast({
            title: t.photoComplete,
            description: t.stripCompleteEdit,
          });
        } else {
          try {
            const compositeImage = await createCompositeStripImage(updatedStripPhotos);
            if (compositeImage) {
              camera.setCapturedImageImmediately(compositeImage);
              setActiveTab('preview');
              camera.stopCamera();
              toast({
                title: t.photoComplete,
                description: t.stripCompleteEdit,
              });
            } else {
              setActiveTab('strip');
              camera.stopCamera();
              toast({
                title: t.errorTitle,
                description: t.errorDescription,
              });
            }
          } catch {
            setActiveTab('strip');
            camera.stopCamera();
            toast({
              title: t.errorTitle,
              description: t.errorDescription,
            });
          }
        }
      } else {
        setCurrentPhotoIndex(currentPhotoIndex + 1);

        toast({
          title: `Photo ${photosCount}/${requiredPhotos} captured!`,
          description: 'Next photo in 5 seconds...',
        });
      }
    } catch {
      toast({
        title: t.errorTitle,
        description: 'Failed to capture photo. Please try again.',
        variant: 'destructive',
      });
    }
  }, [
    stripPhotos,
    selectedTemplate,
    templates,
    camera,
    setActiveTab,
    t,
    createCompositeStripImage,
    currentPhotoIndex,
  ]);

  const downloadPhoto = useCallback(async () => {
    if (!camera.capturedImage || isDownloading) return;

    setIsDownloading(true);

    try {
      const finalImage = fabricStickers.exportCanvasAsImage();

      if (finalImage) {
        downloadImage(finalImage, `photobooth-${new Date().getTime()}.png`);
        toast({
          title: 'Download started',
          description: 'Your photo is being downloaded.',
        });
      }
    } catch {
      toast({
        title: 'Download failed',
        description: 'There was a problem downloading your photo. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsDownloading(false);
    }
  }, [camera, fabricStickers, isDownloading]);

  const savePhotoToGallery = useCallback(async () => {
    const finalImage = fabricStickers.exportCanvasAsImage();
    if (finalImage && session?.user?.id) {
      setIsSaving(true);
      try {
        await DexieGalleryRepository.save({
          source: finalImage,
          userId: session.user.id,
          type: 'SINGLE',
          templateId: selectedTemplate
        });
        toast({
          title: 'Photo saved!',
          description: 'Your photo has been saved to the gallery.',
        });
      } catch (error) {
        toast({
          title: 'Save failed',
          description: 'There was a problem saving your photo.',
          variant: 'destructive',
        });
      } finally {
        setIsSaving(false);
      }
    } else if (!session?.user?.id) {
       toast({ title: 'Error', description: 'User not authenticated', variant: 'destructive' });
    }
  }, [fabricStickers, session?.user?.id, selectedTemplate]);

  const clearPhotoStrip = useCallback(() => {
    setStripPhotos([]);
    setCurrentPhotoIndex(0);
    setIsTimerActive(false);
    setActiveTab('camera');
  }, []);

  const resetPhoto = useCallback(() => {
    camera.retakePhoto();
    fabricStickers.clearAllStickers();
    setActiveTab('camera');
  }, [camera, fabricStickers]);

  const resetPhotoSession = useCallback(() => {
    setStripPhotos([]);
    setCurrentPhotoIndex(0);
    setIsTimerActive(false);
    camera.retakePhoto();
    if (stripCaptureTimeoutRef.current) {
      clearTimeout(stripCaptureTimeoutRef.current);
    }
  }, [camera]);

  const handleSelectTab = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      if (tab === 'camera') {
        resetPhotoSession();
        camera.stopCamera();

        setTimeout(() => {
          camera.startCamera();
        }, 100);
      }
    },
    [camera, resetPhotoSession],
  );

  useEffect(() => {
    if (stripPhotos.length === 0) {
      setIsTimerActive(false);
      setCurrentPhotoIndex(0);
    }
  }, [selectedTemplate, stripPhotos.length]);

  const openSequencePreview = useCallback(() => {
    if (sequenceSelection.selectedLayouts.length === 0) {
      return;
    }

    initializeSequence(sequenceSelection.selectedLayouts, templates);
    setSessionFlow('sequence-preview');
  }, [initializeSequence, sequenceSelection.selectedLayouts, templates]);

  const startSequenceCapture = useCallback(() => {
    if (sequenceSelection.selectedLayouts.length === 0) {
      return;
    }

    initializeSequence(sequenceSelection.selectedLayouts, templates);
    setSessionFlow('sequence-capturing');
  }, [initializeSequence, sequenceSelection.selectedLayouts, templates]);

  return (
    <div className='w-full'>
      {sessionFlow === 'selecting' ? (
        <div className="flex flex-col gap-6">
          <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 flex flex-col lg:flex-row gap-8 min-h-[600px]">
            {/* Left Column: Grid */}
            <div className="flex-1">
              <div className="mb-6 flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <ImageIcon className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xl font-bold text-gray-900">Chọn nhiều bố cục để chụp</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Bạn có thể chọn nhiều bố cục, hệ thống sẽ chụp lần lượt theo thứ tự bạn chọn.
                  </p>
                </div>
              </div>

              <TemplateSelector
                templates={templates}
                selectedLayouts={sequenceSelection.selectedLayouts}
                onToggleSelection={sequenceSelection.toggleLayout}
              />
            </div>

            {/* Right Column: Panel */}
            <div className="w-full lg:w-[360px] xl:w-[400px] shrink-0">
              <SelectedSequencePanel
                templates={templates}
                selectedLayouts={sequenceSelection.selectedLayouts}
                onRemove={sequenceSelection.removeLayout}
                onReorder={sequenceSelection.reorderLayouts}
              />
            </div>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="sticky bottom-4 z-40 bg-white/90 backdrop-blur-md border border-gray-200 shadow-lg rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
              <Button
                variant="ghost"
                className="text-red-600 hover:text-red-700 hover:bg-red-50 gap-2 font-medium"
                onClick={sequenceSelection.clearSelection}
                disabled={sequenceSelection.selectedLayouts.length === 0}
              >
                <Trash2 className="w-4 h-4" />
                Bỏ chọn tất cả
              </Button>
              <span className="text-sm font-medium text-gray-600 bg-gray-100 px-3 py-1.5 rounded-full">
                Đã chọn <strong className="text-indigo-600">{sequenceSelection.selectedLayouts.length}</strong> bố cục
              </span>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Button
                variant="outline"
                className="flex-1 sm:flex-none border-gray-200 text-gray-700 font-medium"
                disabled={sequenceSelection.selectedLayouts.length === 0}
                onClick={openSequencePreview}
              >
                Xem trước chuỗi chụp
              </Button>
              <Button
                className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white font-medium"
                disabled={sequenceSelection.selectedLayouts.length === 0}
                onClick={openSequencePreview}
              >
                Tiếp tục thiết lập chuỗi
              </Button>
            </div>
          </div>
        </div>
      ) : sessionFlow === 'sequence-preview' ? (
        <CaptureSequencePreview
          selectedLayouts={sequenceSelection.selectedLayouts}
          templates={templates}
          onBack={() => setSessionFlow('selecting')}
          onStartCapture={startSequenceCapture}
        />
      ) : sessionFlow === 'sequence-capturing' ? (
        <CaptureSequenceContainer 
          templates={templates}
          camera={camera}
          getTemplateAssets={getTemplateAssets}
          onComplete={() => {
             setSessionFlow('completed');
             setActiveTab('gallery');
             toast({
               title: 'Chụp chuỗi hoàn tất',
               description: 'Tất cả các ảnh ghép đã được lưu vào thư viện.',
             });
          }}
          onCancel={() => setSessionFlow('selecting')}
        />
      ) : (
      <Card className='overflow-hidden rounded-[20px] border border-fuchsia-100/80 bg-white/92 shadow-[0_18px_55px_rgba(15,23,42,0.08)] backdrop-blur-xl'>
        <CardContent className='flex min-h-[560px] flex-col p-4 sm:p-6 lg:p-7'>
          {isLoading || !currentTemplate ? (
            <div className='flex h-full w-full flex-col items-center justify-center py-24'>
              <div className='mb-4 h-10 w-10 animate-spin rounded-full border-4 border-fuchsia-200 border-t-fuchsia-600' />
              <span className='font-medium text-slate-500'>Đang tải bố cục...</span>
            </div>
          ) : (
            <>
              <Tabs value={activeTab} onValueChange={handleSelectTab} className='flex w-full flex-grow flex-col gap-5'>
                <TabsList className='grid h-auto w-full grid-cols-4 gap-2 rounded-[18px] border border-fuchsia-100 bg-fuchsia-50/80 p-1.5'>
                  <TabsTrigger
                    value='camera'
                    className='flex min-h-11 items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-sm font-medium text-slate-500 transition data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-[0_10px_24px_rgba(192,38,211,0.14)]'>
                    <Camera className='h-4 w-4' />
                    <span className='hidden sm:inline'>{t.camera}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value='preview'
                    className='flex min-h-11 items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-sm font-medium text-slate-500 transition data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-[0_10px_24px_rgba(192,38,211,0.14)]'
                    disabled={!camera.capturedImage}>
                    <ImageIcon className='h-4 w-4' />
                    <span className='hidden sm:inline'>{t.preview}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value='strip'
                    className='flex min-h-11 items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-sm font-medium text-slate-500 transition data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-[0_10px_24px_rgba(192,38,211,0.14)]'>
                    <Film className='h-4 w-4' />
                    <span className='hidden sm:inline'>{t.strip}</span>
                  </TabsTrigger>
                  <TabsTrigger
                    value='gallery'
                    className='flex min-h-11 items-center justify-center gap-2 rounded-[14px] px-3 py-3 text-sm font-medium text-slate-500 transition data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-[0_10px_24px_rgba(192,38,211,0.14)]'>
                    <ImageIcon className='h-4 w-4' />
                    <span className='hidden sm:inline'>{t.gallery}</span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value='camera' className='m-0 space-y-5'>
                  <div className='flex items-center justify-between mb-4'>
                     <Button variant="ghost" onClick={() => setSessionFlow('selecting')}>
                       ← Quay lại chọn bố cục
                     </Button>
                  </div>
                  
                  <div className='overflow-hidden rounded-[18px] border border-fuchsia-100 bg-slate-950 shadow-[0_20px_40px_rgba(15,23,42,0.18)]'>
                    <div className='relative aspect-video camera-container'>
                      {camera.error ? (
                        <div className='absolute inset-0 flex items-center justify-center'>
                          <div className='max-w-md text-center text-white/90'>
                            <p className='mb-4 text-sm sm:text-base'>{camera.error}</p>
                            <Button
                              onClick={camera.startCamera}
                              variant='outline'
                              className='border-white/30 bg-white/10 text-white hover:bg-white/20'>
                              {t.retryCamera}
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <video
                            ref={camera.videoRef}
                            autoPlay
                            muted
                            playsInline
                            className='h-full w-full object-cover scale-x-[-1]'
                          />
                          <canvas ref={camera.canvasRef} className='hidden' />
                          {isTimerActive && (
                            <TimerIndicator
                              interval={5000}
                              isActive={isTimerActive}
                              onIntervalComplete={handleStripTimerComplete}
                              currentPhotoIndex={currentPhotoIndex}
                              totalPhotos={currentTemplate?.captureSettings?.totalPhotos || 1}
                            />
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  <div className='flex flex-wrap items-center justify-center gap-3'>
                    <Button
                      onClick={startPhotoStripCapture}
                      disabled={!camera.isCameraReady || camera.isCapturing || isTimerActive}
                      size='lg'
                      className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 px-6 text-white shadow-[0_14px_30px_rgba(192,38,211,0.26)] hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                      <Camera className='mr-2 h-5 w-5' />
                      {camera.isCapturing ? t.capturing : t.takePhoto}
                    </Button>

                    {(stripPhotos.length > 0 || isTimerActive || camera.capturedImage) && (
                      <Button
                        onClick={resetPhotoSession}
                        variant='outline'
                        size='lg'
                        className='rounded-full border-fuchsia-200 bg-white px-6 text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
                        <RefreshCw className='mr-2 h-5 w-5' />
                        New Session
                      </Button>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value='preview' className='m-0 space-y-4'>
                  {camera.capturedImage ? (
                    <div className='space-y-4'>
                      <div className='flex justify-center'>
                        <div className='relative'>
                          <div className='absolute -inset-5 rounded-[22px] bg-gradient-to-r from-fuchsia-200/60 via-purple-200/55 to-pink-200/55 blur-2xl opacity-80' />
                          <div className='relative rounded-[20px] border border-fuchsia-100 bg-white p-3 shadow-[0_18px_42px_rgba(15,23,42,0.12)]'>
                            <canvas
                              ref={fabricStickers.fabricCanvasElementRef}
                              className='max-w-full rounded-[16px] border border-fuchsia-100 shadow-sm'
                            />
                            <div className='absolute right-3 top-3 h-3 w-3 animate-pulse rounded-full bg-emerald-500' />
                            <div className='absolute bottom-3 left-3 rounded-full bg-slate-950/80 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-white'>
                              Live Edit
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className='space-y-4'>
                        <div className='rounded-[18px] border border-fuchsia-100 bg-gradient-to-br from-white via-fuchsia-50/50 to-pink-50/70 p-4'>
                          <div className='mb-3 flex items-center gap-2'>
                            <div className='h-2.5 w-2.5 rounded-full bg-fuchsia-500' />
                            <h3 className='text-base font-semibold text-slate-900'>{t.stickers}</h3>
                          </div>
                          <StickerSelector stickers={stickers} onSelectSticker={fabricStickers.addSticker} />
                        </div>

                        <div className='rounded-[18px] border border-fuchsia-100 bg-gradient-to-br from-white via-purple-50/55 to-fuchsia-50/70 p-4'>
                          <div className='mb-3 flex items-center gap-2'>
                            <div className='h-2.5 w-2.5 rounded-full bg-purple-500' />
                            <h3 className='text-base font-semibold text-slate-900'>{t.backgroundsFrames}</h3>
                          </div>
                          <BackgroundFrameSelector
                            selectedBackground={fabricStickers.selectedBackground}
                            selectedFrame={fabricStickers.selectedFrame}
                            onSelectBackground={fabricStickers.applyBackground}
                            onSelectFrame={fabricStickers.applyFrame}
                          />
                        </div>

                        <div className='rounded-[18px] border border-fuchsia-100 bg-white p-4 shadow-sm'>
                          <div className='mb-4 flex items-center gap-2'>
                            <div className='h-2.5 w-2.5 rounded-full bg-pink-500' />
                            <h3 className='text-base font-semibold text-slate-900'>Hành động</h3>
                          </div>
                          <div className='flex flex-wrap gap-3'>
                            <Button
                              onClick={resetPhoto}
                              variant='outline'
                              size='lg'
                              className='rounded-full border-fuchsia-200 text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
                              <RefreshCw className='mr-2 h-4 w-4' />
                              {t.retake}
                            </Button>

                            <Button
                              onClick={downloadPhoto}
                              disabled={isDownloading}
                              size='lg'
                              className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 text-white shadow-[0_14px_30px_rgba(192,38,211,0.22)] hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                              <Download className='mr-2 h-4 w-4' />
                              {isDownloading ? t.downloading : t.download}
                            </Button>

                            <Button
                              onClick={savePhotoToGallery}
                              disabled={isSaving}
                              size='lg'
                              className='rounded-full bg-fuchsia-50 text-fuchsia-700 hover:bg-fuchsia-100'>
                              <ImageIcon className='mr-2 h-4 w-4' />
                              {isSaving ? t.saving : t.saveToGallery}
                            </Button>

                            {fabricStickers.appliedStickers.length > 0 && (
                              <Button
                                onClick={fabricStickers.clearAllStickers}
                                variant='outline'
                                className='rounded-full border-fuchsia-200 text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
                                {t.clearStickers}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className='rounded-[18px] border border-dashed border-fuchsia-200 bg-fuchsia-50/60 py-14 text-center'>
                      <p className='mb-4 text-slate-500'>{t.noPhotoTaken}</p>
                      <Button
                        onClick={() => setActiveTab('camera')}
                        className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 text-white hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                        {t.takePhotoFirst}
                      </Button>
                    </div>
                  )}
                </TabsContent>

                <TabsContent value='strip' className='m-0 space-y-4'>
                  <div className='mx-auto w-full max-w-sm rounded-[18px] border border-fuchsia-100 bg-gradient-to-b from-white to-fuchsia-50/50 p-4'>
                    <PhotoStrip photos={stripPhotos} selectedTemplate={selectedTemplate} />
                  </div>

                  <div className='flex flex-wrap justify-center gap-3'>
                    <Button
                      onClick={clearPhotoStrip}
                      variant='outline'
                      size='lg'
                      className='rounded-full border-fuchsia-200 text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
                      <RefreshCw className='mr-2 h-4 w-4' />
                      {t.clearStrip}
                    </Button>

                    {stripPhotos.length > 0 && (
                      <Button
                        onClick={downloadPhoto}
                        disabled={isDownloading}
                        size='lg'
                        className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 text-white hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                        <Download className='mr-2 h-4 w-4' />
                        {isDownloading ? t.downloading : t.download}
                      </Button>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value='gallery' className='m-0 rounded-[18px] border border-fuchsia-100 bg-white p-4'>
                  <PhotoGallery />
                </TabsContent>
              </Tabs>

              <div className='mt-5 flex flex-col gap-3 border-t border-fuchsia-100 pt-4 text-sm lg:flex-row lg:items-center lg:justify-between'>
                <p className='text-slate-500'>
                  <span className='font-semibold text-fuchsia-700'>Mẹo nhỏ:</span> Chọn bố cục trước để camera và dải ảnh hiển thị đúng ngay từ đầu.
                </p>

                <div className='flex flex-wrap items-center gap-2 text-xs font-medium sm:text-sm'>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${
                      activeTab === 'camera' ? 'bg-fuchsia-50 text-fuchsia-700' : 'bg-slate-50 text-slate-400'
                    }`}>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        activeTab === 'camera' ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                      1
                    </span>
                    Chọn bố cục
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${
                      camera.isCapturing ? 'bg-fuchsia-50 text-fuchsia-700' : 'bg-slate-50 text-slate-400'
                    }`}>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        camera.isCapturing ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                      2
                    </span>
                    Chuẩn bị
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${
                      activeTab === 'preview' ? 'bg-fuchsia-50 text-fuchsia-700' : 'bg-slate-50 text-slate-400'
                    }`}>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        activeTab === 'preview' ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                      3
                    </span>
                    Chỉnh sửa
                  </div>
                  <div
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 ${
                      activeTab === 'gallery' ? 'bg-fuchsia-50 text-fuchsia-700' : 'bg-slate-50 text-slate-400'
                    }`}>
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${
                        activeTab === 'gallery' ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 text-slate-500'
                      }`}>
                      4
                    </span>
                    Lưu & chia sẻ
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
      )}
    </div>
  );
}
