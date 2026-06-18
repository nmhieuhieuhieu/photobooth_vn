import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Minus, Plus, RotateCw, AlignCenter, AlignHorizontalSpaceAround, MonitorDot } from 'lucide-react';
import { ReactNode, useEffect, useState } from 'react';
import { PhotoSlot, TemplateAsset } from '../domain/template.types';

interface TemplateInspectorProps {
  selectedObjectId: string | null;
  slots: PhotoSlot[];
  assets: TemplateAsset[];
  onUpdateSlot: (slotId: string, updates: Partial<PhotoSlot>) => void;
  onUpdateAsset: (assetId: string, updates: Partial<TemplateAsset>) => void;
  editMode: 'frame' | 'image';
  onEditModeChange: (mode: 'frame' | 'image') => void;
}

export default function TemplateInspector({
  selectedObjectId,
  slots,
  assets,
  onUpdateSlot,
  onUpdateAsset,
}: TemplateInspectorProps) {
  const [localSlot, setLocalSlot] = useState<PhotoSlot | null>(null);
  const [localAsset, setLocalAsset] = useState<TemplateAsset | null>(null);

  useEffect(() => {
    if (!selectedObjectId) {
      setLocalSlot(null);
      setLocalAsset(null);
      return;
    }

    const slot = slots.find((s) => s.id === selectedObjectId);
    const asset = assets.find((a) => a.id === selectedObjectId);

    setLocalSlot(slot || null);
    setLocalAsset(asset || null);
  }, [selectedObjectId, slots, assets]);

  if (!selectedObjectId || (!localSlot && !localAsset)) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">Thuộc tính</p>
        <p className="mt-2 text-sm leading-5 text-slate-500">Chọn một khung ảnh hoặc ảnh trên canvas để chỉnh vị trí, kích thước.</p>
      </div>
    );
  }

  const handleUpdate = (field: string, value: number) => {
    if (Number.isNaN(value)) return;
    if (localSlot) {
      setLocalSlot((prev) => (prev ? { ...prev, [field]: value } : null));
      onUpdateSlot(selectedObjectId, { [field]: value });
    } else if (localAsset) {
      setLocalAsset((prev) => (prev ? { ...prev, [field]: value } : null));
      onUpdateAsset(selectedObjectId, { [field]: value });
    }
  };

  const handleResetScale = () => {
    if (localAsset) {
      onUpdateAsset(selectedObjectId, { scaleX: 1, scaleY: 1, rotation: 0 });
    }
  };

  const target = localSlot || localAsset!;
  const isSlot = !!localSlot;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-500">Đang chọn</p>
        <div className="mt-2 flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {isSlot ? `Khung ${(localSlot.captureIndex ?? 0) + 1}` : 'Layer Ảnh'}
            </p>
            <p className="text-xs text-slate-500">
              Kích thước: {isSlot ? Math.round((target as PhotoSlot).width) : Math.round((target as TemplateAsset).originalWidth * target.scaleX)} x {isSlot ? Math.round((target as PhotoSlot).height) : Math.round((target as TemplateAsset).originalHeight * target.scaleY)}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Vị trí & Kích thước</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <NumberControl label="X" value={Math.round(target.x)} onChange={(v) => handleUpdate('x', v)} />
          <NumberControl label="Y" value={Math.round(target.y)} onChange={(v) => handleUpdate('y', v)} />
          
          {isSlot && (
            <>
              <NumberControl label="W" value={Math.round(localSlot.width)} onChange={(v) => handleUpdate('width', Math.max(10, v))} />
              <NumberControl label="H" value={Math.round(localSlot.height)} onChange={(v) => handleUpdate('height', Math.max(10, v))} />
            </>
          )}

          {!isSlot && (
            <>
              <NumberControl label="Scale X" value={Number(localAsset!.scaleX.toFixed(2))} onChange={(v) => handleUpdate('scaleX', v)} step={0.1} />
              <NumberControl label="Scale Y" value={Number(localAsset!.scaleY.toFixed(2))} onChange={(v) => handleUpdate('scaleY', v)} step={0.1} />
            </>
          )}

          <div className="col-span-2">
            <NumberControl label="Xoay (°)" value={Math.round(target.rotation || 0)} onChange={(v) => handleUpdate('rotation', v)} />
          </div>
        </div>

        {!isSlot && (
          <Button variant="outline" className="w-full text-xs" onClick={handleResetScale}>
            Đặt lại kích thước gốc
          </Button>
        )}
      </div>
    </div>
  );
}

function NumberControl({
  label,
  value,
  onChange,
  step = 1,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
}) {
  return (
    <div>
      <Label className="mb-1 block text-[10px] font-bold text-slate-400">{label}</Label>
      <div className="flex h-9 items-center rounded-xl border border-slate-200 bg-slate-50 px-1 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500">
        <button
          type="button"
          onClick={() => onChange(value - step)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700"
        >
          <Minus className="h-3 w-3" />
        </button>
        <Input
          type="number"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="h-full border-0 bg-transparent px-0 text-center text-sm font-semibold text-slate-700 focus-visible:ring-0"
        />
        <button
          type="button"
          onClick={() => onChange(value + step)}
          className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700"
        >
          <Plus className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
