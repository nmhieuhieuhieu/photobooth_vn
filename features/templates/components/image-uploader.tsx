'use client';

import React, { useState, useCallback, useRef } from 'react';
import { validateImageFile } from '../utils/file-validator';
import { getImageDimensions, ImageDimensions } from '../utils/image-utils';
import { UploadCloud, Image as ImageIcon, AlertCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ImageUploaderProps {
  onImageSelected: (file: File, dimensions: ImageDimensions) => void;
  onClear?: () => void;
  currentImageUrl?: string;
  label?: string;
  description?: string;
  variant?: 'default' | 'pink' | 'blue';
}

export default function ImageUploader({ 
  onImageSelected, 
  onClear,
  currentImageUrl,
  label = 'Tải ảnh lên',
  description = 'Kéo thả hoặc click để chọn ảnh',
  variant = 'default'
}: ImageUploaderProps) {
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setIsLoading(true);
    
    try {
      const validationError = await validateImageFile(file, 5);
      if (validationError) {
        setError(validationError);
        setIsLoading(false);
        return;
      }

      const dimensions = await getImageDimensions(file);
      onImageSelected(file, dimensions);
    } catch (err) {
      setError('Đã có lỗi xảy ra khi xử lý ảnh.');
    } finally {
      setIsLoading(false);
    }
  };

  const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFile(e.target.files[0]);
    }
  }, []);

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  // Button styles based on variant
  let containerClasses = "border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer border-gray-300 hover:border-gray-400 bg-gray-50";
  let iconNode = <UploadCloud className="w-6 h-6 text-indigo-500" />;
  
  if (variant === 'pink') {
    containerClasses = "border-2 rounded-xl p-3 text-center transition-all cursor-pointer border-pink-200 hover:border-pink-300 bg-pink-50 hover:bg-pink-100 flex items-center justify-center gap-3";
    iconNode = <UploadCloud className="w-5 h-5 text-pink-500" />;
  } else if (variant === 'blue') {
    containerClasses = "border-2 rounded-xl p-3 text-center transition-all cursor-pointer border-blue-200 hover:border-blue-300 bg-blue-50 hover:bg-blue-100 flex items-center justify-center gap-3";
    iconNode = <UploadCloud className="w-5 h-5 text-blue-500" />;
  }

  return (
    <div className="w-full">
      {error && <div className="text-red-500 text-xs mb-2">{error}</div>}
      
      <div className="flex items-center gap-2">
        <div className={`flex-1 ${containerClasses}`} onClick={triggerFileInput}>
          {isLoading ? (
             <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin"></div>
          ) : (
            iconNode
          )}
          <div className="flex flex-col items-start">
            <span className={`text-sm font-medium ${variant === 'pink' ? 'text-pink-600' : variant === 'blue' ? 'text-blue-600' : 'text-gray-700'}`}>
              {currentImageUrl ? `Thay đổi ${label}` : label}
            </span>
            {description && variant !== 'default' && (
              <span className={`text-[10px] ${variant === 'pink' ? 'text-pink-400' : 'text-blue-400'}`}>{description}</span>
            )}
          </div>
        </div>

        {currentImageUrl && onClear && (
          <Button 
            type="button" 
            variant="outline" 
            size="icon" 
            className="shrink-0 h-[52px] w-[52px] border-red-200 text-red-500 hover:bg-red-50 hover:text-red-600"
            onClick={onClear}
            title="Gỡ ảnh"
          >
            <X className="w-4 h-4" />
          </Button>
        )}
      </div>
      
      <input
        type="file"
        ref={fileInputRef}
        onChange={onChange}
        accept="image/png, image/jpeg, image/webp"
        className="hidden"
      />
    </div>
  );
}
