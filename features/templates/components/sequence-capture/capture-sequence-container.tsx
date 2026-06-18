import React, { useEffect, useState } from 'react';
import { useCaptureSequenceController } from '../../hooks/use-capture-sequence-controller';
import { useCaptureSequenceStore } from '../../hooks/use-capture-sequence-store';
import { Template } from '../../domain/template.types';
import { SequenceCameraPanel } from './sequence-camera-panel';
import { SequenceProgressSidebar } from './sequence-progress-sidebar';
import { SequenceCaptureStatusBar } from './sequence-capture-status-bar';
import { SequenceCaptureTopBar } from './sequence-capture-top-bar';
import { SequenceRenderingIndicator } from './sequence-rendering-indicator';
import { SequenceReviewContainer } from './sequence-review-container';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { getUniqueCaptureIndexes } from '../../utils/sequence-calculator';
import { Loader2 } from 'lucide-react';

interface CaptureSequenceContainerProps {
  templates: Template[];
  camera: any;
  gallery: any;
  getTemplateAssets: (id: string) => Promise<any[]>;
  onComplete: () => void;
  onCancel: () => void;
  config?: any;
}

export function CaptureSequenceContainer({ templates, camera, gallery, getTemplateAssets, onComplete, onCancel, config }: CaptureSequenceContainerProps) {
  const { sequenceItems } = useCaptureSequenceStore();
  const controller = useCaptureSequenceController({ templates, camera, gallery, getTemplateAssets, onComplete });
  
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [wasRunning, setWasRunning] = useState(false);

  // Khởi tạo sequence nếu đang idle
  useEffect(() => {
    if (controller.status === 'idle' && sequenceItems.length > 0) {
      const firstItem = sequenceItems[0];
      const template = templates.find(t => t.id === firstItem.templateId);
      if (template) {
        const indexes = getUniqueCaptureIndexes(template);
        controller.startSequence(firstItem.sequenceId, indexes);
      }
    }
  }, [controller, sequenceItems, templates]);

  if (controller.status === 'idle') {
    return (
      <div className="flex-1 w-full h-full flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 text-purple-500 animate-spin mb-4" />
        <p className="text-gray-500 font-medium">Đang khởi động camera...</p>
      </div>
    );
  }

  if (controller.status === 'rendering') {
    return (
      <SequenceRenderingIndicator 
        controller={controller}
        config={config} 
      />
    );
  }

  if (controller.status === 'reviewing-sequence') {
    return (
      <SequenceReviewContainer 
        controller={controller}
        templates={templates}
        onComplete={onComplete}
        onCancel={onCancel}
      />
    );
  }

  const activeItem = sequenceItems.find(item => item.sequenceId === controller.activeSequenceId);
  const activeTemplate = activeItem ? templates.find(t => t.id === activeItem.templateId) : null;

  const handleCancelClick = () => {
    // Tạm dừng nếu đang chạy
    if (controller.status !== 'paused') {
      setWasRunning(true);
      controller.pauseSequence();
    } else {
      setWasRunning(false);
    }
    setShowCancelModal(true);
  };

  const handleCancelModalClose = () => {
    setShowCancelModal(false);
    if (wasRunning) {
      controller.resumeSequence();
    }
  };

  const handleConfirmCancel = async () => {
    await controller.cancelSequence();
    setShowCancelModal(false);
    onCancel();
  };

  return (
    <div className="w-full h-full flex flex-col gap-6 p-4 md:p-8 max-w-[1500px] mx-auto bg-[#fcfaff] min-h-screen">
      
      {/* Top Header */}
      <SequenceCaptureTopBar 
        controller={controller}
        sequenceItems={sequenceItems}
        templates={templates}
        onCancelClick={handleCancelClick}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col lg:flex-row gap-6 min-h-0 w-full">
        
        {/* Left Column (Camera + Bottom Bar) */}
        <div className="w-full lg:w-[70%] flex flex-col gap-6 min-w-0">
          <SequenceCameraPanel 
            controller={controller}
            activeItem={activeItem}
            activeTemplate={activeTemplate}
          />
          
          <SequenceCaptureStatusBar 
            controller={controller} 
            sequenceItems={sequenceItems}
          />
        </div>

        {/* Right Sidebar */}
        <div className="w-full lg:w-[30%] h-full min-h-0">
          <div className="sticky top-6">
            <SequenceProgressSidebar 
              sequenceItems={sequenceItems} 
              templates={templates}
              controller={controller}
            />
          </div>
        </div>

      </div>

      {/* Cancel Modal */}
      <Dialog open={showCancelModal} onOpenChange={(open) => !open && handleCancelModalClose()}>
        <DialogContent className="sm:max-w-md bg-white border border-gray-100 rounded-3xl shadow-xl">
          <DialogHeader>
            <DialogTitle className="text-gray-800 text-xl font-bold">Hủy chuỗi chụp?</DialogTitle>
            <DialogDescription className="text-gray-500 mt-2 text-base">
              Bố cục đang chụp dở sẽ bị hủy bỏ. Các bố cục đã hoàn thành sẽ được giữ lại trong thư viện. Bạn có chắc chắn muốn hủy?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-3 justify-end mt-6">
            <Button 
              variant="outline" 
              className="border-gray-200 text-gray-600 hover:bg-gray-50 rounded-xl px-6 h-11 font-medium" 
              onClick={handleCancelModalClose}
            >
              Quay lại
            </Button>
            <Button 
              className="bg-red-500 hover:bg-red-600 text-white rounded-xl px-6 h-11 font-medium shadow-sm shadow-red-500/20" 
              onClick={handleConfirmCancel}
            >
              Xác nhận hủy
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
