import { db } from './database';
import { Template } from '../domain/template.types';
import { parseTemplate } from '../domain/template.validation';
import { v4 as uuidv4 } from 'uuid';

export class TemplateRepository {
  
  /**
   * Get all templates
   */
  static async getAll(userId: string): Promise<Template[]> {
    const records = await db.templates
      .filter(t => t.source === 'BUILT_IN' || t.userId === userId)
      .toArray();
    // In a real scenario you might want to silently ignore or log failing parses,
    // but here we map and let validation throw if DB gets corrupted.
    return records.map(record => parseTemplate(record));
  }

  /**
   * Get template by ID
   */
  static async getById(id: string, userId: string): Promise<Template | undefined> {
    const record = await db.templates.get(id);
    if (!record) return undefined;
    if (record.source === 'USER' && record.userId !== userId) return undefined;
    return parseTemplate(record);
  }

  /**
   * Get all assets for a specific template
   */
  static async getAssetsByTemplateId(templateId: string) {
    return db.templateAssets.where('templateId').equals(templateId).toArray();
  }

  static async save(template: Template, userId: string): Promise<void> {
    const existing = await db.templates.get(template.id);
    if (existing && (existing.isReadOnly || existing.source === 'BUILT_IN')) {
      throw new Error(`Cannot update a built-in or read-only template: ${template.id}`);
    }
    
    // Enforce ownership
    const validTemplate = parseTemplate({
      ...template,
      userId: existing?.userId || userId,
      source: existing?.source || 'USER'
    });
    
    if (validTemplate.source === 'USER' && validTemplate.userId !== userId) {
      throw new Error(`Cannot save another user's template: ${template.id}`);
    }

    await db.templates.put(validTemplate);
  }

  /**
   * Duplicate an existing template
   */
  static async duplicate(id: string, userId: string, newName?: string): Promise<Template> {
    return db.transaction('rw', db.templates, db.templateAssets, async () => {
      const template = await db.templates.get(id);
      if (!template) {
        throw new Error(`Template with id ${id} not found`);
      }

      const newTemplateId = uuidv4();
      const duplicate: Template = {
        ...template,
        id: newTemplateId,
        name: newName || `${template.name} (Copy)`,
        userId,
        source: 'USER',
        isReadOnly: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      await db.templates.add(duplicate);

      // Duplicate associated assets
      const assets = await db.templateAssets.where('templateId').equals(id).toArray();
      const newAssets = assets.map(asset => ({
        ...asset,
        id: uuidv4(),
        templateId: newTemplateId,
        createdAt: Date.now()
      }));
      
      if (newAssets.length > 0) {
         await db.templateAssets.bulkAdd(newAssets);
      }

      return parseTemplate(duplicate);
    });
  }

  static async delete(id: string, userId: string): Promise<void> {
    return db.transaction('rw', db.templates, db.templateAssets, async () => {
      const existing = await db.templates.get(id);
      if (existing && (existing.isReadOnly || existing.source === 'BUILT_IN')) {
        throw new Error(`Cannot delete a built-in or read-only template: ${id}`);
      }
      if (existing && existing.userId !== userId) {
        throw new Error(`Cannot delete another user's template: ${id}`);
      }

      // Delete assets first
      const assets = await db.templateAssets.where('templateId').equals(id).toArray();
      const assetIds = assets.map(a => a.id);
      if (assetIds.length > 0) {
        await db.templateAssets.bulkDelete(assetIds);
      }
      
      // Delete template
      await db.templates.delete(id);
    });
  }

  /**
   * Save a blob asset linked to a template
   */
  static async saveAsset(
    templateId: string,
    type: string,
    blob: Blob,
    contentType: string = 'image/png',
    assetId?: string
  ): Promise<string> {
    const id = assetId ?? uuidv4();
    await db.templateAssets.add({
      id,
      templateId,
      type: type as any,
      blob,
      mimeType: contentType,
      createdAt: Date.now()
    });
    return id;
  }
}
