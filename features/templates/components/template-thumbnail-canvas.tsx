'use client';

import React from 'react';
import { Template } from '../domain/template.types';
import { CaptureCountdown } from '../domain/sequence.types';
import { getSlotsInCaptureOrder } from '../utils/sequence-calculator';

interface TemplateThumbnailCanvasProps {
  template: Template;
  countdowns?: CaptureCountdown[];
  activeCaptureIndex?: number | null;
  onSlotClick?: (captureIndex: number) => void;
  className?: string;
  isSimulating?: boolean;
  maxWidth?: number;
  maxHeight?: number;
}

const DEFAULT_PREVIEW_WIDTH = 200;

export function TemplateThumbnailCanvas({
  template,
  countdowns = [],
  activeCaptureIndex,
  onSlotClick,
  className = '',
  isSimulating = false,
  maxWidth,
  maxHeight,
}: TemplateThumbnailCanvasProps) {
  if (!template.canvas || !template.slots || template.slots.length === 0) {
    return (
      <div
        className={`flex min-h-[180px] items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 text-center text-sm text-slate-500 ${className}`}>
        Bố cục này chưa có dữ liệu slot để xem trước.
      </div>
    );
  }

  let previewWidth = DEFAULT_PREVIEW_WIDTH;
  let previewHeight = Math.round((template.canvas.height / template.canvas.width) * previewWidth);

  if (maxWidth && maxHeight) {
    const availableWidth = Math.max(maxWidth - 16, 10);
    const availableHeight = Math.max(maxHeight - 16, 10);
    const templateRatio = template.canvas.width / template.canvas.height;
    
    if (availableWidth / templateRatio <= availableHeight) {
      previewWidth = availableWidth;
      previewHeight = Math.round(previewWidth / templateRatio);
    } else {
      previewHeight = availableHeight;
      previewWidth = Math.round(previewHeight * templateRatio);
    }
  }

  const scaleX = previewWidth / template.canvas.width;
  const scaleY = previewHeight / template.canvas.height;
  const slotsInCaptureOrder = getSlotsInCaptureOrder(template);
  const captureIndexBySlotId = new Map(slotsInCaptureOrder.map((slot, index) => [slot.id, index]));

  return (
    <div
      className={`overflow-visible rounded-2xl border border-fuchsia-100 bg-white p-3 shadow-sm ${className}`}>
      <div className='mx-auto overflow-visible rounded-xl bg-slate-50 p-2 shadow-inner' style={{ width: previewWidth + 16 }}>
        <div
          className='relative mx-auto overflow-hidden rounded-lg bg-white'
          style={{ width: previewWidth, height: previewHeight }}>
          {template.slots.map((slot) => {
            const captureIndex = captureIndexBySlotId.get(slot.id) ?? slot.captureIndex;
            const isActive = activeCaptureIndex === captureIndex;
            const countdown = countdowns.find((item) => item.captureIndex === captureIndex)?.seconds;

            return (
              <button
                key={slot.id}
                type='button'
                onClick={() => onSlotClick?.(captureIndex ?? 0)}
                style={{
                  left: slot.x * scaleX,
                  top: slot.y * scaleY,
                  width: slot.width * scaleX,
                  height: slot.height * scaleY,
                  borderRadius: Math.max((slot.borderRadius ?? 24) * Math.min(scaleX, scaleY), 8),
                  transform: `rotate(${slot.rotation ?? 0}deg)`,
                }}
                className={`absolute flex items-center justify-center border text-center transition-all ${
                  isActive
                    ? 'z-10 border-fuchsia-500 bg-fuchsia-100 shadow-[0_10px_25px_rgba(192,38,211,0.18)]'
                    : 'border-slate-300 bg-slate-200/90 hover:border-fuchsia-300 hover:bg-fuchsia-50'
                } ${isSimulating && isActive ? 'animate-pulse' : ''}`}>
                <span
                  className={`flex min-h-7 min-w-7 items-center justify-center rounded-full px-2 text-[11px] font-semibold ${
                    isActive ? 'bg-fuchsia-600 text-white' : 'bg-white/90 text-slate-700'
                  }`}>
                  {countdown ?? 0}s
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
