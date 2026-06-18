'use client';

import React from 'react';
import { Camera, Image as ImageIcon, Clock, Play, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SelectedLayoutSequenceItem, CaptureSequenceConfig } from '../domain/sequence.types';
import { Template } from '../domain/template.types';
import { getCaptureCount, calculateEstimatedDuration } from '../utils/sequence-calculator';

interface SequenceSummaryBarProps {
  sequenceItems: SelectedLayoutSequenceItem[];
  templates: Template[];
  config: CaptureSequenceConfig;
  onBack: () => void;
  onPreview: () => void;
  onStartCapture: () => void;
}

export function SequenceSummaryBar({
  sequenceItems,
  templates,
  config,
  onBack,
  onPreview,
  onStartCapture,
}: SequenceSummaryBarProps) {
  
  const totalLayouts = sequenceItems.length;
  
  const totalCaptures = sequenceItems.reduce((acc, item) => {
    const t = templates.find(temp => temp.id === item.templateId);
    return acc + (t ? getCaptureCount(t) : 0);
  }, 0);

  const estimatedSeconds = calculateEstimatedDuration(sequenceItems, templates, config);

  return (
    <div className="sticky bottom-4 z-40 bg-white/95 backdrop-blur-md border border-gray-200 shadow-xl rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 mt-8">
      
      {/* Left side: Stats */}
      <div className="flex items-center divide-x divide-gray-200 w-full sm:w-auto">
        <div className="px-4 first:pl-0 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center shrink-0">
            <ImageIcon className="w-5 h-5 text-indigo-500" />
          </div>
          <div>
            <div className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Đã chọn</div>
            <div className="font-bold text-gray-900 leading-tight">{totalLayouts} bố cục</div>
          </div>
        </div>

        <div className="px-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-pink-50 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5 text-pink-500" />
          </div>
          <div>
            <div className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Tổng số</div>
            <div className="font-bold text-gray-900 leading-tight">{totalCaptures} lần chụp</div>
          </div>
        </div>

        <div className="px-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-purple-500" />
          </div>
          <div>
            <div className="text-[10px] text-gray-500 font-medium uppercase tracking-wider">Ước tính</div>
            <div className="font-bold text-gray-900 leading-tight">~ {estimatedSeconds} giây</div>
          </div>
        </div>
      </div>

      {/* Right side: Actions */}
      <div className="flex items-center gap-3 w-full sm:w-auto mt-4 sm:mt-0">
        <Button variant="outline" className="border-purple-200 text-purple-700 hover:bg-purple-50 font-medium" onClick={onPreview}>
          <Play className="w-4 h-4 mr-2" />
          Xem thử chuỗi
        </Button>
        <Button
          className='min-w-[200px] h-12 sm:h-14 rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 px-6 sm:px-8 text-base font-semibold text-white shadow-[0_14px_30px_rgba(192,38,211,0.2)] hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700 transition-all disabled:opacity-50 disabled:grayscale'
          disabled={sequenceItems.length === 0}
          onClick={onStartCapture}>
          <Camera className='mr-2 h-5 w-5' />
          Bắt đầu chụp chuỗi
        </Button>
      </div>

    </div>
  );
}
