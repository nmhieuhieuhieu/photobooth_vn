import React, { forwardRef, useImperativeHandle } from 'react';
import { Button } from '@/components/ui/button';
import { Grid3X3, Hand, Maximize2, Minus, Plus } from 'lucide-react';
import { CanvasSettings, PhotoSlot, TemplateAsset } from '../domain/template.types';
import { useTemplateCanvas } from '../hooks/use-template-canvas';

interface TemplateCanvasEditorProps {
  canvasSettings: CanvasSettings;
  slots: PhotoSlot[];
  assets: TemplateAsset[];
  assetUrls: Record<string, string>;
  onUpdateSlot: (id: string, updates: Partial<PhotoSlot>) => void;
  onUpdateAsset: (id: string, updates: Partial<TemplateAsset>) => void;
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  slotEditMode: 'frame' | 'image';
}

export interface TemplateCanvasEditorRef {
  getThumbnailBlob: () => Promise<Blob | null>;
}

const TemplateCanvasEditor = forwardRef<TemplateCanvasEditorRef, TemplateCanvasEditorProps>(({
  canvasSettings,
  slots,
  assets,
  assetUrls,
  onUpdateSlot,
  onUpdateAsset,
  selectedObjectId,
  onSelectObject,
  slotEditMode,
}, ref) => {
  const { containerRef, canvasRef, fitToScreen, zoom, zoomIn, zoomOut } = useTemplateCanvas({
    canvasSettings,
    slots,
    assets,
    assetUrls,
    onUpdateSlot,
    onUpdateAsset,
    selectedObjectId,
    onSelectObject,
    slotEditMode,
  });

  useImperativeHandle(ref, () => ({
    getThumbnailBlob: () => {
      return new Promise((resolve) => {
        if (!canvasRef.current) return resolve(null);
        canvasRef.current.toBlob((blob) => resolve(blob), 'image/png');
      });
    }
  }), [canvasRef]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-[28px] border border-slate-200 bg-[radial-gradient(circle_at_top_left,_rgba(99,102,241,0.10),_transparent_32%),linear-gradient(135deg,_#f8fafc,_#eef2f7)] shadow-inner">
      <div className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-2xl border border-white/70 bg-white/90 px-2 py-2 shadow-lg shadow-slate-200/80 backdrop-blur">
        <div className="flex items-center">
          <Button type="button" variant="ghost" size="icon" onClick={zoomOut} className="h-8 w-8 rounded-xl text-slate-500 hover:text-slate-900">
            <Minus className="h-4 w-4" />
          </Button>
          <button
            type="button"
            onClick={() => fitToScreen()}
            className="min-w-[54px] rounded-xl px-2 py-1 text-center text-sm font-semibold text-slate-700 hover:bg-slate-100"
            title="Fit to screen"
          >
            {Math.round(zoom * 100)}%
          </button>
          <Button type="button" variant="ghost" size="icon" onClick={zoomIn} className="h-8 w-8 rounded-xl text-slate-500 hover:text-slate-900">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        <div className="h-6 w-px bg-slate-200" />

        <Button type="button" variant="ghost" size="icon" onClick={() => fitToScreen()} className="h-8 w-8 rounded-xl text-slate-500 hover:text-slate-900" title="Fit canvas">
          <Maximize2 className="h-4 w-4" />
        </Button>

        <Button type="button" variant="ghost" className="h-8 gap-2 rounded-xl px-3 text-slate-600">
          <Grid3X3 className="h-4 w-4" />
          <span className="text-sm">Lưới</span>
        </Button>
      </div>

      <div className="absolute right-4 top-4 z-10 hidden rounded-2xl border border-white/70 bg-white/85 px-3 py-2 text-xs font-medium text-slate-500 shadow-md backdrop-blur lg:flex lg:items-center lg:gap-2">
        <Hand className="h-4 w-4" />
        {slotEditMode === 'frame' ? 'Kéo khung để di chuyển' : 'Kéo ảnh bên trong khung'}
      </div>

      <div ref={containerRef} className="absolute inset-0">
        <canvas ref={canvasRef} className="shadow-lg" />
      </div>
    </div>
  );
});

export default TemplateCanvasEditor;
