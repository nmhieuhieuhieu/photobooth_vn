import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../infrastructure/database';
import { TemplateRepository } from '../infrastructure/repository';
import { Template } from '../domain/template.types';
import { getDefaultTemplates } from '../domain/legacy-adapter';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

export function useTemplates() {
  const { data: session, status } = useSession();
  const userId = session?.user?.id;
  const [isInitializing, setIsInitializing] = useState(true);

  // useLiveQuery will re-render components when db.templates changes
  const templates = useLiveQuery(
    async () => {
      if (status !== 'authenticated' || !userId) {
        return [];
      }
      return TemplateRepository.getAll(userId);
    },
    [status, userId],
    []
  );

  useEffect(() => {
    // Seed default templates if DB is completely empty
    const seedDB = async () => {
      try {
        const count = await db.templates.count();
        if (count === 0) {
          const defaults = getDefaultTemplates();
          for (const t of defaults) {
            // Built-in templates don't need a userId in our logic
            await db.templates.put(t); 
          }
        }
      } catch (err) {
        console.error('Failed to seed templates', err);
      } finally {
        setIsInitializing(false);
      }
    };
    seedDB();
  }, []);

  return {
    templates: templates || [],
    isLoading: isInitializing || status === 'loading',
    
    // Actions
    getTemplate: (id: string) => userId ? TemplateRepository.getById(id, userId) : Promise.resolve(undefined),
    getTemplateAssets: TemplateRepository.getAssetsByTemplateId,
    saveTemplate: (template: Template) => {
      if (!userId) throw new Error("Must be logged in to save template");
      return TemplateRepository.save(template, userId);
    },
    saveTemplateAsset: TemplateRepository.saveAsset,
    deleteTemplate: (id: string) => {
      if (!userId) throw new Error("Must be logged in to delete template");
      return TemplateRepository.delete(id, userId);
    },
    duplicateTemplate: (id: string, newName?: string) => {
      if (!userId) throw new Error("Must be logged in to duplicate template");
      return TemplateRepository.duplicate(id, userId, newName);
    },
  };
}
