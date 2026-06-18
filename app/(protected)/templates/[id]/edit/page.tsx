'use client';

import TemplateEditor from '@/features/templates/components/template-editor';
import { useTemplates } from '@/features/templates/hooks/use-template-repository';
import { useEffect, useState } from 'react';
import { Template } from '@/features/templates/domain/template.types';

export default function EditTemplatePage({ params }: { params: { id: string } }) {
  const { getTemplate, isLoading } = useTemplates();
  const [template, setTemplate] = useState<Template | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (isLoading) return;
    
    const loadData = async () => {
      const data = await getTemplate(params.id);
      if (data) {
        setTemplate(data);
      } else {
        setNotFound(true);
      }
    };
    
    loadData();
  }, [params.id, getTemplate, isLoading]);

  if (isLoading || (!template && !notFound)) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-gray-50/50 flex justify-center items-center">
        <span className="text-gray-500 font-medium">Đang tải dữ liệu...</span>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-gray-50/50 flex justify-center items-center flex-col gap-4">
        <h2 className="text-2xl font-bold text-gray-800">Không tìm thấy bố cục</h2>
        <p className="text-gray-500">Bố cục này không tồn tại hoặc đã bị xóa.</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50/50 p-4 sm:p-8">
      <TemplateEditor initialData={template!} />
    </div>
  );
}
