import { v4 as uuidv4 } from 'uuid';
import { Template } from './template.types';

// Map of legacy templates from lib/templates.ts
export const legacyTemplatesData: any[] = [
  {
    id: '4x1',
    name: 'Dải ảnh cổ điển',
    size: '2" x 6"',
    aspectRatio: 1 / 3,
    orientation: 'portrait',
    photoCount: 4,
    layout: 'vertical',
    hasBorders: true,
    flattened: true,
  },
  {
    id: '3x1',
    name: 'Dải ảnh 3 ảnh',
    size: '2" x 4.5"',
    aspectRatio: 1 / 2.25,
    orientation: 'portrait',
    photoCount: 3,
    layout: 'vertical',
    hasBorders: true,
    flattened: true,
  },
  {
    id: '2x3',
    name: 'Lưới 2x3',
    size: '4" x 6"',
    aspectRatio: 2 / 3,
    orientation: 'portrait',
    photoCount: 6,
    layout: 'grid',
    hasBorders: true,
    flattened: true,
  },
  {
    id: '2x2',
    name: 'Lưới 2x2',
    size: '4" x 4"',
    aspectRatio: 1,
    orientation: 'portrait',
    photoCount: 4,
    layout: 'grid',
    hasBorders: true,
    flattened: true,
  },
  {
    id: '1x1',
    name: 'Ảnh đơn',
    size: '4" x 6"',
    aspectRatio: 2 / 3,
    orientation: 'landscape',
    photoCount: 1,
    layout: 'single',
    hasBorders: true,
    flattened: true,
  },
];

export function migrateLegacyTemplate(legacy: any): Template {
  // Define standard canvas size for 300 DPI assuming inches
  const canvasWidth = legacy.aspectRatio <= 1 ? 1200 : 1800; // 4 inches * 300 = 1200
  const canvasHeight = Math.round(canvasWidth / legacy.aspectRatio);

  const slots: any[] = [];
  const padding = legacy.hasBorders ? 40 : 0;
  
  if (legacy.layout === 'vertical') {
    const slotHeight = (canvasHeight - (padding * (legacy.photoCount + 1))) / legacy.photoCount;
    const slotWidth = canvasWidth - (padding * 2);
    
    for (let i = 0; i < legacy.photoCount; i++) {
      slots.push({
        id: uuidv4(),
        x: padding,
        y: padding + i * (slotHeight + padding),
        width: slotWidth,
        height: slotHeight,
        rotation: 0,
        captureIndex: i,
      });
    }
  } else if (legacy.layout === 'grid') {
    const cols = 2;
    const rows = Math.ceil(legacy.photoCount / cols);
    const slotWidth = (canvasWidth - (padding * (cols + 1))) / cols;
    const slotHeight = (canvasHeight - (padding * (rows + 1))) / rows;
    
    let index = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (index < legacy.photoCount) {
          slots.push({
            id: uuidv4(),
            x: padding + c * (slotWidth + padding),
            y: padding + r * (slotHeight + padding),
            width: slotWidth,
            height: slotHeight,
            rotation: 0,
            captureIndex: index,
          });
          index++;
        }
      }
    }
  } else if (legacy.layout === 'single') {
    slots.push({
      id: uuidv4(),
      x: padding,
      y: padding,
      width: canvasWidth - (padding * 2),
      height: canvasHeight - (padding * 2),
      rotation: 0,
      captureIndex: 0,
    });
  }

  return {
    id: legacy.id,
    name: legacy.name,
    description: `Legacy ${legacy.name} migrated`,
    schemaVersion: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    
    canvas: {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: '#ffffff',
    },
    slots,
    assets: [],
    captureSettings: {
      delayBetweenPhotos: 5000,
      totalPhotos: legacy.photoCount,
    },
    
    legacySize: legacy.size,
    legacyAspectRatio: legacy.aspectRatio,
    legacyOrientation: legacy.orientation,
    legacyLayout: legacy.layout,

    source: 'BUILT_IN',
    isReadOnly: true,
  };
}

export const getDefaultTemplates = (): Template[] => {
  return legacyTemplatesData.map(migrateLegacyTemplate);
};
