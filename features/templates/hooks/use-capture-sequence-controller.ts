import { useState, useCallback, useEffect, useRef } from 'react';
import { useCaptureSequenceStore } from './use-capture-sequence-store';
import { Template } from '../domain/template.types';
import { createPhotoStrip } from '@/lib/photo-strip-utils';
import { toast } from '@/hooks/use-toast';
import { createSequentialCaptureTemplate, getUniqueCaptureIndexes } from '../utils/sequence-calculator';
import { SelectedLayoutSequenceItem } from '../domain/sequence.types';
import { useSession } from 'next-auth/react';
import { DexieGalleryRepository } from '@/features/gallery/infrastructure/repository';
import { sequenceStorage } from '../infrastructure/sequence-storage';
import { v4 as uuidv4 } from 'uuid';

export type SequenceStatus = 'idle' | 'preparing' | 'countdown' | 'capturing' | 'reviewing' | 'rendering' | 'switching-layout' | 'completed' | 'error' | 'restoring' | 'paused' | 'reviewing-sequence';

export interface SequenceReviewItem {
  id: string;
  sequenceId: string;
  templateId: string;
  renderedAssetId: string;
  fabricJson?: any;
  appliedStickers?: any[];
  selectedBackground?: string;
  selectedFrame?: string;
  status: "READY" | "EDITED" | "RETAKING" | "REMOVED";
}

interface UseCaptureSequenceControllerProps {
  templates?: Template[];
  camera?: any;
  getTemplateAssets?: (id: string) => Promise<any[]>;
  onComplete?: () => void;
}

function findFirstMissingCapture(
  sequenceItems: SelectedLayoutSequenceItem[],
  templates: Template[],
  capturedPhotos: Record<string, Record<number, string>>,
) {
  for (const item of sequenceItems) {
    const template = templates.find(t => t.id === item.templateId);
    if (!template) continue;

    const captureIndexes = getUniqueCaptureIndexes(template);
    const layoutPhotos = capturedPhotos[item.sequenceId] || {};
    const capturePosition = captureIndexes.findIndex(captureIndex => !layoutPhotos[captureIndex]);

    if (capturePosition !== -1) {
      return {
        sequenceId: item.sequenceId,
        captureIndexes,
        capturePosition,
      };
    }
  }

  return null;
}

export function useCaptureSequenceController(props: UseCaptureSequenceControllerProps = {}) {
  const { sequenceItems, config } = useCaptureSequenceStore();
  const { data: session } = useSession();

  const [status, setStatusState] = useState<SequenceStatus>('idle');
  const [activeSequenceId, setActiveSequenceId] = useState<string | null>(null);
  const [activeCapturePosition, setActiveCapturePosition] = useState(0);
  const [captureIndexes, setCaptureIndexes] = useState<number[]>([]);
  const [autoCapture, setAutoCapture] = useState(true); // Automatically advance after capture if true
  const [capturedPhotos, setCapturedPhotos] = useState<Record<string, Record<number, string>>>({});
  const capturedPhotosRef = useRef<Record<string, Record<number, string>>>({});
  const [previousStatus, setPreviousStatus] = useState<SequenceStatus | null>(null);
  
  const [reviewItems, setReviewItemsState] = useState<SequenceReviewItem[]>([]);
  const reviewItemsRef = useRef<SequenceReviewItem[]>([]);
  const retakingLayoutIdRef = useRef<string | null>(null);

  const isSequenceComplete = Boolean(
    props.templates &&
    sequenceItems.length > 0 &&
    !findFirstMissingCapture(sequenceItems, props.templates, capturedPhotos),
  );

  useEffect(() => {
    reviewItemsRef.current = reviewItems;
  }, [reviewItems]);

  useEffect(() => {
    capturedPhotosRef.current = capturedPhotos;
  }, [capturedPhotos]);

  const toggleAutoCapture = useCallback(() => {
    setAutoCapture(prev => !prev);
  }, []);
  
  const setStatus = useCallback((newStatus: SequenceStatus, errorMsg?: string) => {
    setStatusState(newStatus);
    if (errorMsg) {
      console.error(errorMsg);
      toast({
        title: "Lỗi",
        description: errorMsg,
        variant: "destructive"
      });
    }
  }, []);

  const startSequence = useCallback((sequenceId: string, indexes: number[]) => {
    setActiveSequenceId(sequenceId);
    setCaptureIndexes(indexes);
    setActiveCapturePosition(0);
    setStatus('preparing');
  }, [setStatus]);

  const checkRestore = useCallback(() => {
    // Basic restore check. Currently just reset.
    // Do nothing if there is nothing to restore, so we don't override startSequence.
  }, []);

  const clearObjectUrls = useCallback(() => {
    Object.values(capturedPhotosRef.current).forEach(layoutPhotos => {
      Object.values(layoutPhotos).forEach(url => {
        if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    });
  }, []);

  const cleanupSessionDrafts = useCallback(async () => {
    if (!session?.user?.id) return;
    try {
      for (const item of sequenceItems) {
         const drafts = await sequenceStorage.db.sequenceDraftAssets
           .where('[userId+sequenceId]')
           .equals([session.user.id, item.sequenceId])
           .toArray();
         const draftIds = drafts.map(d => d.id);
         if (draftIds.length > 0) {
           await sequenceStorage.db.sequenceDraftAssets.bulkDelete(draftIds);
         }
      }
    } catch (e) {
      console.error("Failed to cleanup drafts", e);
    }
  }, [session?.user?.id, sequenceItems]);

  const clearSession = useCallback(async () => {
    clearObjectUrls();
    await cleanupSessionDrafts();
    capturedPhotosRef.current = {};
    setCapturedPhotos({});
    setReviewItemsState([]);
    setStatus('idle');
  }, [clearObjectUrls, cleanupSessionDrafts, setStatus]);

  const cancelSequence = useCallback(async () => {
    clearObjectUrls();
    await cleanupSessionDrafts();
    capturedPhotosRef.current = {};
    setCapturedPhotos({});
    setReviewItemsState([]);
    setStatus('idle');
  }, [clearObjectUrls, cleanupSessionDrafts, setStatus]);

  const pauseSequence = useCallback(() => {
    setStatusState(prev => {
      setPreviousStatus(prev);
      return 'paused';
    });
  }, []);

  const resumeSequence = useCallback(() => {
    setStatusState(prev => {
      // Return to previous status if applicable, otherwise fallback to countdown
      return previousStatus && previousStatus !== 'paused' ? previousStatus : 'countdown';
    });
    setPreviousStatus(null);
  }, [previousStatus]);

  const advanceToNextCapture = useCallback(() => {
    setActiveCapturePosition(p => Math.min(p + 1, captureIndexes.length - 1));
    setStatus('preparing');
  }, [captureIndexes.length, setStatus]);

  const retakeCurrent = useCallback(() => {
    setStatus('preparing');
  }, [setStatus]);

  const retakeLastPhoto = useCallback(() => {
    if (!activeSequenceId) return;
    
    // Decrease capture position
    setActiveCapturePosition(p => {
      const newPos = Math.max(0, p - 1);
      
      const sequencePhotos = { ...(capturedPhotosRef.current[activeSequenceId] || {}) };
      const captureIndex = captureIndexes[newPos];
      const url = sequencePhotos[captureIndex];
      if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
      delete sequencePhotos[captureIndex];

      const next = {
        ...capturedPhotosRef.current,
        [activeSequenceId]: sequencePhotos
      };
      capturedPhotosRef.current = next;
      setCapturedPhotos(next);

      return newPos;
    });
    
    setStatus('preparing');
  }, [activeSequenceId, captureIndexes, setStatus]);

  const saveCapturedPhoto = useCallback(async (sequenceId: string, captureIndex: number, blob: Blob) => {
    const objectUrl = URL.createObjectURL(blob);
    const sequencePhotos = { ...(capturedPhotosRef.current[sequenceId] || {}) };
    const previousUrl = sequencePhotos[captureIndex];
    if (previousUrl && previousUrl.startsWith('blob:')) URL.revokeObjectURL(previousUrl);

    const next = {
      ...capturedPhotosRef.current,
      [sequenceId]: {
        ...sequencePhotos,
        [captureIndex]: objectUrl
      }
    };

    capturedPhotosRef.current = next;
    setCapturedPhotos(next);
    return objectUrl;
  }, []);

  const retakeSpecificPhoto = useCallback((sequenceId: string, captureIndex: number) => {
    const next = { ...capturedPhotosRef.current };
    let foundStart = false;
    
    for (const item of sequenceItems) {
      if (item.sequenceId === sequenceId) {
        foundStart = true;
        const sequencePhotos = { ...(next[item.sequenceId] || {}) };
        
        const template = props.templates?.find(t => t.id === item.templateId);
        if (template) {
          const uniqueIndexes = getUniqueCaptureIndexes(template);
          const pos = uniqueIndexes.indexOf(captureIndex);
          
          if (pos !== -1) {
            for (let i = pos; i < uniqueIndexes.length; i++) {
              const idx = uniqueIndexes[i];
              const url = sequencePhotos[idx];
              if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
              delete sequencePhotos[idx];
            }
          }
        }
        next[item.sequenceId] = sequencePhotos;
      } else if (foundStart) {
        const sequencePhotos = { ...(next[item.sequenceId] || {}) };
        Object.keys(sequencePhotos).forEach(key => {
          const url = sequencePhotos[parseInt(key)];
          if (url && url.startsWith('blob:')) URL.revokeObjectURL(url);
        });
        next[item.sequenceId] = {};
      }
    }

    capturedPhotosRef.current = next;
    setCapturedPhotos(next);

    setActiveSequenceId(sequenceId);
    
    const item = sequenceItems.find(i => i.sequenceId === sequenceId);
    if (item && props.templates) {
      const template = props.templates.find(t => t.id === item.templateId);
      if (template) {
        const uniqueIndexes = getUniqueCaptureIndexes(template);
        setCaptureIndexes(uniqueIndexes);
        const pos = uniqueIndexes.indexOf(captureIndex);
        if (pos !== -1) setActiveCapturePosition(pos);
      }
    }

    setStatus('preparing');
  }, [sequenceItems, props.templates, setStatus]);

  useEffect(() => {
    if (status !== 'completed' || !props.templates) {
      return;
    }

    const missingCapture = findFirstMissingCapture(sequenceItems, props.templates, capturedPhotosRef.current);
    if (!missingCapture) {
      if (status !== 'reviewing-sequence' && status !== 'rendering') {
         setStatus('reviewing-sequence');
      }
      return;
    }

    setActiveSequenceId(missingCapture.sequenceId);
    setCaptureIndexes(missingCapture.captureIndexes);
    setActiveCapturePosition(missingCapture.capturePosition);
    setStatus('preparing');
  }, [status, sequenceItems, props.templates, setStatus]);

  // Watch for 'rendering' status to actually perform the render logic
  useEffect(() => {
    if (status === 'rendering' && activeSequenceId && props?.templates && props?.getTemplateAssets) {
      const renderComposite = async () => {
        try {
          const currentItem = sequenceItems.find(i => i.sequenceId === activeSequenceId);
          if (!currentItem) throw new Error("Item not found");
          const currentTemplate = props.templates!.find(t => t.id === currentItem.templateId);
          if (!currentTemplate) throw new Error("Template not found");

          const renderTemplate = createSequentialCaptureTemplate(currentTemplate);
          const layoutPhotos = capturedPhotosRef.current[activeSequenceId] || {};
          const layoutCaptureIndexes = getUniqueCaptureIndexes(renderTemplate);
          const missingCaptureIndexes = layoutCaptureIndexes.filter(captureIndex => !layoutPhotos[captureIndex]);

          if (missingCaptureIndexes.length > 0) {
            const firstMissingIndex = missingCaptureIndexes[0];
            const firstMissingPosition = layoutCaptureIndexes.indexOf(firstMissingIndex);
            setCaptureIndexes(layoutCaptureIndexes);
            if (firstMissingPosition >= 0) {
              setActiveCapturePosition(firstMissingPosition);
            }
            setStatus('preparing');
            return;
          }

          const photoArray = new Array(layoutCaptureIndexes.length).fill('');
          
          layoutCaptureIndexes.forEach(captureIndex => {
            if (layoutPhotos[captureIndex]) {
              photoArray[captureIndex] = layoutPhotos[captureIndex];
            }
          });

          // Get assets
          const templateAssets = await props.getTemplateAssets!(currentTemplate.id);
          const backgroundAsset = templateAssets.find((asset) => asset.type === 'background');
          const assetUrls: Record<string, string> = {};
          for (const asset of templateAssets) {
            assetUrls[asset.id] = URL.createObjectURL(asset.blob);
          }

          // Render
          const compositeImage = await createPhotoStrip({
            template: renderTemplate,
            photos: photoArray,
            assetUrls,
          });

          if (!compositeImage) throw new Error("Failed to render composite");

          // Convert composite data URL to blob
          const response = await fetch(compositeImage);
          const blob = await response.blob();

          // Save to draft table
          const draftId = uuidv4();
          await sequenceStorage.db.sequenceDraftAssets.add({
             id: draftId,
             userId: session?.user?.id || 'anonymous',
             sequenceId: activeSequenceId,
             templateId: currentTemplate.id,
             blob: blob,
             createdAt: Date.now()
          });

          // Update review items & Delete old draft if retaking
          const existingItemIdx = reviewItemsRef.current.findIndex(item => item.sequenceId === activeSequenceId);
          if (existingItemIdx >= 0) {
             const oldDraftId = reviewItemsRef.current[existingItemIdx].renderedAssetId;
             
             // Delete the old blob from IndexedDB after the new one is safely added
             await sequenceStorage.db.sequenceDraftAssets.delete(oldDraftId);

             const newItems = [...reviewItemsRef.current];
             newItems[existingItemIdx] = {
                ...newItems[existingItemIdx],
                renderedAssetId: draftId,
                status: 'READY',
                fabricJson: undefined, // Clear old edits since the base image changed
                appliedStickers: [],
                selectedBackground: 'white',
                selectedFrame: 'none'
             };
             setReviewItemsState(newItems);
             
             // If we just finished retaking, clear the flag
             if (retakingLayoutIdRef.current === activeSequenceId) {
                retakingLayoutIdRef.current = null;
             }
          } else {
             setReviewItemsState(prev => [...prev, {
                id: uuidv4(),
                sequenceId: activeSequenceId,
                templateId: currentTemplate.id,
                renderedAssetId: draftId,
                status: 'READY'
             }]);
          }

          // Do not revoke layoutPhotos here, they are needed for the UI thumbnail strip!
          // They will be cleaned up in finishSequence or clearSession.
          for (const url of Object.values(assetUrls)) {
            URL.revokeObjectURL(url);
          }

          // Check if we were retaking
          const missingCapture = findFirstMissingCapture(sequenceItems, props.templates!, capturedPhotosRef.current);
          if (!missingCapture) {
             setStatus('reviewing-sequence');
             return;
          }

          // Find the next layout
          const currentIndex = sequenceItems.findIndex(i => i.sequenceId === activeSequenceId);
          if (currentIndex < sequenceItems.length - 1) {
            const nextItem = sequenceItems[currentIndex + 1];
            const nextTemplate = props.templates!.find(t => t.id === nextItem.templateId);
            if (nextTemplate) {
              setStatus('switching-layout');
              setTimeout(() => {
                const uniqueIndexes = getUniqueCaptureIndexes(nextTemplate);
                startSequence(nextItem.sequenceId, uniqueIndexes);
              }, config.betweenLayoutsSeconds * 1000);
            }
          } else {
            setStatus('reviewing-sequence');
          }
        } catch (err) {
          console.error("Rendering error:", err);
          setStatus('error', "Có lỗi khi ghép ảnh bố cục này.");
        }
      };

      renderComposite();
    }
  }, [status, activeSequenceId, sequenceItems, props, startSequence, setStatus, config.betweenLayoutsSeconds, session?.user?.id]);

  const finishSequence = useCallback(() => {
    if (props.templates) {
      const missingCapture = findFirstMissingCapture(sequenceItems, props.templates, capturedPhotosRef.current);
      if (missingCapture) {
        setActiveSequenceId(missingCapture.sequenceId);
        setCaptureIndexes(missingCapture.captureIndexes);
        setActiveCapturePosition(missingCapture.capturePosition);
        setStatus('preparing');
        return;
      }
    }

    clearObjectUrls();
    if (props?.onComplete) {
      props.onComplete();
    }
  }, [props, sequenceItems, clearObjectUrls, setStatus]);

  const updateReviewItem = useCallback((itemId: string, updates: Partial<SequenceReviewItem>) => {
     setReviewItemsState(prev => prev.map(item => item.id === itemId ? { ...item, ...updates } : item));
  }, []);

  const retakeLayout = useCallback((sequenceId: string) => {
     retakingLayoutIdRef.current = sequenceId;

     // Mark item as RETAKING
     setReviewItemsState(prev => prev.map(item => item.sequenceId === sequenceId ? { ...item, status: 'RETAKING' } : item));
     
     // Clear photos for this sequence
     const next = { ...capturedPhotosRef.current };
     if (next[sequenceId]) {
        Object.values(next[sequenceId]).forEach(url => URL.revokeObjectURL(url));
        delete next[sequenceId];
     }
     capturedPhotosRef.current = next;
     setCapturedPhotos(next);

     // Start capture for this layout again
     setActiveSequenceId(sequenceId);
     const item = sequenceItems.find(i => i.sequenceId === sequenceId);
     if (item && props.templates) {
        const template = props.templates.find(t => t.id === item.templateId);
        if (template) {
           const uniqueIndexes = getUniqueCaptureIndexes(template);
           setCaptureIndexes(uniqueIndexes);
           setActiveCapturePosition(0);
        }
     }
     setStatus('preparing');
  }, [sequenceItems, props.templates, setStatus]);

  return {
    status,
    activeSequenceId,
    activeCapturePosition,
    captureIndexes,
    autoCapture,
    capturedPhotos, // Added to export in case UI needs it
    isSequenceComplete,
    setStatus,
    startSequence,
    checkRestore,
    clearSession,
    cancelSequence,
    pauseSequence,
    resumeSequence,
    advanceToNextCapture,
    retakeCurrent,
    retakeLastPhoto,
    retakeSpecificPhoto,
    toggleAutoCapture,
    saveCapturedPhoto,
    finishSequence,
    reviewItems,
    updateReviewItem,
    retakeLayout
  };
}
