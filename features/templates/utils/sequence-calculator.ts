import { Template } from '../domain/template.types';
import { CaptureSequenceConfig, SelectedLayoutSequenceItem } from '../domain/sequence.types';

export function getUniqueCaptureIndexes(template: Template): number[] {
  return Array.from({ length: getCaptureCount(template) }, (_, index) => index);
}

export function getCaptureCount(template: Template): number {
  if (!template) {
    return 0;
  }

  const totalPhotos = Math.max(0, Math.floor(template.captureSettings?.totalPhotos || 0));
  const slotCount = template.slots?.length || 0;

  if (template.legacyLayout) {
    return totalPhotos || slotCount;
  }

  return slotCount || totalPhotos;
}

export function getSlotsInCaptureOrder(template: Template): Template['slots'] {
  return [...(template.slots || [])].sort((a, b) => {
    const yDiff = a.y - b.y;
    if (Math.abs(yDiff) > 1) {
      return yDiff;
    }

    return a.x - b.x;
  });
}

export function createSequentialCaptureTemplate(template: Template): Template {
  const orderedSlotIds = new Map(
    getSlotsInCaptureOrder(template).map((slot, index) => [slot.id, index]),
  );
  const totalPhotos = getCaptureCount(template);

  return {
    ...template,
    slots: template.slots.map((slot) => ({
      ...slot,
      captureIndex: orderedSlotIds.get(slot.id) ?? slot.captureIndex,
    })),
    captureSettings: {
      ...template.captureSettings,
      totalPhotos,
    },
  };
}

export function calculateEstimatedDuration(
  sequenceItems: SelectedLayoutSequenceItem[],
  templates: Template[],
  config: CaptureSequenceConfig
): number {
  let totalSeconds = 0;

  for (let i = 0; i < sequenceItems.length; i++) {
    const item = sequenceItems[i];
    const template = templates.find(t => t.id === item.templateId);
    if (!template) continue;

    const uniqueIndexes = getUniqueCaptureIndexes(template);
    
    for (let j = 0; j < uniqueIndexes.length; j++) {
      const idx = uniqueIndexes[j];
      const countdownConfig = item.countdowns.find(c => c.captureIndex === idx);
      const countdown = countdownConfig ? countdownConfig.seconds : config.defaultCountdownSeconds;
      
      // Countdown time
      totalSeconds += countdown;
      
      // Processing time after capture
      totalSeconds += config.processingSeconds;
      
      // Delay between captures in the same layout
      if (j < uniqueIndexes.length - 1) {
        totalSeconds += config.betweenCapturesSeconds;
      }
    }

    // Delay between layouts
    if (i < sequenceItems.length - 1) {
      totalSeconds += config.betweenLayoutsSeconds;
    }
  }

  return totalSeconds;
}
