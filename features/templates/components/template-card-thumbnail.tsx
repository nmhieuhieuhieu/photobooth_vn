'use client';

import React, { useEffect, useState, useRef } from 'react';
import { db } from '../infrastructure/database';
import { Template } from '../domain/template.types';
import { TemplateThumbnailCanvas } from './template-thumbnail-canvas';

export function TemplateCardThumbnail({ template }: { template: Template }) {
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let url: string | null = null;
    let isMounted = true;

    if (!template.thumbnailAssetId) {
      return; // No custom thumbnail, we'll use fallback
    }

    // Intersection Observer for Lazy Loading
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !thumbnailUrl && !isLoading) {
        setIsLoading(true);
        const loadThumbnail = async () => {
          try {
            const asset = await db.templateAssets.get(template.thumbnailAssetId!);
            if (asset && isMounted) {
              url = URL.createObjectURL(asset.blob);
              setThumbnailUrl(url);
            }
          } catch (error) {
            console.error('Failed to load thumbnail:', error);
          } finally {
            if (isMounted) setIsLoading(false);
          }
        };
        loadThumbnail();
        observer.disconnect(); // Only load once
      }
    }, { rootMargin: '100px' });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      isMounted = false;
      observer.disconnect();
      if (url) URL.revokeObjectURL(url);
    };
  }, [template.thumbnailAssetId]);

  return (
    <div ref={containerRef} className="flex flex-col items-center justify-center w-full h-full">
      {thumbnailUrl ? (
        <img 
          src={thumbnailUrl} 
          alt={template.name} 
          className="max-h-[140px] max-w-full object-contain rounded-md shadow-sm border border-slate-100" 
        />
      ) : isLoading ? (
        <div className="w-[100px] h-[140px] animate-pulse bg-slate-100 rounded-md border border-slate-200" />
      ) : (
        <div className="flex items-center justify-center w-full h-full">
          <TemplateThumbnailCanvas 
            template={template} 
            maxWidth={160}
            maxHeight={140}
            className="!border-0 !shadow-none !bg-transparent !p-0 !m-0" 
          />
        </div>
      )}
    </div>
  );
}
