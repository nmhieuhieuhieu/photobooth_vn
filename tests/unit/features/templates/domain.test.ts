import { describe, expect, it } from 'vitest';
import { parseTemplate } from '@/features/templates/domain/template.validation';
import { migrateLegacyTemplate, legacyTemplatesData } from '@/features/templates/domain/legacy-adapter';

describe('Template Domain Validation', () => {
  it('parses migrated legacy templates successfully', () => {
    for (const legacy of legacyTemplatesData) {
      const migrated = migrateLegacyTemplate(legacy);
      expect(() => parseTemplate(migrated)).not.toThrow();
    }
  });

  it('rejects unsupported schema version', () => {
    const validTemplate = migrateLegacyTemplate(legacyTemplatesData[0]);
    expect(() => parseTemplate({ ...validTemplate, schemaVersion: 2 })).toThrow(/Unsupported schema version/);
  });

  it('rejects templates with no slots', () => {
    const validTemplate = migrateLegacyTemplate(legacyTemplatesData[0]);
    expect(() => parseTemplate({ ...validTemplate, slots: [] })).toThrow(/must have at least one slot/);
  });

  it('rejects templates with duplicate slot IDs', () => {
    const validTemplate = migrateLegacyTemplate(legacyTemplatesData[0]);
    const duplicateSlots = [...validTemplate.slots, validTemplate.slots[0]];
    expect(() => parseTemplate({ ...validTemplate, slots: duplicateSlots })).toThrow(/Duplicate slot ID/);
  });

  it('rejects slots outside canvas bounds', () => {
    const validTemplate = migrateLegacyTemplate(legacyTemplatesData[0]);
    const outOfBoundsSlots = [
      {
        id: '123e4567-e89b-12d3-a456-426614174000',
        x: 9999, // out of bounds
        y: 0,
        width: 100,
        height: 100,
        rotation: 0,
        captureIndex: 0,
      }
    ];
    expect(() => parseTemplate({ ...validTemplate, slots: outOfBoundsSlots })).toThrow(/outside the canvas bounds/);
  });

  it('rejects invalid captureIndex exceeding totalPhotos', () => {
    const validTemplate = migrateLegacyTemplate(legacyTemplatesData[0]);
    const invalidSlots = validTemplate.slots.map(s => ({ ...s, captureIndex: 99 })); // totalPhotos is 4
    expect(() => parseTemplate({ ...validTemplate, slots: invalidSlots })).toThrow(/exceeds totalPhotos/);
  });
});
