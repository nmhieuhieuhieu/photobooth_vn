'use client';

import React from 'react';
import { Settings2, RotateCcw, Check, Copy, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { SelectedLayoutSequenceItem } from '../domain/sequence.types';
import { Template } from '../domain/template.types';
import { getUniqueCaptureIndexes, getCaptureCount } from '../utils/sequence-calculator';
import { toast } from '@/hooks/use-toast';

interface CaptureSlotSettingsPanelProps {
  sequenceItems: SelectedLayoutSequenceItem[];
  templates: Template[];
  activeSequenceId: string | null;
  activeCaptureIndex: number | null;
  draftCountdown: number;
  onSelectCapture: (sequenceId: string, captureIndex: number) => void;
  onDraftChange: (seconds: number) => void;
  onApply: () => void;
  onApplyLayout: (sequenceId: string) => void;
  onApplySequence: () => void;
  onReset: () => void;
}

export function CaptureSlotSettingsPanel({
  sequenceItems,
  templates,
  activeSequenceId,
  activeCaptureIndex,
  draftCountdown,
  onSelectCapture,
  onDraftChange,
  onApply,
  onApplyLayout,
  onApplySequence,
  onReset,
}: CaptureSlotSettingsPanelProps) {
  
  if (!activeSequenceId || activeCaptureIndex === null) {
    return (
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col items-center justify-center text-center min-h-[400px]">
        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mb-4">
          <Settings2 className="w-8 h-8 text-gray-300" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 mb-2">Chỉnh ô ảnh</h3>
        <p className="text-sm text-gray-500">
          Nhấn vào một ô ảnh bên trái để tùy chỉnh thời gian đếm ngược.
        </p>
      </div>
    );
  }

  const activeItem = sequenceItems.find(i => i.sequenceId === activeSequenceId);
  const activeTemplate = activeItem ? templates.find(t => t.id === activeItem.templateId) : null;
  
  if (!activeItem || !activeTemplate) return null;

  const uniqueIndexes = getUniqueCaptureIndexes(activeTemplate);

  const handleApply = () => {
    onApply();
    toast({ title: 'Đã áp dụng thời gian chụp cho ô này.' });
  };

  const handleApplyLayout = () => {
    onApplyLayout(activeSequenceId);
    toast({ title: 'Đã áp dụng thời gian chụp cho toàn bộ bố cục này.' });
  };

  const handleApplySequence = () => {
    onApplySequence();
    toast({ title: 'Đã áp dụng thời gian chụp cho tất cả bố cục trong chuỗi.' });
  };

  const handleReset = () => {
    onReset();
    toast({ title: 'Đã khôi phục thời gian đếm ngược mặc định.' });
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center gap-3 mb-6">
        <Settings2 className="w-5 h-5 text-purple-600" />
        <h3 className="text-lg font-bold text-gray-900">Chỉnh ô ảnh</h3>
      </div>

      <div className="bg-purple-50/50 border border-purple-100 rounded-lg p-3 flex items-start gap-2.5 mb-6">
        <div className="w-5 h-5 rounded-full bg-purple-100 flex items-center justify-center shrink-0 mt-0.5">
          <span className="text-purple-600 font-bold text-[10px]">i</span>
        </div>
        <p className="text-xs text-purple-800 leading-relaxed">
          Nhấn vào ô ảnh để tùy chỉnh thời gian đếm ngược cho từng lần chụp.
        </p>
      </div>

      {/* Selectors */}
      <div className="space-y-4 mb-8">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Bố cục</label>
          <select 
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2.5 outline-none"
            value={activeSequenceId}
            onChange={(e) => {
              const newSeqId = e.target.value;
              const newItem = sequenceItems.find(i => i.sequenceId === newSeqId);
              const newTemp = templates.find(t => t.id === newItem?.templateId);
              const firstIndex = newTemp ? getUniqueCaptureIndexes(newTemp)[0] : 0;
              onSelectCapture(newSeqId, firstIndex);
            }}
          >
            {sequenceItems.map(item => {
              const t = templates.find(temp => temp.id === item.templateId);
              return (
                <option key={item.sequenceId} value={item.sequenceId}>
                  {item.order}. {t?.name || 'Unknown'}
                </option>
              );
            })}
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Lần chụp</label>
          <select 
            className="w-full bg-white border border-gray-200 text-gray-900 text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block p-2.5 outline-none"
            value={activeCaptureIndex}
            onChange={(e) => onSelectCapture(activeSequenceId, Number(e.target.value))}
          >
            {uniqueIndexes.map((idx, i) => (
              <option key={idx} value={idx}>
                Lần chụp {i + 1} / {uniqueIndexes.length}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Countdown Slider */}
      <div className="mb-8">
        <div className="flex justify-between items-end mb-4">
          <label className="block text-sm font-semibold text-gray-700">Thời gian đếm ngược</label>
          <span className="text-xl font-bold text-purple-600">{draftCountdown} giây</span>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 focus:outline-none"
            onClick={() => onDraftChange(Math.max(1, draftCountdown - 1))}
          >
            -
          </button>
          <div className="flex-1">
            <Slider
              value={[draftCountdown]}
              min={1}
              max={10}
              step={1}
              onValueChange={(val) => onDraftChange(val[0])}
              className="[&_[role=slider]]:bg-purple-600 [&_[role=slider]]:border-purple-600 [&_.bg-primary]:bg-purple-600"
            />
          </div>
          <button 
            className="w-8 h-8 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50 hover:text-gray-900 focus:outline-none"
            onClick={() => onDraftChange(Math.min(10, draftCountdown + 1))}
          >
            +
          </button>
        </div>
        <div className="text-center text-xs text-gray-400 mt-2">Khoảng 1 - 10 giây</div>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        <Button 
          className="w-full bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white shadow-md font-semibold text-base py-6"
          onClick={handleApply}
        >
          <Check className="w-5 h-5 mr-2" />
          Áp dụng
        </Button>
        
        <div className="grid grid-cols-2 gap-3">
          <Button variant="outline" className="w-full text-gray-600" onClick={handleReset}>
            <RotateCcw className="w-4 h-4 mr-2" />
            Đặt lại
          </Button>
          <Button variant="outline" className="w-full text-gray-600 text-xs px-2" onClick={handleApplyLayout}>
            <Layers className="w-4 h-4 mr-1 shrink-0" />
            Áp dụng cho bố cục
          </Button>
        </div>
        
        <Button variant="outline" className="w-full text-gray-600 border-dashed" onClick={handleApplySequence}>
          <Copy className="w-4 h-4 mr-2" />
          Áp dụng cho tất cả bố cục trong chuỗi
        </Button>
      </div>
    </div>
  );
}
