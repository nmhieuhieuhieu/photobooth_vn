'use client';

import React from 'react';
import { Clock3, ImageIcon } from 'lucide-react';
import { Template } from '../domain/template.types';
import { SelectedLayoutSequenceItem } from '../domain/sequence.types';
import { TemplateThumbnailCanvas } from './template-thumbnail-canvas';
import { getCaptureCount } from '../utils/sequence-calculator';

interface SequenceLayoutCardProps {
  item: SelectedLayoutSequenceItem;
  template: Template;
  activeCaptureIndex: number | null;
  isActive: boolean;
  onSlotClick: (sequenceId: string, captureIndex: number) => void;
}

export function SequenceLayoutCard({
  item,
  template,
  activeCaptureIndex,
  isActive,
  onSlotClick,
}: SequenceLayoutCardProps) {
  const captureCount = getCaptureCount(template);

  return (
    <article
      className={`relative min-w-[240px] shrink-0 rounded-[24px] border p-4 transition-all ${
        isActive
          ? 'border-fuchsia-300 bg-white shadow-[0_18px_40px_rgba(192,38,211,0.10)]'
          : 'border-slate-200 bg-white shadow-sm'
      }`}>
      <div className='mb-4 flex items-start justify-between'>
        <div className='flex items-center gap-3'>
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
              isActive ? 'bg-fuchsia-600 text-white' : 'bg-slate-200 text-slate-700'
            }`}>
            {item.order}
          </span>
          <h3 className='truncate text-lg font-semibold tracking-[-0.02em] text-slate-900'>{template.name}</h3>
        </div>
        <div className='rounded-full bg-fuchsia-50 px-3 py-1 text-xs font-semibold text-fuchsia-700'>
          {template.slots?.length || 0} ô ảnh
        </div>
      </div>

      <div className='mb-4 flex justify-center'>
        <TemplateThumbnailCanvas
          template={template}
          countdowns={item.countdowns}
          activeCaptureIndex={isActive ? activeCaptureIndex : null}
          onSlotClick={(captureIndex) => onSlotClick(item.sequenceId, captureIndex)}
        />
      </div>

      <div className='flex items-center justify-center gap-2 text-sm text-slate-500'>
        <span className='inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-3 py-1.5'>
          <ImageIcon className='h-4 w-4' />
          {template.legacySize || 'Dải ảnh tùy chỉnh'}
        </span>
      </div>
    </article>
  );
}
