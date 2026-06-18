import { z } from 'zod';
import { TemplateSchema } from './template.schema';
import { Template } from './template.types';

export class TemplateValidationError extends Error {
  constructor(message: string, public details?: any) {
    super(message);
    this.name = 'TemplateValidationError';
  }
}

export function parseTemplate(data: unknown): Template {
  try {
    const template = TemplateSchema.parse(data);
    
    // Check version
    if (template.schemaVersion !== 1) {
      throw new TemplateValidationError(`Unsupported schema version: ${template.schemaVersion}`);
    }
    
    // Check empty slots
    if (!template.slots || template.slots.length === 0) {
      throw new TemplateValidationError('Template must have at least one slot');
    }
    
    // Check duplicate slot IDs
    const slotIds = new Set();
    for (const slot of template.slots) {
      if (slotIds.has(slot.id)) {
        throw new TemplateValidationError(`Duplicate slot ID found: ${slot.id}`);
      }
      slotIds.add(slot.id);
    }
    
    // Check out of bounds slots
    const { width: canvasW, height: canvasH } = template.canvas;
    for (const slot of template.slots) {
      if (slot.x < 0 || slot.y < 0 || slot.x + slot.width > canvasW || slot.y + slot.height > canvasH) {
        throw new TemplateValidationError(`Slot ${slot.id} is outside the canvas bounds`);
      }
    }
    
    // Check valid capture indexes (should be sequential from 0 or within 0 to slots.length-1)
    const maxIndex = Math.max(...template.slots.map(s => s.captureIndex ?? 0));
    if (maxIndex >= template.captureSettings.totalPhotos) {
       throw new TemplateValidationError(`captureIndex ${maxIndex} exceeds totalPhotos ${template.captureSettings.totalPhotos}`);
    }

    return template;
  } catch (error) {
    if (error instanceof z.ZodError) {
      throw new TemplateValidationError('Invalid template data structure', error.issues);
    }
    throw error;
  }
}
