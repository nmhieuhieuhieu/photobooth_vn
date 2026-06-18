import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { Template } from '../domain/template.types';
import { CaptureSequenceConfig, SelectedLayoutSequenceItem } from '../domain/sequence.types';
import { getUniqueCaptureIndexes } from '../utils/sequence-calculator';
import { SelectedLayout } from './use-sequence-selection';

interface CaptureSequenceState {
  sequenceItems: SelectedLayoutSequenceItem[];
  activeSequenceId: string | null;
  activeCaptureIndex: number | null;
  draftCountdown: number;
  config: CaptureSequenceConfig;
  
  initializeSequence: (selectedLayouts: SelectedLayout[], templates: Template[]) => void;
  selectCapture: (sequenceId: string, captureIndex: number) => void;
  setDraftCountdown: (seconds: number) => void;
  applyCountdown: () => void;
  applyToLayout: (sequenceId: string) => void;
  applyToSequence: () => void;
  resetCountdown: () => void;
}

const DEFAULT_CONFIG: CaptureSequenceConfig = {
  defaultCountdownSeconds: 3,
  processingSeconds: 1,
  betweenCapturesSeconds: 1,
  betweenLayoutsSeconds: 2,
};

function buildCountdownsForTemplate(
  template: Template,
  existingCountdowns: SelectedLayoutSequenceItem['countdowns'] | undefined,
  defaultSeconds: number,
) {
  const existingByIndex = new Map(
    (existingCountdowns || []).map(countdown => [countdown.captureIndex, countdown.seconds]),
  );

  return getUniqueCaptureIndexes(template).map(captureIndex => ({
    captureIndex,
    seconds: existingByIndex.get(captureIndex) ?? defaultSeconds,
  }));
}

export const useCaptureSequenceStore = create<CaptureSequenceState>()(
  persist(
    (set, get) => ({
      sequenceItems: [],
      activeSequenceId: null,
      activeCaptureIndex: null,
      draftCountdown: DEFAULT_CONFIG.defaultCountdownSeconds,
      config: DEFAULT_CONFIG,

      initializeSequence: (selectedLayouts, templates) => {
        const { sequenceItems } = get();
        const newItems: SelectedLayoutSequenceItem[] = selectedLayouts.map(layout => {
          const existingItem = sequenceItems.find(item => item.sequenceId === layout.sequenceId);
          const template = templates.find(t => t.id === layout.templateId);

          if (existingItem) {
            return {
              ...existingItem,
              ...layout,
              countdowns: template
                ? buildCountdownsForTemplate(template, existingItem.countdowns, get().config.defaultCountdownSeconds)
                : existingItem.countdowns,
            };
          }

          return {
            ...layout,
            countdowns: template
              ? buildCountdownsForTemplate(template, undefined, get().config.defaultCountdownSeconds)
              : [],
          };
        });

        // Filter out templates that no longer exist in available templates
        const validItems = newItems.filter(item => 
          templates.some(t => t.id === item.templateId)
        );

        const firstItem = validItems[0];
        const firstCapture = firstItem?.countdowns[0];

        set({
          sequenceItems: validItems,
          activeSequenceId: firstItem?.sequenceId ?? null,
          activeCaptureIndex: firstCapture?.captureIndex ?? null,
          draftCountdown: firstCapture?.seconds ?? get().config.defaultCountdownSeconds,
        });
      },

      selectCapture: (sequenceId, captureIndex) => {
        const { sequenceItems } = get();
        const item = sequenceItems.find(i => i.sequenceId === sequenceId);
        const countdown = item?.countdowns.find(c => c.captureIndex === captureIndex)?.seconds || DEFAULT_CONFIG.defaultCountdownSeconds;
        
        set({
          activeSequenceId: sequenceId,
          activeCaptureIndex: captureIndex,
          draftCountdown: countdown,
        });
      },

      setDraftCountdown: (seconds) => {
        set({ draftCountdown: seconds });
      },

      applyCountdown: () => {
        const { activeSequenceId, activeCaptureIndex, draftCountdown, sequenceItems } = get();
        if (!activeSequenceId || activeCaptureIndex === null) return;

        set({
          sequenceItems: sequenceItems.map(item => {
            if (item.sequenceId !== activeSequenceId) return item;
            return {
              ...item,
              countdowns: item.countdowns.map(c => 
                c.captureIndex === activeCaptureIndex ? { ...c, seconds: draftCountdown } : c
              ),
            };
          }),
        });
      },

      applyToLayout: (sequenceId) => {
        const { draftCountdown, sequenceItems } = get();
        set({
          sequenceItems: sequenceItems.map(item => {
            if (item.sequenceId !== sequenceId) return item;
            return {
              ...item,
              countdowns: item.countdowns.map(c => ({ ...c, seconds: draftCountdown })),
            };
          }),
        });
      },

      applyToSequence: () => {
        const { draftCountdown, sequenceItems } = get();
        set({
          sequenceItems: sequenceItems.map(item => ({
            ...item,
            countdowns: item.countdowns.map(c => ({ ...c, seconds: draftCountdown })),
          })),
        });
      },

      resetCountdown: () => {
        const { activeSequenceId, activeCaptureIndex, sequenceItems, config } = get();
        if (!activeSequenceId || activeCaptureIndex === null) return;

        set({
          draftCountdown: config.defaultCountdownSeconds,
          sequenceItems: sequenceItems.map(item => {
            if (item.sequenceId !== activeSequenceId) return item;
            return {
              ...item,
              countdowns: item.countdowns.map(c => 
                c.captureIndex === activeCaptureIndex ? { ...c, seconds: config.defaultCountdownSeconds } : c
              ),
            };
          }),
        });
      },
    }),
    {
      name: 'photobooth_sequence_config',
      version: 1, // Add versioning for future migrations
    }
  )
);
