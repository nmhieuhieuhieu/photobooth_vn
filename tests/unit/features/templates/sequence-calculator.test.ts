import { describe, expect, it } from 'vitest';
import { migrateLegacyTemplate, legacyTemplatesData } from '@/features/templates/domain/legacy-adapter';
import {
  createSequentialCaptureTemplate,
  getCaptureCount,
  getUniqueCaptureIndexes,
} from '@/features/templates/utils/sequence-calculator';

describe('sequence-calculator', () => {
  it('uses captureSettings.totalPhotos to keep legacy layout capture indexes complete', () => {
    const grid2x3 = migrateLegacyTemplate(legacyTemplatesData.find((template) => template.id === '2x3'));
    const templateWithMissingSlot = {
      ...grid2x3,
      slots: grid2x3.slots.slice(0, 5),
    };

    expect(getUniqueCaptureIndexes(templateWithMissingSlot)).toEqual([0, 1, 2, 3, 4, 5]);
    expect(getCaptureCount(templateWithMissingSlot)).toBe(6);
  });

  it('does not capture unused configured photos for custom templates', () => {
    const grid2x2 = migrateLegacyTemplate(legacyTemplatesData.find((template) => template.id === '2x2'));
    const customTemplateWithTooManyPhotos = {
      ...grid2x2,
      legacyLayout: undefined,
      captureSettings: {
        ...grid2x2.captureSettings,
        totalPhotos: 6,
      },
    };

    expect(getUniqueCaptureIndexes(customTemplateWithTooManyPhotos)).toEqual([0, 1, 2, 3]);
    expect(getCaptureCount(customTemplateWithTooManyPhotos)).toBe(4);
  });

  it('renumbers custom slots by visual order before rendering', () => {
    const grid2x2 = migrateLegacyTemplate(legacyTemplatesData.find((template) => template.id === '2x2'));
    const customTemplate = {
      ...grid2x2,
      legacyLayout: undefined,
      slots: grid2x2.slots.map((slot, index) => ({
        ...slot,
        captureIndex: [3, 1, 2, 0][index],
      })),
    };

    const normalized = createSequentialCaptureTemplate(customTemplate);
    const captureIndexesByPosition = [...normalized.slots]
      .sort((a, b) => (a.y - b.y) || (a.x - b.x))
      .map((slot) => slot.captureIndex);

    expect(captureIndexesByPosition).toEqual([0, 1, 2, 3]);
  });
});
