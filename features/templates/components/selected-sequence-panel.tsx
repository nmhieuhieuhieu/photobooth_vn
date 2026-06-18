'use client';

import React from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, X } from 'lucide-react';
import { Template } from '@/features/templates/domain/template.types';
import { SelectedLayout } from '../hooks/use-sequence-selection';

interface SortableItemProps {
  id: string;
  layout: SelectedLayout;
  template: Template;
  onRemove: (sequenceId: string) => void;
}

function SortableItem({ id, layout, template, onRemove }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 10 : 1,
    opacity: isDragging ? 0.8 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex items-center gap-3 p-3 bg-white border rounded-xl shadow-sm group transition-all ${
        isDragging ? 'border-indigo-400 shadow-md ring-1 ring-indigo-400' : 'border-gray-100 hover:border-gray-200'
      }`}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing p-1 text-gray-400 hover:text-gray-600 rounded"
      >
        <GripVertical className="w-5 h-5" />
      </div>

      {/* Thumbnail (Simplified) */}
      <div className="w-12 h-12 shrink-0 bg-gray-50 border border-gray-100 rounded flex flex-col justify-center items-center overflow-hidden">
        {template.legacyLayout === 'single' ? (
          <div className="w-8 h-8 bg-gray-300 rounded-sm" />
        ) : template.legacyLayout === 'grid' ? (
          <div className="grid grid-cols-2 gap-0.5 w-8 h-8">
            <div className="bg-gray-300 rounded-sm" />
            <div className="bg-gray-300 rounded-sm" />
            <div className="bg-gray-300 rounded-sm" />
            <div className="bg-gray-300 rounded-sm" />
          </div>
        ) : (
          <div className="flex flex-col gap-0.5 h-8 w-6">
            <div className="flex-1 bg-gray-300 rounded-sm" />
            <div className="flex-1 bg-gray-300 rounded-sm" />
            <div className="flex-1 bg-gray-300 rounded-sm" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm text-gray-900 truncate">{template.name}</h4>
        <div className="flex items-center gap-2 mt-0.5">
          <span className="text-[11px] text-gray-500">{template.captureSettings?.totalPhotos || template.slots.length} ảnh</span>
          <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full whitespace-nowrap">
            {template.legacySize || 'Tùy chỉnh'}
          </span>
        </div>
      </div>

      {/* Order Badge */}
      <div className="w-6 h-6 shrink-0 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm">
        {layout.order}
      </div>

      {/* Remove Button (shows on hover or active) */}
      <button
        onClick={() => onRemove(layout.sequenceId)}
        className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-gray-200 text-gray-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

interface SelectedSequencePanelProps {
  selectedLayouts: SelectedLayout[];
  templates: Template[];
  onRemove: (sequenceId: string) => void;
  onReorder: (oldIndex: number, newIndex: number) => void;
}

export function SelectedSequencePanel({
  selectedLayouts,
  templates,
  onRemove,
  onReorder,
}: SelectedSequencePanelProps) {
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = selectedLayouts.findIndex((l) => l.sequenceId === active.id);
      const newIndex = selectedLayouts.findIndex((l) => l.sequenceId === over.id);
      onReorder(oldIndex, newIndex);
    }
  };

  return (
    <div className="bg-white rounded-[20px] border border-gray-100 shadow-sm p-5 sm:p-6 flex flex-col h-full sticky top-4">
      <div className="mb-5">
        <h3 className="text-lg font-bold text-gray-900">
          Đã chọn <span className="text-indigo-600">{selectedLayouts.length}</span> bố cục
        </h3>
        <p className="text-sm text-gray-500 mt-1">Thứ tự chụp sẽ được thực hiện từ trên xuống.</p>
      </div>

      {selectedLayouts.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 border-2 border-dashed border-gray-100 rounded-xl bg-gray-50/50">
          <div className="w-12 h-12 bg-indigo-50 rounded-full flex items-center justify-center mb-3">
            <span className="text-indigo-300 font-medium text-lg">0</span>
          </div>
          <p className="text-sm font-medium text-gray-600 mb-1">Chưa có bố cục nào</p>
          <p className="text-xs text-gray-400">Hãy chọn bố cục từ danh sách bên trái</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1 -mr-1 custom-scrollbar">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={selectedLayouts.map(l => l.sequenceId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-3 pb-2">
                {selectedLayouts.map((layout) => {
                  const template = templates.find((t) => t.id === layout.templateId);
                  if (!template) return null;
                  
                  return (
                    <SortableItem
                      key={layout.sequenceId}
                      id={layout.sequenceId}
                      layout={layout}
                      template={template}
                      onRemove={onRemove}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        </div>
      )}

      <div className="mt-5 pt-4 border-t border-gray-100">
        <div className="bg-indigo-50/50 border border-indigo-100 rounded-lg p-3 flex items-start gap-2.5">
          <div className="w-5 h-5 rounded-full bg-indigo-100 flex items-center justify-center shrink-0 mt-0.5">
            <span className="text-indigo-600 font-bold text-[10px]">i</span>
          </div>
          <p className="text-xs text-indigo-800 leading-relaxed">
            Mỗi bố cục sẽ được chụp và lưu riêng rẽ theo thứ tự này.
          </p>
        </div>
      </div>
    </div>
  );
}
