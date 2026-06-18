'use client';

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Check, Edit2, Plus, Trash2 } from 'lucide-react';
import { Template } from '@/features/templates/domain/template.types';
import { useTemplates } from '@/features/templates/hooks/use-template-repository';
import { DeleteTemplateDialog } from '@/components/delete-template-dialog';
import { SelectedLayout } from '@/features/templates/hooks/use-sequence-selection';
import { TemplateCardThumbnail } from '@/features/templates/components/template-card-thumbnail';

interface TemplateSelectorProps {
  templates: Template[];
  selectedLayouts: SelectedLayout[];
  onToggleSelection: (templateId: string) => void;
}

const DEFAULT_TEMPLATE_IDS = ['4x1', '3x1', '2x3', '2x2', '1x1'];
const isDefaultTemplate = (id: string) => DEFAULT_TEMPLATE_IDS.includes(id);

export default function TemplateSelector({
  templates,
  selectedLayouts,
  onToggleSelection,
}: TemplateSelectorProps) {
  const router = useRouter();
  const { deleteTemplate } = useTemplates();
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; templateId: string } | null>(null);
  const [templateToDelete, setTemplateToDelete] = useState<Template | null>(null);

  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, templateId: string) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, templateId });
  };

  const handleConfirmDelete = async () => {
    if (!templateToDelete) return;
    await deleteTemplate(templateToDelete.id);
    setTemplateToDelete(null);
  };

  return (
    <div className='flex flex-col gap-8'>
      <div className='grid grid-cols-2 md:grid-cols-3 gap-4'>
        {templates.map((template) => {
          // Find if this template is selected
          const layoutSelection = selectedLayouts.find(l => l.templateId === template.id);
          const isSelected = !!layoutSelection;
          
          return (
            <div
              key={template.id}
              className={`
                relative border-2 rounded-2xl p-4 sm:p-5 cursor-pointer transition-all flex flex-col items-center h-[260px]

                ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/50'
                    : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'
                }
              `}
              onClick={() => onToggleSelection(template.id)}
              onContextMenu={(e) => handleContextMenu(e, template.id)}
            >
              
              <div className="h-[140px] w-full flex items-center justify-center overflow-hidden mb-3">
                <TemplateCardThumbnail template={template} />
              </div>

              <div className='flex flex-col items-center text-center mt-auto w-full'>
                <span className='font-bold text-gray-800 text-sm sm:text-base mb-1'>{template.name}</span>
                <span className='text-xs text-gray-500 mb-3'>
                  {template.captureSettings?.totalPhotos || template.slots.length} ảnh
                </span>
                <span className='text-[10px] sm:text-xs font-semibold bg-indigo-100 text-indigo-600 px-3 py-1 rounded-full'>
                  {template.legacySize || 'Tùy chỉnh'}
                </span>
              </div>

              {/* Selection Checkbox (Bottom Right) */}
              <div className={`absolute bottom-4 right-4 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                isSelected ? 'bg-indigo-600 border-indigo-600' : 'border-gray-300 bg-white'
              }`}>
                {isSelected && <Check className='h-3.5 w-3.5 text-white stroke-[3]' />}
              </div>

              {/* Order Badge (Top Right) */}
              {isSelected && (
                <div className='absolute top-4 right-4 bg-indigo-600 rounded-full w-7 h-7 flex items-center justify-center shadow-md'>
                  <span className='text-white text-xs font-bold'>{layoutSelection.order}</span>
                </div>
              )}
            </div>
          );
        })}

        <div
          className="relative border-2 border-dashed border-gray-300 rounded-2xl p-4 sm:p-5 cursor-pointer transition-all flex flex-col items-center justify-center h-[260px] bg-gray-50/50 hover:bg-indigo-50/50 hover:border-indigo-300 group"
          onClick={() => router.push('/templates/new')}
        >
          <div className="flex flex-col items-center text-center">
            <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center mb-3 group-hover:bg-indigo-200 transition-colors">
              <Plus className="w-6 h-6 text-indigo-600" />
            </div>
            <span className="font-bold text-gray-800 text-sm sm:text-base mb-1">Thêm mẫu mới</span>
            <span className="text-xs text-gray-500">Tạo bố cục tùy chỉnh</span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 mt-2 text-sm text-gray-500 px-1">
        <div className="w-4 h-4 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <span className="text-gray-500 font-bold text-[10px]">i</span>
        </div>
        <p>Giữ và kéo để sắp xếp thứ tự chụp của các bố cục đã chọn.</p>
      </div>

      {contextMenu && typeof window !== 'undefined' && createPortal(
        <div
          className="fixed z-[9999] bg-white border border-gray-200 rounded-lg shadow-xl py-1 min-w-[180px] overflow-hidden"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 hover:text-indigo-600 flex items-center gap-2 transition-colors"
            onClick={() => {
              setContextMenu(null);
              router.push(`/templates/${contextMenu.templateId}/edit`);
            }}
          >
            <Edit2 className="w-4 h-4" />
            <span className="font-medium">Chỉnh sửa bố cục</span>
          </button>
          
          {!isDefaultTemplate(contextMenu.templateId) && (
            <button
              className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors border-t border-gray-100 mt-1"
              onClick={() => {
                setContextMenu(null);
                setTemplateToDelete(templates.find(t => t.id === contextMenu.templateId) || null);
              }}
            >
              <Trash2 className="w-4 h-4" />
              <span className="font-medium">Xóa bố cục</span>
            </button>
          )}
        </div>,
        document.body
      )}

      <DeleteTemplateDialog
        isOpen={!!templateToDelete}
        onOpenChange={(open) => !open && setTemplateToDelete(null)}
        template={templateToDelete}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
