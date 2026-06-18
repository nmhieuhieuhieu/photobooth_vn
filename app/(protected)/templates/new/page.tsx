import TemplateEditor from '@/features/templates/components/template-editor';

export default function NewTemplatePage() {
  return (
    <div className="min-h-[calc(100vh-80px)] bg-gray-50/50 p-4 sm:p-8">
      <TemplateEditor />
    </div>
  );
}
