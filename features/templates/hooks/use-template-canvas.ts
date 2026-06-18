import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, FabricImage, Point, Rect, Shadow, Group, Path, FabricText, FabricObject, TEvent } from 'fabric';
import { CanvasSettings, PhotoSlot, TemplateAsset } from '../domain/template.types';

interface UseTemplateCanvasProps {
  canvasSettings: CanvasSettings;
  slots: PhotoSlot[];
  assets: TemplateAsset[];
  assetUrls: Record<string, string>;
  onUpdateSlot: (id: string, updates: Partial<PhotoSlot>) => void;
  onUpdateAsset: (id: string, updates: Partial<TemplateAsset>) => void;
  onSelectObject: (id: string | null) => void;
  selectedObjectId?: string | null;
  slotEditMode: 'frame' | 'image';
}

const SILHOUETTE_SVG = "M46.7,35.2c-5.4-4.8-12.7-7.8-20.7-7.8s-15.3,3-20.7,7.8C2,39.3,0,44.9,0,51v1c0,0,0,0,0,0c0,5.5,4.5,10,10,10h32  c5.5,0,10-4.5,10-10c0,0,0,0,0,0v-1C52,44.9,50,39.3,46.7,35.2z M26,24c6.6,0,12-5.4,12-12S32.6,0,26,0s-12,5.4-12,12S19.4,24,26,24z";
const SLOT_FILL = 'rgba(255,255,255,0.24)';
const SLOT_STROKE = '#64748b';
const SLOT_SELECTED_STROKE = '#4f46e5';
const SLOT_STROKE_DASH = [12, 8];

export function useTemplateCanvas({
  canvasSettings,
  slots,
  assets,
  assetUrls,
  onUpdateSlot,
  onUpdateAsset,
  onSelectObject,
  selectedObjectId,
  slotEditMode,
}: UseTemplateCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricRef = useRef<Canvas | null>(null);
  const [zoom, setZoom] = useState(1);
  const isSyncingRef = useRef(false);
  const hasInitialFitRef = useRef(false);

  // Use refs to avoid closures locking old state during Fabric events
  const slotsRef = useRef(slots);
  const assetsRef = useRef(assets);
  const selectedIdRef = useRef(selectedObjectId);
  
  useEffect(() => { slotsRef.current = slots; }, [slots]);
  useEffect(() => { assetsRef.current = assets; }, [assets]);
  useEffect(() => { selectedIdRef.current = selectedObjectId; }, [selectedObjectId]);

  const fitToScreen = useCallback(() => {
    if (!fabricRef.current || !containerRef.current) return;
    const canvas = fabricRef.current;
    const { clientWidth, clientHeight } = containerRef.current;
    if (!clientWidth || !clientHeight) return;

    const padding = Math.min(48, Math.max(24, Math.min(clientWidth, clientHeight) * 0.06));
    const scaleX = (clientWidth - padding * 2) / canvasSettings.width;
    const scaleY = (clientHeight - padding * 2) / canvasSettings.height;
    const nextZoom = Math.max(0.08, Math.min(scaleX, scaleY));
    const panX = clientWidth / 2 - (canvasSettings.width * nextZoom) / 2;
    const panY = clientHeight / 2 - (canvasSettings.height * nextZoom) / 2;

    canvas.setViewportTransform([nextZoom, 0, 0, nextZoom, panX, panY]);
    canvas.requestRenderAll();
    setZoom(nextZoom);
  }, [canvasSettings.height, canvasSettings.width]);

  const zoomTo = useCallback((nextZoom: number) => {
    if (!fabricRef.current || !containerRef.current) return;
    const boundedZoom = Math.min(4, Math.max(0.08, nextZoom));
    fabricRef.current.zoomToPoint(
      new Point(containerRef.current.clientWidth / 2, containerRef.current.clientHeight / 2),
      boundedZoom,
    );
    setZoom(boundedZoom);
  }, []);

  const zoomIn = useCallback(() => zoomTo(zoom * 1.18), [zoom, zoomTo]);
  const zoomOut = useCallback(() => zoomTo(zoom / 1.18), [zoom, zoomTo]);

  // Init Fabric Canvas
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const fabricCanvas = new Canvas(canvasRef.current, {
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
      backgroundColor: '#f3f4f6',
      preserveObjectStacking: true,
      selection: true, // Allow multi-selection
    });
    fabricRef.current = fabricCanvas;

    fabricCanvas.on('mouse:wheel', (opt) => {
      const event = opt.e as WheelEvent;
      if (!event.ctrlKey) return;
      event.preventDefault();
      event.stopPropagation();
      const nextZoom = Math.min(4, Math.max(0.08, fabricCanvas.getZoom() * 0.999 ** event.deltaY));
      fabricCanvas.zoomToPoint(new Point(event.offsetX, event.offsetY), nextZoom);
      setZoom(nextZoom);
    });

    fabricCanvas.on('object:modified', (event) => {
      if (isSyncingRef.current) return;
      const target = event.target;
      if (!target) return;

      const syncObj = (obj: FabricObject) => {
        const id = (obj as any).id;
        const role = (obj as any).role;
        if (!id) return;

        const left = Math.round(obj.left || 0);
        const top = Math.round(obj.top || 0);
        const scaleX = obj.scaleX || 1;
        const scaleY = obj.scaleY || 1;
        const angle = Math.round(obj.angle || 0);

        if (role === 'slot') {
          // If it's a slot, we update width/height directly because we don't scale slots natively, we resize them.
          // Group handles resize differently, but if we just save the final dimensions:
          const width = Math.round((obj.width || 0) * scaleX);
          const height = Math.round((obj.height || 0) * scaleY);
          
          // Reset scale back to 1 on the group so it doesn't get distorted
          obj.set({ scaleX: 1, scaleY: 1, width, height });

          onUpdateSlot(id, { x: left, y: top, width, height, rotation: angle });
        } else if (role === 'asset') {
          onUpdateAsset(id, { x: left, y: top, scaleX, scaleY, rotation: angle });
        }
      };

      if (target.type === 'activeSelection') {
        const group = target as import('fabric').ActiveSelection;
        // The objects inside active selection have relative coordinates to the selection center.
        // Fabric applies modifications to the group. We must update the actual objects.
        // Better: let Fabric handle it, wait until they deselect, or just sync their absolute coords?
        // It's easier to just call canvas.discardActiveSelection() or sync the real objects:
        group.getObjects().forEach(obj => {
          // Calculate absolute coords
          // Actually, doing this on 'object:modified' is safe if we don't mutate during sync.
          // But it's tricky.
        });
      } else {
        syncObj(target);
      }
    });

    fabricCanvas.on('selection:created', (event) => {
      const target = event.selected?.[0];
      if (target && (target as any).id) onSelectObject((target as any).id);
    });

    fabricCanvas.on('selection:updated', (event) => {
      const target = event.selected?.[0];
      if (target && (target as any).id) onSelectObject((target as any).id);
    });

    fabricCanvas.on('selection:cleared', () => {
      onSelectObject(null);
    });

    return () => {
      fabricCanvas.dispose();
      fabricRef.current = null;
    };
  }, []);

  // Sync dimensions
  useEffect(() => {
    if (!containerRef.current || !fabricRef.current) return;
    const container = containerRef.current;
    const canvas = fabricRef.current;
    const resizeCanvas = () => {
      if (!container.clientWidth || !container.clientHeight) return;
      canvas.setDimensions({ width: container.clientWidth, height: container.clientHeight });
      if (!hasInitialFitRef.current) {
        fitToScreen();
        hasInitialFitRef.current = true;
      } else {
        canvas.requestRenderAll();
      }
    };
    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);
    return () => observer.disconnect();
  }, [fitToScreen]);

  useEffect(() => {
    fitToScreen();
  }, [canvasSettings.height, canvasSettings.width, fitToScreen]);

  // Draw Render Queue
  useEffect(() => {
    if (!fabricRef.current) return;
    const canvas = fabricRef.current;
    isSyncingRef.current = true;

    // 1. Draw Workspace Board
    let board = canvas.getObjects().find((o: any) => o.id === 'workspace-board') as Rect;
    if (!board) {
      board = new Rect({
        left: 0, top: 0, width: canvasSettings.width, height: canvasSettings.height,
        fill: canvasSettings.backgroundColor || '#ffffff',
        selectable: false, evented: false,
        shadow: new Shadow({ color: 'rgba(0,0,0,0.1)', blur: 20 }),
      });
      (board as any).id = 'workspace-board';
      canvas.add(board);
    } else {
      board.set({ width: canvasSettings.width, height: canvasSettings.height, fill: canvasSettings.backgroundColor || '#ffffff' });
    }
    canvas.moveObjectTo(board, 0);

    // Create tracking set
    const expectedIds = new Set([...slots.map(s => s.id), ...assets.map(a => a.id)]);
    canvas.getObjects().forEach(obj => {
      const id = (obj as any).id;
      if (id && id !== 'workspace-board' && !expectedIds.has(id)) {
        canvas.remove(obj);
      }
    });

    // 2. Queue all items
    const renderQueue = [
      ...slots.map(slot => ({ type: 'slot' as const, id: slot.id, data: slot, zIndex: slot.zIndex })),
      ...assets.map(asset => ({ type: 'asset' as const, id: asset.id, data: asset, zIndex: asset.zIndex }))
    ].sort((a, b) => a.zIndex - b.zIndex);

    renderQueue.forEach((item, queueIndex) => {
      if (item.type === 'slot') {
        const slot = item.data as PhotoSlot;
        let group = canvas.getObjects().find((o: any) => o.id === slot.id) as Group;
        
        const isSelected = selectedObjectId === slot.id;
        const selectable = slotEditMode === 'frame' && !slot.isLocked;

        if (!group) {
          const rect = new Rect({
            left: 0, top: 0, width: slot.width, height: slot.height,
            fill: SLOT_FILL,
            stroke: isSelected ? SLOT_SELECTED_STROKE : SLOT_STROKE,
            strokeDashArray: SLOT_STROKE_DASH,
            strokeWidth: 2,
          });
          const path = new Path(SILHOUETTE_SVG, {
            fill: '#94a3b8',
            opacity: 0.72,
            originX: 'center', originY: 'center',
            left: slot.width / 2, top: slot.height / 2,
            scaleX: Math.min(slot.width, slot.height) * 0.5 / 52,
            scaleY: Math.min(slot.width, slot.height) * 0.5 / 52,
          });
          const text = new FabricText((slot.captureIndex ?? 0) + 1 + '', {
            left: 8, top: 8, fontSize: 16, fill: '#64748b', fontFamily: 'Inter'
          });

          group = new Group([rect, path, text], {
            left: slot.x, top: slot.y,
            angle: slot.rotation ?? 0,
            selectable, evented: selectable,
            cornerColor: '#4f46e5', cornerStyle: 'circle', cornerSize: 14, transparentCorners: false,
          });
          (group as any).id = slot.id;
          (group as any).role = 'slot';
          (group as any).excludeFromExport = true;
          canvas.add(group);
        } else {
          group.set({
            left: slot.x, top: slot.y, angle: slot.rotation ?? 0,
            selectable, evented: selectable,
            hasControls: isSelected && selectable, hasBorders: isSelected,
          });
          
          // Update internal items
          const [rect, path, text] = group.getObjects();
          rect.set({
            width: slot.width,
            height: slot.height,
            fill: SLOT_FILL,
            stroke: isSelected ? SLOT_SELECTED_STROKE : SLOT_STROKE,
            strokeDashArray: SLOT_STROKE_DASH,
          });
          path.set({ 
            left: slot.width / 2, top: slot.height / 2,
            scaleX: Math.min(slot.width, slot.height) * 0.5 / 52,
            scaleY: Math.min(slot.width, slot.height) * 0.5 / 52,
            opacity: 0.72,
          });
          (text as FabricText).set({ text: (slot.captureIndex ?? 0) + 1 + '' });
          
          // Rebuild group
          group.set('dirty', true);
        }
        
        group.visible = slot.isVisible;
        canvas.moveObjectTo(group, queueIndex + 1); // +1 because board is 0

      } else {
        const asset = item.data as TemplateAsset;
        let imgObj = canvas.getObjects().find((o: any) => o.id === asset.id) as FabricImage;
        const url = assetUrls[asset.id] || asset.url; // Use Blob URL or original URL
        const isSelected = selectedObjectId === asset.id;
        const selectable = !asset.isLocked;

        if (!url) return;

        if (imgObj) {
           imgObj.set({
             left: asset.x, top: asset.y,
             scaleX: asset.scaleX, scaleY: asset.scaleY,
             angle: asset.rotation,
             selectable, evented: selectable,
             hasControls: isSelected && selectable, hasBorders: isSelected,
             visible: asset.isVisible,
           });
           canvas.moveObjectTo(imgObj, queueIndex + 1);
        } else {
           // Load image asynchronously
           const htmlImg = new Image();
           htmlImg.onload = () => {
             const newImg = new FabricImage(htmlImg, {
               left: asset.x, top: asset.y,
               scaleX: asset.scaleX, scaleY: asset.scaleY,
               angle: asset.rotation,
               selectable, evented: selectable,
               hasControls: isSelected && selectable, hasBorders: isSelected,
               visible: asset.isVisible,
               cornerColor: '#4f46e5', cornerStyle: 'circle', cornerSize: 14, transparentCorners: false,
             });
             (newImg as any).id = asset.id;
             (newImg as any).role = 'asset';
             canvas.add(newImg);
             canvas.moveObjectTo(newImg, queueIndex + 1);
             canvas.requestRenderAll();
           };
           htmlImg.src = url;
        }
      }
    });

    isSyncingRef.current = false;
    canvas.requestRenderAll();
  }, [canvasSettings, slots, assets, assetUrls, selectedObjectId, slotEditMode]);

  return { containerRef, canvasRef, fitToScreen, zoomIn, zoomOut, zoom };
}
