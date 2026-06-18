import React from 'react';
import { Button } from '@/components/ui/button';
import { LayoutTemplate, Camera, Pause, Play, X, Loader2 } from 'lucide-react';
import { Template } from '../../domain/template.types';

interface SequenceCaptureTopBarProps {
  controller: any;
  sequenceItems: any[];
  templates: Template[];
  onCancelClick: () => void;
}

export function SequenceCaptureTopBar({ controller, sequenceItems, templates, onCancelClick }: SequenceCaptureTopBarProps) {
  const currentItemIndex = sequenceItems.findIndex(item => item.sequenceId === controller.activeSequenceId);
  const activeItem = sequenceItems[currentItemIndex];
  const activeTemplate = activeItem ? templates.find(t => t.id === activeItem.templateId) : null;

  const currentCapture = Math.min(controller.activeCapturePosition + 1, controller.captureIndexes.length);
  const totalLayoutCaptures = controller.captureIndexes.length;

  const getStatusDisplay = () => {
    switch (controller.status) {
      case 'idle':
      case 'preparing':
        return { text: 'Đang chuẩn bị', color: 'text-gray-500', dot: 'bg-gray-500' };
      case 'countdown':
        return { text: 'Chuẩn bị chụp', color: 'text-purple-600', dot: 'bg-purple-600' };
      case 'capturing':
        return { text: 'Đang chụp', color: 'text-purple-600', dot: 'bg-purple-600' };
      case 'reviewing':
        return { text: 'Đang xem xét', color: 'text-orange-500', dot: 'bg-orange-500' };
      case 'rendering':
      case 'switching-layout':
        return { text: 'Đang xử lý', color: 'text-blue-500', dot: 'bg-blue-500' };
      case 'completed':
        return { text: 'Hoàn tất', color: 'text-green-500', dot: 'bg-green-500' };
      case 'error':
        return { text: 'Lỗi', color: 'text-red-500', dot: 'bg-red-500' };
      case 'paused':
        return { text: 'Đã tạm dừng', color: 'text-orange-500', dot: 'bg-orange-500' };
      default:
        return { text: controller.status, color: 'text-gray-500', dot: 'bg-gray-500' };
    }
  };

  const statusDisplay = getStatusDisplay();
  const isProcessing = controller.status === 'rendering' || controller.status === 'switching-layout';

  const handlePauseResume = () => {
    if (controller.status === 'paused') controller.resumeSequence();
    else controller.pauseSequence();
  };

  return (
    <div className="w-full bg-white rounded-2xl shadow-sm border border-purple-100 p-4 flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        
        {/* Title */}
        <div className="flex items-center gap-2 px-2 shrink-0">
          <div className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-pulse"></div>
          <span className="font-bold text-sm tracking-widest uppercase text-gray-800">Đang chụp chuỗi</span>
        </div>

        <div className="hidden sm:block w-px h-10 bg-gray-200"></div>

        {/* Layout Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
            <LayoutTemplate className="w-5 h-5" />
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Bố cục</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-gray-900 text-base">{currentItemIndex + 1} / {sequenceItems.length}</span>
              <span className="text-[13px] text-gray-500 font-medium">• {activeTemplate?.name || '---'}</span>
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px h-10 bg-gray-200"></div>

        {/* Capture Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Lần chụp</span>
            <div className="flex items-baseline gap-1.5">
              <span className="font-bold text-gray-900 text-base">{currentCapture}</span>
              <span className="text-[13px] text-gray-500 font-medium">/ {totalLayoutCaptures}</span>
            </div>
          </div>
        </div>

        <div className="hidden sm:block w-px h-10 bg-gray-200"></div>

        {/* Status Info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-600 shrink-0">
            {isProcessing ? <Loader2 className="w-5 h-5 animate-spin text-purple-600" /> : <Play className="w-5 h-5 text-green-600" />}
          </div>
          <div className="flex flex-col justify-center">
            <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Trạng thái</span>
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${statusDisplay.dot}`} />
              <span className={`font-bold text-sm ${statusDisplay.color}`}>{statusDisplay.text}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3 ml-auto">
        <Button 
          variant="outline" 
          onClick={handlePauseResume}
          disabled={isProcessing || controller.status === 'completed'}
          className="rounded-xl px-5 h-11 border-purple-200 text-purple-700 hover:bg-purple-50 font-semibold transition-colors"
        >
          {controller.status === 'paused' ? (
            <><Play className="w-4 h-4 mr-2" /> Tiếp tục</>
          ) : (
            <><Pause className="w-4 h-4 mr-2" /> Tạm dừng</>
          )}
        </Button>
        
        <Button 
          variant="outline" 
          onClick={onCancelClick}
          className="rounded-xl px-5 h-11 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold transition-colors"
        >
          <X className="w-4 h-4 mr-2" /> Hủy chuỗi
        </Button>
      </div>
    </div>
  );
}
