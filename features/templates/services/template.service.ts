import { v4 as uuidv4 } from 'uuid';
import { Template } from '../domain/template.types';
import { TemplateRepository } from '../infrastructure/repository';

export class TemplateService {
  /**
   * Generates a unique template name by appending "(Tùy chỉnh)" and a counter if needed
   */
  static generateUniqueTemplateName(baseName: string, existingNames: string[]): string {
    const defaultSuffix = ' (Tùy chỉnh)';
    let newName = baseName.includes(defaultSuffix) ? baseName : `${baseName}${defaultSuffix}`;
    
    if (!existingNames.includes(newName)) {
      return newName;
    }

    let counter = 2;
    let nameWithCounter = `${newName} ${counter}`;
    while (existingNames.includes(nameWithCounter)) {
      counter++;
      nameWithCounter = `${newName} ${counter}`;
    }
    return nameWithCounter;
  }

  /**
   * Clone a built-in template into a new user template
   */
  static cloneBuiltInTemplate(templateData: Template): Partial<Template> {
    const newId = uuidv4();
    const newName = TemplateService.generateUniqueTemplateName(templateData.name, []);
    
    // Create new IDs for slots and assets so they don't conflict
    const slotIds: Record<string, string> = {};
    const assetIds: Record<string, string> = {};

    templateData.slots.forEach(slot => { slotIds[slot.id] = uuidv4(); });
    templateData.assets.forEach(asset => { assetIds[asset.id] = uuidv4(); });

    return {
      id: newId,
      name: newName,
      slots: templateData.slots.map(slot => ({ ...slot, id: slotIds[slot.id]! })),
      assets: templateData.assets.map(asset => ({ ...asset, id: assetIds[asset.id]! })),
    };
  }
}
