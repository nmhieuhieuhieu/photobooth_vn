import { z } from 'zod';

export const PhotoSlotSchema = z.object({
  id: z.string().uuid(),
  x: z.number().default(0),
  y: z.number().default(0),
  width: z.number(),
  height: z.number(),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
  rotation: z.number().default(0),
  zIndex: z.number().default(10),
  isVisible: z.boolean().default(true),
  isLocked: z.boolean().default(false),
  cropScale: z.number().positive().default(1),
  cropOffsetX: z.number().default(0),
  cropOffsetY: z.number().default(0),
  borderRadius: z.number().min(0).default(24),
  captureIndex: z.number().int().min(0).optional(),
});

export const AssetSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['background', 'foreground', 'overlay', 'thumbnail', 'image']),
  url: z.string().url().or(z.string()), // URL or blob reference
  originalWidth: z.number().default(100),
  originalHeight: z.number().default(100),
  x: z.number().default(0),
  y: z.number().default(0),
  scaleX: z.number().default(1),
  scaleY: z.number().default(1),
  rotation: z.number().default(0),
  zIndex: z.number().default(0),
  isVisible: z.boolean().default(true),
  isLocked: z.boolean().default(false),
});

export const CanvasSettingsSchema = z.object({
  width: z.number().positive(),
  height: z.number().positive(),
  backgroundColor: z.string().optional(),
});

export const CaptureSettingsSchema = z.object({
  delayBetweenPhotos: z.number().min(0).default(5000),
  totalPhotos: z.number().positive().min(1),
});

export const TemplateSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  description: z.string().optional(),
  userId: z.string().nullable().optional(),
  schemaVersion: z.number().int().default(1),
  createdAt: z.string().datetime().or(z.number()),
  updatedAt: z.string().datetime().or(z.number()),
  
  canvas: CanvasSettingsSchema,
  slots: z.array(PhotoSlotSchema),
  assets: z.array(AssetSchema).default([]),
  captureSettings: CaptureSettingsSchema,
  
  source: z.enum(['BUILT_IN', 'USER']).default('USER'),
  isReadOnly: z.boolean().default(false),
  thumbnailAssetId: z.string().optional(),
  
  // Legacy fields for backward compatibility mapping purposes
  legacySize: z.string().optional(),
  legacyAspectRatio: z.number().optional(),
  legacyOrientation: z.enum(['portrait', 'landscape']).optional(),
  legacyLayout: z.enum(['vertical', 'grid', 'single']).optional(),
}).refine(data => {
  if (data.source === 'USER' && !data.userId) {
    return false;
  }
  return true;
}, {
  message: "User templates must have a userId",
  path: ["userId"]
});
