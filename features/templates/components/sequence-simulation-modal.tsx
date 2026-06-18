'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, Square, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { SelectedLayoutSequenceItem, CaptureSequenceConfig } from '../domain/sequence.types';
import { Template } from '../domain/template.types';
import { getUniqueCaptureIndexes } from '../utils/sequence-calculator';
import { TemplateThumbnailCanvas } from './template-thumbnail-canvas';

interface SequenceSimulationModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  sequenceItems: SelectedLayoutSequenceItem[];
  templates: Template[];
  config: CaptureSequenceConfig;
}

export function SequenceSimulationModal({
  isOpen,
  onOpenChange,
  sequenceItems,
  templates,
  config,
}: SequenceSimulationModalProps) {
  
  const [status, setStatus] = useState<'idle' | 'playing' | 'paused' | 'finished'>('idle');
  const [currentSequenceIndex, setCurrentSequenceIndex] = useState(0);
  const [currentCaptureIdx, setCurrentCaptureIdx] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [phase, setPhase] = useState<'countdown' | 'processing' | 'between_layouts'>('countdown');

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      handleStop();
    }
  }, [isOpen]);

  useEffect(() => {
    if (status === 'playing') {
      timerRef.current = setTimeout(tick, 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  });

  const handleStart = () => {
    if (sequenceItems.length === 0) return;
    setCurrentSequenceIndex(0);
    setCurrentCaptureIdx(0);
    
    // Load first countdown
    const firstItem = sequenceItems[0];
    const firstTemp = templates.find(t => t.id === firstItem.templateId);
    if (!firstTemp) return;
    
    const uniqueIndexes = getUniqueCaptureIndexes(firstTemp);
    const countdown = firstItem.countdowns.find(c => c.captureIndex === uniqueIndexes[0])?.seconds || config.defaultCountdownSeconds;
    
    setRemainingSeconds(countdown);
    setPhase('countdown');
    setStatus('playing');
  };

  const tick = () => {
    if (remainingSeconds > 1) {
      setRemainingSeconds(prev => prev - 1);
      return;
    }

    // Time is up, move to next phase
    if (phase === 'countdown') {
      setPhase('processing');
      setRemainingSeconds(config.processingSeconds || 1);
    } else if (phase === 'processing') {
      advanceToNextCapture();
    } else if (phase === 'between_layouts') {
      setPhase('countdown');
      loadCountdownForCurrent();
    }
  };

  const advanceToNextCapture = () => {
    const currentItem = sequenceItems[currentSequenceIndex];
    const currentTemp = templates.find(t => t.id === currentItem.templateId);
    if (!currentTemp) return;

    const uniqueIndexes = getUniqueCaptureIndexes(currentTemp);

    if (currentCaptureIdx < uniqueIndexes.length - 1) {
      // Next capture in same layout
      setCurrentCaptureIdx(prev => prev + 1);
      setPhase('countdown');
      const nextIdx = uniqueIndexes[currentCaptureIdx + 1];
      const countdown = currentItem.countdowns.find(c => c.captureIndex === nextIdx)?.seconds || config.defaultCountdownSeconds;
      // Add delay between captures to countdown, or just jump to next countdown
      setRemainingSeconds(countdown);
    } else {
      // End of layout
      if (currentSequenceIndex < sequenceItems.length - 1) {
        // Move to next layout
        setCurrentSequenceIndex(prev => prev + 1);
        setCurrentCaptureIdx(0);
        setPhase('between_layouts');
        setRemainingSeconds(config.betweenLayoutsSeconds || 2);
      } else {
        // End of sequence
        setStatus('finished');
      }
    }
  };

  const loadCountdownForCurrent = () => {
    const item = sequenceItems[currentSequenceIndex];
    const temp = templates.find(t => t.id === item.templateId);
    if (!temp) return;
    const uniqueIndexes = getUniqueCaptureIndexes(temp);
    const idx = uniqueIndexes[currentCaptureIdx];
    const countdown = item.countdowns.find(c => c.captureIndex === idx)?.seconds || config.defaultCountdownSeconds;
    setRemainingSeconds(countdown);
  };

  const handlePause = () => setStatus('paused');
  const handleResume = () => setStatus('playing');
  const handleStop = () => {
    setStatus('idle');
    setCurrentSequenceIndex(0);
    setCurrentCaptureIdx(0);
    setPhase('countdown');
    if (timerRef.current) clearTimeout(timerRef.current);
  };

  const currentItem = sequenceItems[currentSequenceIndex];
  const currentTemplate = currentItem ? templates.find(t => t.id === currentItem.templateId) : null;
  const uniqueIndexes = currentTemplate ? getUniqueCaptureIndexes(currentTemplate) : [];
  const activeCaptureIndex = uniqueIndexes[currentCaptureIdx];

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-gray-900 border-none text-white p-0 overflow-hidden flex flex-col h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800">
          <h2 className="text-xl font-bold">Xem thử chuỗi chụp</h2>
          <button onClick={() => onOpenChange(false)} className="text-gray-400 hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 relative">
          
          {status === 'idle' && (
            <div className="text-center">
              <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto mb-6">
                <Play className="w-10 h-10 text-white ml-2" />
              </div>
              <h3 className="text-2xl font-bold mb-2">Bắt đầu mô phỏng</h3>
              <p className="text-gray-400 mb-8 max-w-md">
                Hệ thống sẽ chạy thử toàn bộ chuỗi chụp {sequenceItems.length} bố cục để bạn kiểm tra thời gian đếm ngược.
              </p>
              <Button onClick={handleStart} size="lg" className="bg-purple-600 hover:bg-purple-700 text-white px-8">
                Chạy mô phỏng
              </Button>
            </div>
          )}

          {status === 'finished' && (
            <div className="text-center">
              <div className="w-20 h-20 bg-green-900/50 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-4xl">🎉</span>
              </div>
              <h3 className="text-2xl font-bold mb-2">Hoàn tất mô phỏng</h3>
              <p className="text-gray-400 mb-8">
                Chuỗi chụp đã kết thúc.
              </p>
              <Button onClick={handleStart} size="lg" className="bg-purple-600 hover:bg-purple-700 text-white px-8">
                Xem lại
              </Button>
            </div>
          )}

          {(status === 'playing' || status === 'paused') && currentTemplate && (
            <div className="flex flex-col items-center w-full max-w-2xl">
              <div className="mb-8 flex flex-col items-center">
                <h3 className="text-xl font-bold text-gray-200">
                  Bố cục {currentSequenceIndex + 1}/{sequenceItems.length}: {currentTemplate.name}
                </h3>
                <p className="text-gray-400 mt-2">
                  Đang chụp lần {currentCaptureIdx + 1}/{uniqueIndexes.length}
                </p>
              </div>

              <div className="relative w-full max-w-md mx-auto aspect-video flex items-center justify-center mb-8">
                <TemplateThumbnailCanvas
                  template={currentTemplate}
                  countdowns={currentItem.countdowns}
                  activeCaptureIndex={phase === 'countdown' ? activeCaptureIndex : null}
                  isSimulating={phase === 'countdown'}
                  className="max-h-[50vh] w-auto h-full"
                />

                {/* Overlay Text */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
                  {phase === 'countdown' && (
                    <span className="text-8xl font-black text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.8)]">
                      {remainingSeconds}
                    </span>
                  )}
                  {phase === 'processing' && (
                    <span className="text-3xl font-bold text-white drop-shadow-md bg-black/50 px-6 py-3 rounded-full backdrop-blur-sm">
                      Đang xử lý ảnh...
                    </span>
                  )}
                  {phase === 'between_layouts' && (
                    <span className="text-2xl font-bold text-white drop-shadow-md bg-purple-600/80 px-6 py-3 rounded-full backdrop-blur-sm">
                      Chuẩn bị bố cục tiếp theo ({remainingSeconds}s)
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Controls Footer */}
        <div className="bg-gray-950 p-4 border-t border-gray-800 flex items-center justify-center gap-4">
          <Button 
            variant="outline" 
            size="icon" 
            className="w-12 h-12 rounded-full border-gray-700 text-gray-300 hover:text-white hover:bg-gray-800"
            onClick={handleStop}
            disabled={status === 'idle'}
          >
            <Square className="w-5 h-5" />
          </Button>

          {status === 'playing' ? (
            <Button 
              size="icon" 
              className="w-16 h-16 rounded-full bg-purple-600 hover:bg-purple-700 text-white shadow-[0_0_20px_rgba(147,51,234,0.3)]"
              onClick={handlePause}
            >
              <Pause className="w-8 h-8" />
            </Button>
          ) : (
            <Button 
              size="icon" 
              className="w-16 h-16 rounded-full bg-purple-600 hover:bg-purple-700 text-white shadow-[0_0_20px_rgba(147,51,234,0.3)]"
              onClick={status === 'paused' ? handleResume : handleStart}
              disabled={sequenceItems.length === 0}
            >
              <Play className="w-8 h-8 ml-1" />
            </Button>
          )}
        </div>

      </DialogContent>
    </Dialog>
  );
}
