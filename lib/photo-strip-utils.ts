import { Canvas, FabricText } from 'fabric';
import { createFabricCanvas, createFabricImage, createFabricRect, loadImage } from './fabric-utils';

import { Template } from '@/features/templates/domain/template.types';

export interface PhotoStripOptions {
  template: Template;
  photos: string[];
  assetUrls?: Record<string, string>; // Maps asset.id to blob url
  stickers?: Array<{
    id: string;
    src: string;
    position: { x: number; y: number };
    size: number;
    rotation: number;
  }>;
  borderWidth?: number;
  spacing?: number;
}

export interface ImagePosition {
  left: number;
  top: number;
}

/**
 * Calculates canvas dimensions based on template and image sizes
 */
export function calculateCanvasDimensions(
  template: Template,
  singleWidth: number,
  singleHeight: number,
  borderWidth = 4,
  spacing = 10,
): { width: number; height: number } {
  switch (template.id) {
    case '4x1':
      return {
        width: singleWidth + borderWidth * 2,
        height: singleHeight * 4 + spacing * 3 + borderWidth * 2,
      };
    case '3x1':
      return {
        width: singleWidth + borderWidth * 2,
        height: singleHeight * 3 + spacing * 2 + borderWidth * 2,
      };
    case '2x3':
      return {
        width: singleWidth * 2 + spacing + borderWidth * 2,
        height: singleHeight * 3 + spacing * 2 + borderWidth * 2,
      };
    case '2x2':
      return {
        width: singleWidth * 2 + spacing + borderWidth * 2,
        height: singleHeight * 2 + spacing + borderWidth * 2,
      };
    case '3x3':
      return {
        width: singleWidth * 2 + spacing + borderWidth * 2,
        height: singleHeight * 2 + spacing + borderWidth * 2,
      };
    case '1x1':
      return {
        width: singleWidth + borderWidth * 2,
        height: singleHeight + borderWidth * 2,
      };
    default:
      const totalPhotos = template.captureSettings?.totalPhotos || template.slots.length;
      return {
        width: singleWidth + borderWidth * 2,
        height:
          singleHeight * totalPhotos +
          spacing * (totalPhotos - 1) +
          borderWidth * 2,
      };
  }
}

/**
 * Calculates image positions based on template layout
 */
export function calculateImagePositions(
  template: Template,
  singleWidth: number,
  singleHeight: number,
  canvasWidth: number,
  borderWidth = 4,
  spacing = 10,
): ImagePosition[] {
  const positions: ImagePosition[] = [];

  switch (template.id) {
    case '4x1':
      for (let i = 0; i < 4; i++) {
        positions.push({
          left: borderWidth,
          top: borderWidth + i * (singleHeight + spacing),
        });
      }
      break;
    case '3x1':
      for (let i = 0; i < 3; i++) {
        positions.push({
          left: borderWidth,
          top: borderWidth + i * (singleHeight + spacing),
        });
      }
      break;
    case '2x3':
      // 2x3 grid: 2 columns, 3 rows (6 photos total)
      positions.push(
        // First row
        { left: borderWidth, top: borderWidth },
        { left: borderWidth + singleWidth + spacing, top: borderWidth },
        // Second row
        { left: borderWidth, top: borderWidth + singleHeight + spacing },
        { left: borderWidth + singleWidth + spacing, top: borderWidth + singleHeight + spacing },
        // Third row
        { left: borderWidth, top: borderWidth + 2 * (singleHeight + spacing) },
        { left: borderWidth + singleWidth + spacing, top: borderWidth + 2 * (singleHeight + spacing) },
      );
      break;
    case '2x2':
      positions.push(
        { left: borderWidth, top: borderWidth },
        { left: borderWidth + singleWidth + spacing, top: borderWidth },
        { left: borderWidth, top: borderWidth + singleHeight + spacing },
        { left: borderWidth + singleWidth + spacing, top: borderWidth + singleHeight + spacing },
      );
      break;
    case '3x3':
      positions.push(
        { left: (canvasWidth - singleWidth) / 2, top: borderWidth },
        { left: borderWidth, top: borderWidth + singleHeight + spacing },
        { left: borderWidth + singleWidth + spacing, top: borderWidth + singleHeight + spacing },
      );
      break;
    case '1x1':
      positions.push({ left: borderWidth, top: borderWidth });
      break;
    default:
      const totalPhotos = template.captureSettings?.totalPhotos || template.slots.length;
      for (let i = 0; i < totalPhotos; i++) {
        positions.push({
          left: borderWidth,
          top: borderWidth + i * (singleHeight + spacing),
        });
      }
  }

  return positions;
}

/**
 * Loads all images and handles failures gracefully
 */
export async function loadImages(imageSources: string[]): Promise<HTMLImageElement[]> {
  const imagePromises = imageSources.map((src) => loadImage(src));
  const results = await Promise.allSettled(imagePromises);

  const images = results
    .filter(
      (result): result is PromiseFulfilledResult<HTMLImageElement> => result.status === 'fulfilled',
    )
    .map((result) => result.value);

  // Fill missing images if necessary
  while (images.length < imageSources.length && images.length > 0) {
    images.push(images[images.length - 1]);
  }

  return images;
}

/**
 * Creates a photo strip using Fabric.js
 */
export async function createPhotoStrip(options: PhotoStripOptions): Promise<string | null> {
  const { template, photos, assetUrls = {}, stickers = [], borderWidth = 4, spacing = 10 } = options;

  const totalPhotos = template.captureSettings?.totalPhotos || template.slots.length;
  if (photos.length !== totalPhotos) {
    return null;
  }

  try {
    // Load all images
    const images = await loadImages(photos);

    if (images.length < Math.ceil(totalPhotos * 0.75)) {
      throw new Error('Too few images loaded successfully');
    }

    if (!template.legacyLayout) {
      return createCustomTemplateStrip(template, images, stickers, assetUrls);
    }

    // Get dimensions from first image
    const singleWidth = images[0].width;
    const singleHeight = images[0].height;

    // Calculate canvas dimensions
    const { width: canvasWidth, height: canvasHeight } = calculateCanvasDimensions(
      template,
      singleWidth,
      singleHeight,
      borderWidth,
      spacing,
    );

    // Create Fabric.js canvas
    const canvasElement = document.createElement('canvas');
    const stripCanvas = createFabricCanvas(canvasElement, {
      width: canvasWidth,
      height: canvasHeight,
      backgroundColor: 'white',
    });

    // Add outer border
    const border = createFabricRect({
      left: borderWidth / 2,
      top: borderWidth / 2,
      width: canvasWidth - borderWidth,
      height: canvasHeight - borderWidth,
      stroke: 'black',
      strokeWidth: borderWidth,
    });
    stripCanvas.add(border);

    // Calculate image positions
    const imagePositions = calculateImagePositions(
      template,
      singleWidth,
      singleHeight,
      canvasWidth,
      borderWidth,
      spacing,
    );

    // Add images to canvas
    for (let i = 0; i < images.length && i < imagePositions.length; i++) {
      const fabricImg = createFabricImage(images[i], {
        left: imagePositions[i].left,
        top: imagePositions[i].top,
      });
      stripCanvas.add(fabricImg);

      // Add image border
      const imageBorder = createFabricRect({
        left: imagePositions[i].left,
        top: imagePositions[i].top,
        width: singleWidth,
        height: singleHeight,
        stroke: '#333333',
        strokeWidth: 2,
      });
      stripCanvas.add(imageBorder);
    }

    // Add stickers
    await addStickersToStrip(stripCanvas, stickers, canvasWidth, canvasHeight);

    // Add timestamp
    addTimestampToStrip(stripCanvas, borderWidth, canvasHeight);

    // Render to data URL
    const dataURL = stripCanvas.toDataURL({
      format: 'jpeg',
      quality: 0.85,
      multiplier: 1,
    });

    // Clean up
    stripCanvas.dispose();

    return dataURL;
  } catch {
    return null;
  }
}

async function createCustomTemplateStrip(
  template: Template,
  images: HTMLImageElement[],
  stickers: PhotoStripOptions['stickers'] = [],
  assetUrls: Record<string, string> = {},
): Promise<string | null> {
  const canvasElement = document.createElement('canvas');
  const stripCanvas = createFabricCanvas(canvasElement, {
    width: template.canvas.width,
    height: template.canvas.height,
    backgroundColor: template.canvas.backgroundColor || 'white',
    selection: false,
    interactive: false,
  });

  // Combine slots and assets into a single render queue sorted by zIndex
  type RenderItem = { type: 'slot'; slot: any } | { type: 'asset'; asset: any };
  const renderQueue: RenderItem[] = [
    ...(template.slots || []).map(slot => ({ type: 'slot' as const, slot })),
    ...(template.assets || []).map(asset => ({ type: 'asset' as const, asset }))
  ].sort((a, b) => {
    const aZ = a.type === 'slot' ? (a.slot.zIndex ?? 10) : (a.asset.zIndex ?? 0);
    const bZ = b.type === 'slot' ? (b.slot.zIndex ?? 10) : (b.asset.zIndex ?? 0);
    return aZ - bZ;
  });

  for (const item of renderQueue) {
    if (item.type === 'asset') {
      const asset = item.asset;
      if (!asset.isVisible || asset.type === 'thumbnail') continue;
      
      // Load asset image
      let url = assetUrls[asset.id];
      // Fallback to legacy structure if assetUrls is empty but we have background/foreground
      if (!url && asset.url) url = asset.url; // Use original if it's a real url
      if (!url) continue;

      try {
        const img = await loadImage(url);
        stripCanvas.add(
          createFabricImage(img, {
            left: asset.x,
            top: asset.y,
            scaleX: asset.scaleX,
            scaleY: asset.scaleY,
            angle: asset.rotation,
          }),
        );
      } catch (err) {
        console.error('Failed to load asset', asset.id);
      }
    } else {
      const slot = item.slot;
      if (!slot.isVisible) continue;

      const image = images[slot.captureIndex ?? 0] || images[0];
      if (!image) continue;

      const coverScale = Math.max(slot.width / image.width, slot.height / image.height);
      const imageScale = coverScale * Math.max(1, slot.cropScale ?? 1);
      const displayWidth = image.width * imageScale;
      const displayHeight = image.height * imageScale;
      const minOffsetX = slot.width - displayWidth;
      const minOffsetY = slot.height - displayHeight;
      const offsetX = Math.min(0, Math.max(slot.cropOffsetX ?? 0, minOffsetX));
      const offsetY = Math.min(0, Math.max(slot.cropOffsetY ?? 0, minOffsetY));

      const fabricImg = createFabricImage(image, {
        left: slot.x + offsetX,
        top: slot.y + offsetY,
        scaleX: imageScale,
        scaleY: imageScale,
        clipPath: createFabricRect({
          left: slot.x,
          top: slot.y,
          width: slot.width,
          height: slot.height,
          rx: slot.borderRadius ?? 0,
          ry: slot.borderRadius ?? 0,
          absolutePositioned: true,
        }),
      });
      stripCanvas.add(fabricImg);
    }
  }

  await addStickersToStrip(stripCanvas, stickers, template.canvas.width, template.canvas.height);

  const dataURL = stripCanvas.toDataURL({
    format: 'jpeg',
    quality: 0.9,
    multiplier: 1,
  });

  stripCanvas.dispose();
  return dataURL;
}

/**
 * Adds stickers to the photo strip canvas
 */
async function addStickersToStrip(
  canvas: Canvas,
  stickers: Array<{
    id: string;
    src: string;
    position: { x: number; y: number };
    size: number;
    rotation: number;
  }>,
  canvasWidth: number,
  canvasHeight: number,
): Promise<void> {
  const previewMaxWidth = 384;
  const scaleX = canvasWidth / previewMaxWidth;
  const scaleY = canvasHeight / previewMaxWidth;

  for (const sticker of stickers) {
    try {
      const stickerImg = await loadImage(sticker.src);
      const stickerSize = 60;

      const fabricSticker = createFabricImage(stickerImg, {
        left: sticker.position.x * scaleX - (stickerSize * sticker.size) / 100 / 2,
        top: sticker.position.y * scaleY - (stickerSize * sticker.size) / 100 / 2,
        scaleX: sticker.size / 100,
        scaleY: sticker.size / 100,
        angle: sticker.rotation,
      });

      canvas.add(fabricSticker);
    } catch {
      // Failed to add sticker to strip
    }
  }
}

/**
 * Adds timestamp to the photo strip
 */
function addTimestampToStrip(canvas: Canvas, borderWidth: number, canvasHeight: number): void {
  const date = new Date();
  const timestamp = date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: '2-digit',
  });

  const text = new FabricText(timestamp, {
    left: borderWidth,
    top: canvasHeight - borderWidth - 20,
    fontSize: 16,
    fill: '#333333',
    fontFamily: 'Arial',
  });

  canvas.add(text);
}
