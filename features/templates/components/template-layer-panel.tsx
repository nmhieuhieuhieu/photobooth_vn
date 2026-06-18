import { Eye, EyeOff, Lock, Unlock, MoveVertical } from 'lucide-react';
import { PhotoSlot, TemplateAsset } from '../domain/template.types';

interface TemplateLayerPanelProps {
  slots: PhotoSlot[];
  assets: TemplateAsset[];
  selectedObjectId: string | null;
  onSelectObject: (id: string | null) => void;
  onDeleteObject: (id: string) => void;
  onDuplicateSlot: (id: string) => void;
  onReorder: (newSlots: PhotoSlot[], newAssets: TemplateAsset[]) => void;
}

export default function TemplateLayerPanel({
  slots,
  assets,
  selectedObjectId,
  onSelectObject,
  onDeleteObject,
  onReorder,
}: TemplateLayerPanelProps) {
  const allLayers = [
    ...slots.map(s => ({ ...s, layerType: 'slot' as const, zIndex: s.zIndex ?? 10 })),
    ...assets.map(a => ({ ...a, layerType: 'asset' as const, zIndex: a.zIndex ?? 0 })),
  ].sort((a, b) => b.zIndex - a.zIndex); // Reverse order for UI (top layer first)

  const toggleVisibility = (layer: any) => {
    if (layer.layerType === 'slot') {
      const newSlots = slots.map(s => s.id === layer.id ? { ...s, isVisible: !s.isVisible } : s);
      onReorder(newSlots, assets);
    } else {
      const newAssets = assets.map(a => a.id === layer.id ? { ...a, isVisible: !a.isVisible } : a);
      onReorder(slots, newAssets);
    }
  };

  const toggleLock = (layer: any) => {
    if (layer.layerType === 'slot') {
      const newSlots = slots.map(s => s.id === layer.id ? { ...s, isLocked: !s.isLocked } : s);
      onReorder(newSlots, assets);
    } else {
      const newAssets = assets.map(a => a.id === layer.id ? { ...a, isLocked: !a.isLocked } : a);
      onReorder(slots, newAssets);
    }
  };

  const moveLayer = (layer: any, direction: 'up' | 'down') => {
    const currentIndex = allLayers.findIndex(l => l.id === layer.id);
    if (currentIndex === -1) return;
    
    // allLayers is sorted from high zIndex to low zIndex.
    // direction 'up' means higher zIndex, so moving UP in UI (lower index).
    const swapIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (swapIndex < 0 || swapIndex >= allLayers.length) return;

    const currentZ = allLayers[currentIndex].zIndex;
    const swapZ = allLayers[swapIndex].zIndex;

    // Swap zIndex
    allLayers[currentIndex].zIndex = swapZ;
    allLayers[swapIndex].zIndex = currentZ;

    // Separate back to slots and assets
    const newSlots = slots.map(s => {
      const l = allLayers.find(al => al.id === s.id);
      return l ? { ...s, zIndex: l.zIndex } : s;
    });
    const newAssets = assets.map(a => {
      const l = allLayers.find(al => al.id === a.id);
      return l ? { ...a, zIndex: l.zIndex } : a;
    });

    onReorder(newSlots, newAssets);
  };

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500">Danh sách layer</p>
        <p className="mt-1 text-xs text-slate-400">{allLayers.length} layer trong mẫu</p>
      </div>

      <div className="max-h-[360px] space-y-1 overflow-y-auto pr-1">
        {allLayers.map((layer) => {
          const isSelected = selectedObjectId === layer.id;
          const isSlot = layer.layerType === 'slot';
          
          return (
            <div
              key={layer.id}
              className={`flex w-full items-center gap-2 rounded-xl border p-2 text-left transition ${
                isSelected
                  ? 'border-indigo-200 bg-indigo-50 shadow-sm'
                  : 'border-transparent bg-white hover:border-slate-200 hover:bg-slate-50'
              }`}
            >
              <button
                type="button"
                className="flex flex-col gap-1 text-slate-400 hover:text-slate-700"
              >
                <div onClick={() => moveLayer(layer, 'up')} className="h-3 cursor-pointer"><MoveVertical className="h-3 w-3" /></div>
                <div onClick={() => moveLayer(layer, 'down')} className="h-3 cursor-pointer rotate-180"><MoveVertical className="h-3 w-3" /></div>
              </button>
              
              <button
                type="button"
                onClick={() => onSelectObject(layer.id)}
                className="flex-1 flex items-center gap-2 min-w-0"
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {isSlot ? ((layer as any).captureIndex ?? 0) + 1 : 'IMG'}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-slate-800">
                    {isSlot ? `Khung ảnh` : `Layer Ảnh`}
                  </span>
                  <span className="block truncate text-[10px] text-slate-400 font-mono">
                    Z: {layer.zIndex}
                  </span>
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1 text-slate-400">
                <button type="button" onClick={() => toggleVisibility(layer)} className="p-1 hover:text-slate-700">
                  {layer.isVisible !== false ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5 text-rose-500" />}
                </button>
                <button type="button" onClick={() => toggleLock(layer)} className="p-1 hover:text-slate-700">
                  {layer.isLocked ? <Lock className="h-3.5 w-3.5 text-amber-500" /> : <Unlock className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
