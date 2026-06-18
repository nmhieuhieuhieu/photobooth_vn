'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Trash2, FileText, Loader2 } from 'lucide-react';
import { Template } from '@/features/templates/domain/template.types';

interface DeleteTemplateDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  template: Template | null;
  onConfirm: () => Promise<void>;
}

export function DeleteTemplateDialog({ isOpen, onOpenChange, template, onConfirm }: DeleteTemplateDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    try {
      setIsDeleting(true);
      await onConfirm();
      onOpenChange(false);
    } finally {
      setIsDeleting(false);
    }
  };

  if (!template) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:rounded-3xl p-0 overflow-hidden border-0 shadow-2xl max-w-[400px]">
        <div className="p-6 sm:p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
              <Trash2 className="w-8 h-8 text-red-500" />
            </div>
          </div>
          
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center text-gray-900 mb-2">
              Xóa bố cục này?
            </DialogTitle>
            <DialogDescription className="text-center text-gray-500 text-base">
              Bố cục sẽ bị xóa khỏi danh sách mẫu.<br />
              Thao tác này không thể hoàn tác.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 bg-gray-50 border border-gray-100 rounded-xl p-4 flex items-center gap-3">
            <FileText className="w-5 h-5 text-gray-400" />
            <span className="text-sm font-medium text-gray-700">
              Bố cục: {template.name}
            </span>
          </div>
        </div>

        <div className="bg-gray-50/80 border-t border-gray-100 p-4 sm:px-8 sm:py-6 flex gap-3">
          <DialogClose asChild>
            <Button 
              variant="outline" 
              className="flex-1 rounded-xl h-12 text-gray-700 font-semibold border-gray-200 hover:bg-gray-100 transition-colors"
              disabled={isDeleting}
            >
              Hủy
            </Button>
          </DialogClose>
          <Button 
            onClick={handleConfirm}
            className="flex-1 rounded-xl h-12 bg-red-500 hover:bg-red-600 text-white font-semibold shadow-sm transition-colors"
            disabled={isDeleting}
          >
            {isDeleting ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : null}
            Xóa bố cục
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
