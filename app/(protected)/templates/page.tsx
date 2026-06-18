'use client';

import { useState } from 'react';
import { useTemplates } from '@/features/templates/hooks/use-template-repository';
import { Button } from '@/components/ui/button';
import { Plus, Edit2, Copy, Trash2, Camera, MoreVertical } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Template } from '@/features/templates/domain/template.types';
import { DeleteTemplateDialog } from '@/components/delete-template-dialog';

export default function TemplatesPage() {
  const { templates, isLoading, deleteTemplate, duplicateTemplate } = useTemplates();
  const router = useRouter();
  const [templateToDelete, setTemplateToDelete] = useState<Template | null>(null);

  const handleConfirmDelete = async () => {
    if (!templateToDelete) return;
    await deleteTemplate(templateToDelete.id);
    setTemplateToDelete(null);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-[calc(100vh-80px)]">
        <span className="text-gray-500 font-medium">Đang tải danh sách...</span>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-8 min-h-[calc(100vh-80px)]">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Quản lý Bố cục</h1>
          <p className="text-gray-500">Tạo và chỉnh sửa các mẫu bố cục cho Photobooth của bạn.</p>
        </div>
        <Link href="/templates/new">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
            <Plus className="w-4 h-4" />
            Tạo mới
          </Button>
        </Link>
      </div>

      {templates.length === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 text-center flex flex-col items-center">
          <div className="bg-indigo-50 w-16 h-16 rounded-full flex items-center justify-center mb-4">
            <Camera className="w-8 h-8 text-indigo-400" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Chưa có bố cục nào</h3>
          <p className="text-gray-500 mb-6">Hãy bắt đầu bằng cách tạo một bố cục mới cho booth chụp ảnh.</p>
          <Link href="/templates/new">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white gap-2">
              <Plus className="w-4 h-4" />
              Tạo bố cục đầu tiên
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {templates.map((template) => (
            <div key={template.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all group flex flex-col">
              <div className="aspect-[3/4] bg-gray-50 border-b border-gray-100 relative p-6 flex flex-col items-center justify-center">
                {/* Simplified template thumbnail preview */}
                <div className="w-full h-full bg-white border-2 border-dashed border-gray-200 rounded-lg flex items-center justify-center relative">
                   <div className="absolute top-2 left-2 bg-indigo-100 text-indigo-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                     {template.legacySize || 'Custom'}
                   </div>
                   <div className="text-gray-400 font-medium text-sm text-center">
                     {template.captureSettings.totalPhotos} Slots
                   </div>
                </div>
                
                {/* Overlay actions */}
                <div className="absolute inset-0 bg-gray-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 backdrop-blur-[1px]">
                  <Button 
                    size="sm" 
                    className="bg-white text-gray-900 hover:bg-gray-100 rounded-full h-10 w-10 p-0"
                    onClick={() => router.push(`/templates/${template.id}/edit`)}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button 
                    size="sm" 
                    className="bg-indigo-600 text-white hover:bg-indigo-700 rounded-full h-10 w-10 p-0"
                    onClick={() => {
                      router.push(`/?template=${template.id}`); // This would ideally pass context to camera
                    }}
                  >
                    <Camera className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              
              <div className="p-4 flex-grow flex flex-col justify-between">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-semibold text-gray-900 truncate pr-2" title={template.name}>{template.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">Cập nhật: {new Date(template.updatedAt).toLocaleDateString()}</p>
                  </div>
                  
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 rounded-full text-gray-400 hover:text-gray-600 -mr-2">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => router.push(`/templates/${template.id}/edit`)} className="cursor-pointer">
                        <Edit2 className="w-4 h-4 mr-2" /> Sửa
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={async () => await duplicateTemplate(template.id)} className="cursor-pointer">
                        <Copy className="w-4 h-4 mr-2" /> Tạo bản sao
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => setTemplateToDelete(template)} 
                        className="cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4 mr-2" /> Xóa
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          ))}
        </div>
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
