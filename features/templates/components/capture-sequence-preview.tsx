'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Eye, LayoutTemplate, ListOrdered, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Template } from '../domain/template.types';
import { SelectedLayout } from './../hooks/use-sequence-selection';
import { useCaptureSequenceStore } from '../hooks/use-capture-sequence-store';
import { SequenceLayoutCard } from './sequence-layout-card';
import { CaptureSlotSettingsPanel } from './capture-slot-settings-panel';
import { SequenceSummaryBar } from './sequence-summary-bar';
import { SequenceSimulationModal } from './sequence-simulation-modal';

interface CaptureSequencePreviewProps {
  selectedLayouts: SelectedLayout[];
  templates: Template[];
  onBack: () => void;
  onStartCapture: () => void;
}

export function CaptureSequencePreview({
  selectedLayouts,
  templates,
  onBack,
  onStartCapture,
}: CaptureSequencePreviewProps) {
  const {
    sequenceItems,
    activeSequenceId,
    activeCaptureIndex,
    draftCountdown,
    config,
    initializeSequence,
    selectCapture,
    setDraftCountdown,
    applyCountdown,
    applyToLayout,
    applyToSequence,
    resetCountdown,
  } = useCaptureSequenceStore();

  const [isSimulationOpen, setIsSimulationOpen] = useState(false);

  useEffect(() => {
    initializeSequence(selectedLayouts, templates);
  }, [initializeSequence, selectedLayouts, templates]);

  const orderedSequenceItems = useMemo(
    () => [...sequenceItems].sort((first, second) => first.order - second.order),
    [sequenceItems],
  );

  const templateMap = useMemo(
    () => new Map(templates.map((template) => [template.id, template])),
    [templates],
  );

  const previewCards = useMemo(
    () =>
      orderedSequenceItems.map((item) => ({
        item,
        template: templateMap.get(item.templateId) ?? null,
      })),
    [orderedSequenceItems, templateMap],
  );

  const missingTemplates = previewCards.filter((card) => !card.template);
  const invalidCards = previewCards.filter((card) => card.template && (!card.template.slots || card.template.slots.length === 0));
  const hasSelections = selectedLayouts.length > 0;
  const hasRenderableCards = previewCards.some((card) => card.template && card.template.slots && card.template.slots.length > 0);

  return (
    <div className='flex w-full flex-col gap-6 pb-40'>
      <div className='mb-[-10px]'>
        <Button variant="ghost" className="text-slate-600 font-medium hover:text-fuchsia-700 hover:bg-fuchsia-50 -ml-4" onClick={onBack}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Quay lại chọn bố cục
        </Button>
      </div>
      <div className='flex items-start gap-4'>
        <div className='flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-fuchsia-200 bg-fuchsia-50 text-fuchsia-600 shadow-sm'>
          <Eye className='h-7 w-7' />
        </div>
        <div className='min-w-0'>
          <h2 className='text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-3xl'>Xem trước chuỗi chụp</h2>
          <p className='mt-1 text-sm leading-6 text-slate-500 sm:text-base'>
            Nhấn vào từng ô ảnh để chỉnh thời gian đếm ngược trước khi chụp.
          </p>
        </div>
      </div>

      {(missingTemplates.length > 0 || invalidCards.length > 0) && (
        <div className='rounded-[20px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900'>
          <div className='mb-2 flex items-center gap-2 font-semibold'>
            <AlertCircle className='h-4 w-4' />
            Một số bố cục chưa sẵn sàng để xem trước
          </div>
          {missingTemplates.length > 0 && (
            <p>Không tìm thấy dữ liệu template cho {missingTemplates.length} mục đã chọn. Hãy kiểm tra lại template nguồn.</p>
          )}
          {invalidCards.length > 0 && (
            <p>{missingTemplates.length > 0 ? 'Ngoài ra, ' : ''}có {invalidCards.length} template chưa có slot nên không thể render thumbnail.</p>
          )}
        </div>
      )}

      <style>{`
        @media (min-width: 1024px) {
          .preview-desktop-grid {
            grid-template-columns: minmax(0, 7fr) minmax(320px, 3fr) !important;
          }
        }
      `}</style>
      <div className='preview-desktop-grid grid grid-cols-1 items-start gap-6'>
        <section className='min-w-0 rounded-[24px] border border-slate-200 bg-white/92 p-5 shadow-[0_18px_40px_rgba(15,23,42,0.06)] sm:p-6'>
          <div className='mb-5 flex items-center gap-3'>
            <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-fuchsia-50 text-fuchsia-600'>
              <ListOrdered className='h-5 w-5' />
            </div>
            <div>
              <h3 className='text-lg font-semibold text-slate-900'>Thứ tự chụp</h3>
            </div>
          </div>

          {hasRenderableCards ? (
            <div className='flex items-center gap-4 overflow-x-auto pb-4'>
              {previewCards.map((card, index) => {
                if (!card.template) {
                  return (
                    <div
                      key={card.item.sequenceId}
                      className='min-w-[240px] shrink-0 rounded-[20px] border border-dashed border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900'>
                      Không tìm thấy template cho mục thứ {card.item.order}. Template ID: <code>{card.item.templateId}</code>
                    </div>
                  );
                }

                if (!card.template.slots || card.template.slots.length === 0) {
                  return (
                    <div
                      key={card.item.sequenceId}
                      className='min-w-[240px] shrink-0 rounded-[20px] border border-dashed border-slate-200 bg-slate-50 px-5 py-4 text-sm text-slate-600'>
                      Template <strong>{card.template.name}</strong> chưa có slot để render thumbnail.
                    </div>
                  );
                }

                return (
                  <React.Fragment key={card.item.sequenceId}>
                    <SequenceLayoutCard
                      item={card.item}
                      template={card.template}
                      activeCaptureIndex={activeSequenceId === card.item.sequenceId ? activeCaptureIndex : null}
                      isActive={activeSequenceId === card.item.sequenceId}
                      onSlotClick={selectCapture}
                    />
                    {index < previewCards.length - 1 && <ArrowRight className='h-6 w-6 shrink-0 text-slate-300' />}
                  </React.Fragment>
                );
              })}
            </div>
          ) : (
            <div className='flex min-h-[320px] flex-col items-center justify-center rounded-[20px] border border-dashed border-slate-200 bg-slate-50/80 px-6 text-center'>
              <div className='mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white text-slate-300 shadow-sm'>
                <LayoutTemplate className='h-8 w-8' />
              </div>
              <h4 className='mb-2 text-lg font-semibold text-slate-900'>
                {hasSelections ? 'Chưa render được bố cục nào' : 'Chưa có bố cục nào được chọn'}
              </h4>
              <p className='max-w-xl text-sm leading-6 text-slate-500'>
                {hasSelections
                  ? 'Danh sách đã chọn hiện chưa có template hoặc slot hợp lệ để hiển thị. Hãy kiểm tra lại dữ liệu template.'
                  : 'Quay lại bước trước và chọn ít nhất một bố cục để tiếp tục xem trước chuỗi chụp.'}
              </p>
            </div>
          )}
        </section>

        <aside className='min-w-0 lg:sticky lg:top-24'>
          <CaptureSlotSettingsPanel
            sequenceItems={orderedSequenceItems}
            templates={templates}
            activeSequenceId={activeSequenceId}
            activeCaptureIndex={activeCaptureIndex}
            draftCountdown={draftCountdown}
            onSelectCapture={selectCapture}
            onDraftChange={setDraftCountdown}
            onApply={applyCountdown}
            onApplyLayout={applyToLayout}
            onApplySequence={applyToSequence}
            onReset={resetCountdown}
          />
        </aside>
      </div>

      <SequenceSummaryBar
        sequenceItems={orderedSequenceItems}
        templates={templates}
        config={config}
        onBack={onBack}
        onPreview={() => setIsSimulationOpen(true)}
        onStartCapture={onStartCapture}
      />

      <SequenceSimulationModal
        isOpen={isSimulationOpen}
        onOpenChange={setIsSimulationOpen}
        sequenceItems={orderedSequenceItems}
        templates={templates}
        config={config}
      />
    </div>
  );
}
