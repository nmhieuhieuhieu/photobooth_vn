import { z } from 'zod';
import {
  TemplateSchema,
  PhotoSlotSchema,
  AssetSchema,
  CanvasSettingsSchema,
  CaptureSettingsSchema,
} from './template.schema';

export type Template = z.infer<typeof TemplateSchema>;
export type PhotoSlot = z.infer<typeof PhotoSlotSchema>;
export type TemplateAsset = z.infer<typeof AssetSchema>;
export type CanvasSettings = z.infer<typeof CanvasSettingsSchema>;
export type CaptureSettings = z.infer<typeof CaptureSettingsSchema>;
