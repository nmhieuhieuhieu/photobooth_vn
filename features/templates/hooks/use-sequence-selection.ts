import { useState, useEffect, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Template } from '@/features/templates/domain/template.types';

export type SelectedLayout = {
  sequenceId: string;
  templateId: string;
  order: number;
};

const STORAGE_KEY = 'photobooth_sequence_selection';

export function useSequenceSelection(availableTemplates: Template[]) {
  const [selectedLayouts, setSelectedLayouts] = useState<SelectedLayout[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initialize from sessionStorage
  useEffect(() => {
    if (availableTemplates.length === 0) {
      return;
    }

    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as SelectedLayout[];
        // Filter out any templates that no longer exist
        const validLayouts = parsed
          .filter(layout => availableTemplates.some(t => t.id === layout.templateId))
          .map((layout, index) => ({ ...layout, order: index + 1 })); // Recalculate order just in case
        
        setSelectedLayouts(validLayouts);
        if (parsed.length !== validLayouts.length) {
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(validLayouts));
        }
      }
    } catch (e) {
      console.error('Failed to parse sequence selection from storage', e);
    } finally {
      setIsInitialized(true);
    }
  }, [availableTemplates]);

  // Sync to sessionStorage on change
  useEffect(() => {
    if (isInitialized) {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selectedLayouts));
    }
  }, [selectedLayouts, isInitialized]);

  const addLayout = useCallback((templateId: string) => {
    setSelectedLayouts(prev => {
      const newLayout: SelectedLayout = {
        sequenceId: uuidv4(),
        templateId,
        order: prev.length + 1,
      };
      return [...prev, newLayout];
    });
  }, []);

  const removeLayout = useCallback((sequenceId: string) => {
    setSelectedLayouts(prev => {
      const filtered = prev.filter(layout => layout.sequenceId !== sequenceId);
      // Recalculate orders
      return filtered.map((layout, index) => ({
        ...layout,
        order: index + 1,
      }));
    });
  }, []);

  const toggleLayout = useCallback((templateId: string) => {
    setSelectedLayouts(prev => {
      const existing = prev.find(l => l.templateId === templateId);
      if (existing) {
        // Remove it
        const filtered = prev.filter(l => l.sequenceId !== existing.sequenceId);
        return filtered.map((layout, index) => ({ ...layout, order: index + 1 }));
      } else {
        // Add it
        return [...prev, { sequenceId: uuidv4(), templateId, order: prev.length + 1 }];
      }
    });
  }, []);

  const reorderLayouts = useCallback((oldIndex: number, newIndex: number) => {
    setSelectedLayouts(prev => {
      if (oldIndex < 0 || oldIndex >= prev.length || newIndex < 0 || newIndex >= prev.length) {
        return prev;
      }
      
      const newLayouts = [...prev];
      const [movedItem] = newLayouts.splice(oldIndex, 1);
      newLayouts.splice(newIndex, 0, movedItem);
      
      // Recalculate orders
      return newLayouts.map((layout, index) => ({
        ...layout,
        order: index + 1,
      }));
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedLayouts([]);
  }, []);

  return {
    selectedLayouts,
    isInitialized,
    addLayout,
    removeLayout,
    toggleLayout,
    reorderLayouts,
    clearSelection,
  };
}
