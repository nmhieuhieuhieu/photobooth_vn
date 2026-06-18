'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowDownToLine,
  ArrowUpToLine,
  Camera,
  Copy,
  Eye,
  ImageIcon,
  LayoutTemplate,
  Plus,
  Trash2,
  Undo2,
  Redo2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TemplateSchema } from '../domain/template.schema';
import { PhotoSlot, Template, TemplateAsset } from '../domain/template.types';
import { useTemplates } from '../hooks/use-template-repository';
import { TemplateService } from '../services/template.service';
import { ImageDimensions } from '../utils/image-utils';
import TemplateCanvasEditor, { TemplateCanvasEditorRef } from './template-canvas-editor';
import TemplateInspector from './template-inspector';
import TemplateLayerPanel from './template-layer-panel';
import { useUndoRedo } from '../hooks/use-undo-redo';

interface TemplateEditorProps {
  initialData?: Template;
}

type TemplateFormValues = z.input<typeof TemplateSchema>;

interface PendingAsset {
  id: string;
  file: File;
  objectUrl: string;
}

type UploadAssetType = Exclude<TemplateAsset['type'], 'thumbnail'>;

const getLayerZIndexes = (state: { slots: PhotoSlot[]; assets: TemplateAsset[] }) => [
  ...state.slots.map((slot) => slot.zIndex ?? 10),
  ...state.assets.map((asset) => asset.zIndex ?? 0),
];

const getNextTopZIndex = (state: { slots: PhotoSlot[]; assets: TemplateAsset[] }) =>
  Math.max(9, ...getLayerZIndexes(state)) + 1;

const getNextBackgroundZIndex = (state: { slots: PhotoSlot[]; assets: TemplateAsset[] }) =>
  Math.min(0, ...getLayerZIndexes(state)) - 1;

const normalizeSlotCaptureIndexes = (slots: PhotoSlot[]) =>
  slots.map((slot, index) => ({ ...slot, captureIndex: index }));

const createCenteredSlot = (canvas: { width: number; height: number }, captureIndex: number): PhotoSlot => {
  const canvasMin = Math.max(1, Math.min(canvas.width, canvas.height));
  const maxSize = Math.max(24, Math.min(520, Math.round(canvasMin * 0.85)));
  const minSize = Math.min(180, maxSize);
  const size = Math.min(maxSize, Math.max(minSize, Math.round(canvasMin * 0.32)));

  return {
    id: uuidv4(),
    x: Math.round((canvas.width - size) / 2),
    y: Math.round((canvas.height - size) / 2),
    width: size,
    height: size,
    scaleX: 1,
    scaleY: 1,
    rotation: 0,
    zIndex: 10,
    isVisible: true,
    isLocked: false,
    borderRadius: 32,
    cropScale: 1,
    cropOffsetX: 0,
    cropOffsetY: 0,
    captureIndex,
  };
};

const defaultTemplate = (): TemplateFormValues => ({
  id: uuidv4(),
  name: 'Bố cục mới',
  description: '',
  schemaVersion: 1,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  canvas: { width: 1200, height: 1800, backgroundColor: '#ffffff' },
  slots: [],
  assets: [],
  source: 'USER',
  isReadOnly: false,
  captureSettings: { delayBetweenPhotos: 5000, totalPhotos: 1 },
});

export default function TemplateEditor({ initialData }: TemplateEditorProps) {
  const router = useRouter();
  const { saveTemplate, saveTemplateAsset, getTemplateAssets } = useTemplates();
  const canvasEditorRef = useRef<TemplateCanvasEditorRef>(null);

  const [pendingAssets, setPendingAssets] = useState<PendingAsset[]>([]);
  const [assetUrls, setAssetUrls] = useState<Record<string, string>>({});
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
  const [slotEditMode, setSlotEditMode] = useState<'frame' | 'image'>('frame');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(TemplateSchema),
    defaultValues: initialData || defaultTemplate(),
  });

  const {
    state: editorState,
    set: setEditorState,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useUndoRedo({
    slots: initialData?.slots ?? [],
    assets: initialData?.assets ?? [],
  });

  const canvasSettings = form.watch('canvas');

  useEffect(() => {
    let urls: Record<string, string> = {};

    if (initialData && !assetsLoaded) {
      const loadAssets = async () => {
        const assets = await getTemplateAssets(initialData.id);

        for (const asset of assets) {
          urls[asset.id] = URL.createObjectURL(asset.blob);
        }
        setAssetUrls(urls);
        setAssetsLoaded(true);
      };
      loadAssets();
    }

    return () => {
      Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [initialData, getTemplateAssets, assetsLoaded]);

  useEffect(() => {
    return () => {
      pendingAssets.forEach((asset) => URL.revokeObjectURL(asset.objectUrl));
    };
  }, [pendingAssets]);

  const handleAssetUpload = (type: UploadAssetType, file: File, dimensions: ImageDimensions) => {
    const objectUrl = URL.createObjectURL(file);
    const newAssetId = uuidv4();

    setPendingAssets((prev) => [...prev, { id: newAssetId, file, objectUrl }]);
    setAssetUrls((prev) => ({ ...prev, [newAssetId]: objectUrl }));

    const isFirstImage = editorState.assets.length === 0 && !initialData;
    if (isFirstImage) {
      form.setValue('canvas.width', dimensions.width);
      form.setValue('canvas.height', dimensions.height);
    }

    const newAsset: TemplateAsset = {
      id: newAssetId,
      type,
      url: '',
      originalWidth: dimensions.width,
      originalHeight: dimensions.height,
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      zIndex: type === 'background' ? getNextBackgroundZIndex(editorState) : getNextTopZIndex(editorState),
      isVisible: true,
      isLocked: false,
    };

    setEditorState({
      ...editorState,
      assets: [...editorState.assets, newAsset],
    });
    setSelectedObjectId(newAssetId);
  };

  const handleUpdateSlot = useCallback(
    (slotId: string, updates: Partial<PhotoSlot>) => {
      setEditorState({
        ...editorState,
        slots: editorState.slots.map((slot) => (slot.id === slotId ? { ...slot, ...updates } : slot)),
      });
    },
    [editorState, setEditorState],
  );

  const handleUpdateAsset = useCallback(
    (assetId: string, updates: Partial<TemplateAsset>) => {
      setEditorState({
        ...editorState,
        assets: editorState.assets.map((asset) => (asset.id === assetId ? { ...asset, ...updates } : asset)),
      });
    },
    [editorState, setEditorState],
  );

  const handleDeleteObject = useCallback(
    (id: string) => {
      setEditorState({
        slots: normalizeSlotCaptureIndexes(editorState.slots.filter((slot) => slot.id !== id)),
        assets: editorState.assets.filter((asset) => asset.id !== id),
      });
      if (selectedObjectId === id) setSelectedObjectId(null);
    },
    [editorState, selectedObjectId, setEditorState],
  );

  const handleDuplicateSlot = useCallback(
    (slotId: string) => {
      const src = editorState.slots.find((slot) => slot.id === slotId);
      if (!src) return;

      const newSlot: PhotoSlot = {
        ...src,
        id: uuidv4(),
        x: src.x + 20,
        y: src.y + 20,
        captureIndex: editorState.slots.length,
        zIndex: getNextTopZIndex(editorState),
      };
      setEditorState({
        ...editorState,
        slots: normalizeSlotCaptureIndexes([...editorState.slots, newSlot]),
      });
      setSelectedObjectId(newSlot.id);
    },
    [editorState, setEditorState],
  );

  const handleReorder = useCallback(
    (newSlots: PhotoSlot[], newAssets: TemplateAsset[]) => {
      setEditorState({
        slots: newSlots,
        assets: newAssets,
      });
    },
    [setEditorState],
  );

  const handleAddSlot = () => {
    const newSlot = createCenteredSlot(form.getValues('canvas'), editorState.slots.length);
    newSlot.zIndex = getNextTopZIndex(editorState);
    setEditorState({
      ...editorState,
      slots: normalizeSlotCaptureIndexes([...editorState.slots, newSlot]),
    });
    setSelectedObjectId(newSlot.id);
  };

  const hasSelectedObject = !!selectedObjectId;

  const onSubmit = async (data: TemplateFormValues) => {
    try {
      let thumbnailBlob: Blob | null = null;
      if (canvasEditorRef.current) {
        thumbnailBlob = await canvasEditorRef.current.getThumbnailBlob();
      }

      data.slots = normalizeSlotCaptureIndexes(editorState.slots);
      data.assets = editorState.assets;

      if (initialData && initialData.source === 'BUILT_IN') {
        const cloned = TemplateService.cloneBuiltInTemplate(initialData);
        data = { ...data, ...cloned, source: 'USER', isReadOnly: false };
      }

      const finalTemplate = { ...data, captureSettings: { ...data.captureSettings, totalPhotos: editorState.slots.length } } as Template;

      const finalAssetIds: string[] = [];

      for (const asset of finalTemplate.assets) {
        finalAssetIds.push(asset.id);
        const pending = pendingAssets.find((p) => p.id === asset.id);
        if (pending) {
          await saveTemplateAsset(finalTemplate.id, asset.type, pending.file, pending.file.type, asset.id);
        }
      }

      if (thumbnailBlob) {
        const thumbnailId = await saveTemplateAsset(finalTemplate.id, 'thumbnail', thumbnailBlob, 'image/png');
        finalTemplate.thumbnailAssetId = thumbnailId;
      }

      await saveTemplate(finalTemplate);
      router.push('/templates');
      router.refresh();
    } catch (error) {
      console.error('Failed to save template:', error);
    }
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-sm z-20">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="ghost"
            className="h-10 w-10 p-0 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            onClick={() => router.push('/templates')}
          >
            <ArrowDownToLine className="h-5 w-5 rotate-90" />
          </Button>
          <div className="h-6 w-px bg-slate-200" />
          <div>
            <h1 className="text-lg font-bold text-slate-900">{initialData ? 'Sửa mẫu' : 'Tạo mẫu mới'}</h1>
            <p className="text-xs font-medium text-slate-500">
              {editorState.slots.length} khung ảnh • {editorState.assets.length} layer
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Button type="button" variant="ghost" onClick={undo} disabled={!canUndo} className="h-10 px-3">
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button type="button" variant="ghost" onClick={redo} disabled={!canRedo} className="h-10 px-3">
            <Redo2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-10 rounded-xl border-slate-200 px-6 font-semibold hover:bg-slate-50"
            onClick={() => router.push('/templates')}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            form="template-form"
            className="h-10 rounded-xl bg-indigo-600 px-6 font-semibold text-white hover:bg-indigo-700"
          >
            Lưu mẫu
          </Button>
        </div>
      </header>

      <form id="template-form" onSubmit={form.handleSubmit(onSubmit)} className="flex min-h-0 flex-1">
        <aside className="z-10 flex w-72 flex-col border-r border-slate-200 bg-white">
          <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
            <section className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
                  Tên bố cục
                </label>
                <Input
                  {...form.register('name')}
                  className="h-10 rounded-xl border-slate-200 text-sm font-semibold"
                  placeholder="Nhập tên bố cục"
                />
              </div>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  const input = event.currentTarget;
                  const img = new window.Image();
                  const previewUrl = URL.createObjectURL(file);
                  img.onload = () => {
                    URL.revokeObjectURL(previewUrl);
                    handleAssetUpload('background', file, { width: img.width, height: img.height });
                    input.value = '';
                  };
                  img.onerror = () => {
                    URL.revokeObjectURL(previewUrl);
                    input.value = '';
                  };
                  img.src = previewUrl;
                }}
              />

              <Button
                type="button"
                className="h-12 w-full justify-start gap-2 overflow-hidden whitespace-normal rounded-2xl bg-indigo-600 px-3 text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700"
                onClick={() => fileInputRef.current?.click()}
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <ImageIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 text-left leading-tight">
                  <span className="block truncate text-sm font-semibold">Tải ảnh nền</span>
                </span>
              </Button>

              <div className="grid grid-cols-2 gap-2">
                <ToolButton icon={LayoutTemplate} label="Thêm khung" onClick={handleAddSlot} />
                <ToolButton
                  icon={Trash2}
                  label="Xóa"
                  onClick={() => selectedObjectId && handleDeleteObject(selectedObjectId)}
                  disabled={!hasSelectedObject}
                />
              </div>
            </section>
          </div>
        </aside>

        <main className="min-w-0 bg-slate-100 p-3 flex-1 flex">
          <div className="flex-1 overflow-hidden relative">
            <TemplateCanvasEditor
              ref={canvasEditorRef}
              canvasSettings={canvasSettings}
              slots={editorState.slots}
              assets={editorState.assets}
              assetUrls={assetUrls}
              onUpdateSlot={handleUpdateSlot}
              onUpdateAsset={handleUpdateAsset}
              selectedObjectId={selectedObjectId}
              onSelectObject={setSelectedObjectId}
              slotEditMode={slotEditMode}
            />
          </div>
        </main>

        <aside className="z-10 flex w-72 flex-col border-l border-slate-200 bg-white">
          <div className="flex-1 overflow-y-auto px-4 py-4">
            <TemplateInspector
              selectedObjectId={selectedObjectId}
              slots={editorState.slots}
              assets={editorState.assets}
              onUpdateSlot={handleUpdateSlot}
              onUpdateAsset={handleUpdateAsset}
              editMode={slotEditMode}
              onEditModeChange={setSlotEditMode}
            />

            <div className="my-4 border-t border-slate-200" />

            <TemplateLayerPanel
              slots={editorState.slots}
              assets={editorState.assets}
              selectedObjectId={selectedObjectId}
              onSelectObject={setSelectedObjectId}
              onDeleteObject={handleDeleteObject}
              onDuplicateSlot={handleDuplicateSlot}
              onReorder={handleReorder}
            />
          </div>
        </aside>
      </form>
    </div>
  );
}

function ToolButton({
  icon: Icon,
  label,
  onClick,
  disabled,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-14 flex-col gap-1 rounded-2xl border-slate-200 px-2 text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50 disabled:bg-slate-50"
      onClick={onClick}
      disabled={disabled}
    >
      <Icon className="h-4 w-4 text-slate-500" />
      {label}
    </Button>
  );
}
