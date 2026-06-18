import React, { useState, useEffect } from 'react';
import { Clock3, Timer, Image as ImageIcon, Trash2 } from 'lucide-react';
import { SelectedLayoutSequenceItem } from '../../domain/sequence.types';

interface SequenceCaptureStatusBarProps {
  controller: any;
  sequenceItems: SelectedLayoutSequenceItem[];
}

export function SequenceCaptureStatusBar({
  controller,
  sequenceItems,
}: SequenceCaptureStatusBarProps) {
  const photoMappings: { sequenceId: string, captureIndex: number }[] = [];
  sequenceItems.forEach(item => {
    const uniqueIndexes = Array.from(new Set(item.countdowns.map(c => c.captureIndex))).sort((a, b) => a - b);
    uniqueIndexes.forEach(idx => {
      photoMappings.push({ sequenceId: item.sequenceId, captureIndex: idx });
    });
  });

  const allCapturedPhotos = photoMappings.map(({ sequenceId, captureIndex }) => {
    return controller.capturedPhotos[sequenceId]?.[captureIndex] || "";
  });
  const totalCaptures = photoMappings.length;
  const completedCaptures = allCapturedPhotos.filter(Boolean).length;
  const progressPercent = totalCaptures > 0 ? Math.round((completedCaptures / totalCaptures) * 100) : 0;

  // Calculate current countdown estimate based on the active config
  let currentCountdownStr = "-";
  if (controller.status === 'countdown' || controller.status === 'preparing') {
    const activeItem = sequenceItems.find(i => i.sequenceId === controller.activeSequenceId);
    if (activeItem) {
      const currentCaptureIndex = controller.captureIndexes[controller.activeCapturePosition];
      const countdownConfig = activeItem.countdowns.find(c => c.captureIndex === currentCaptureIndex);
      if (countdownConfig) {
        currentCountdownStr = `${countdownConfig.seconds} giây`;
      }
    }
  }

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, index: number } | null>(null);

  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    window.addEventListener('click', handleClickOutside);
    return () => window.removeEventListener('click', handleClickOutside);
  }, []);

  const handleContextMenu = (e: React.MouseEvent, index: number) => {
    e.preventDefault();
    if (!allCapturedPhotos[index]) return; // Only show menu if there is a photo
    setContextMenu({ x: e.clientX, y: e.clientY, index });
  };

  const handleDeleteAndRetake = () => {
    if (contextMenu !== null) {
      const mapping = photoMappings[contextMenu.index];
      if (mapping && controller.retakeSpecificPhoto) {
        controller.retakeSpecificPhoto(mapping.sequenceId, mapping.captureIndex);
      } else {
        controller.retakeLastPhoto();
      }
    }
    setContextMenu(null);
  };

  return (
    <div className="flex flex-col gap-4 w-full">
      {/* Progress & Stats Row */}
      <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-4 flex items-center justify-between">
        
        {/* Total Progress */}
        <div className="flex items-center gap-4 flex-1">
          <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div className="flex-1 max-w-sm mr-4 md:mr-8">
            <div className="flex justify-between items-end mb-1.5">
              <div className="flex flex-col">
                <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Tổng tiến trình</span>
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-bold text-gray-900">{completedCaptures} / {totalCaptures}</span>
                  <span className="text-[13px] font-medium text-gray-500">lần chụp</span>
                </div>
              </div>
              <div className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md">{progressPercent}%</div>
            </div>
            {/* Progress Bar */}
            <div className="h-2 w-full bg-purple-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-purple-600 rounded-full transition-all duration-500 ease-in-out" 
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="hidden md:block w-px h-10 bg-gray-200 mx-2 lg:mx-6"></div>

        {/* Current Timer Info */}
        <div className="flex items-center gap-4 min-w-0 md:min-w-[180px]">
          <div className="w-10 h-10 rounded-full bg-purple-50 flex items-center justify-center text-purple-600 shrink-0">
            <Clock3 className="w-5 h-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Đếm ngược</span>
            <span className="text-base font-bold text-purple-600">{currentCountdownStr}</span>
          </div>
        </div>

        <div className="hidden md:block w-px h-10 bg-gray-200 mx-2 lg:mx-6"></div>

        {/* Mode Info */}
        <div 
          className="min-w-[100px] cursor-pointer group flex flex-col" 
          onClick={() => controller.toggleAutoCapture()}
          title="Nhấn để đổi chế độ"
        >
          <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider mb-0.5">Chế độ</span>
          <div className={`inline-flex items-center justify-center px-3 py-1 text-xs font-semibold rounded-lg transition-colors border ${controller.autoCapture ? 'bg-purple-50 text-purple-700 border-purple-200 group-hover:bg-purple-100' : 'bg-orange-50 text-orange-700 border-orange-200 group-hover:bg-orange-100'}`}>
            {controller.autoCapture ? 'Tự động' : 'Thủ công'}
          </div>
        </div>

      </div>

      {/* Captured Thumbnails */}
      <div className="bg-white rounded-2xl shadow-sm border border-purple-100 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-xs font-bold text-gray-800 uppercase tracking-wider">Ảnh vừa chụp</div>
          
          <button 
            onClick={() => controller.retakeLastPhoto()}
            disabled={completedCaptures === 0 || controller.status === 'processing' || controller.status === 'rendering'}
            className="text-xs font-semibold text-purple-600 hover:text-purple-700 bg-purple-50 hover:bg-purple-100 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>
            </svg>
            Chụp lại tấm cuối
          </button>
        </div>
        
        <div className="flex items-center gap-3 overflow-x-auto pb-2 w-full max-w-full">
          {Array.from({ length: totalCaptures }).map((_, i) => {
            const photoUrl = allCapturedPhotos[i];
            
            return (
              <div 
                key={i} 
                onContextMenu={(e) => handleContextMenu(e, i)}
                className={`rounded-xl flex items-center justify-center border-2 overflow-hidden relative shrink-0 transition-all ${
                  photoUrl ? 'cursor-context-menu hover:border-purple-400' : ''
                }`}
                style={{ 
                  width: '88px', 
                  height: '110px', 
                  minWidth: '88px',
                  minHeight: '110px',
                  flex: '0 0 88px',
                  borderColor: photoUrl ? '#d8b4fe' : '#f3f4f6', 
                  backgroundColor: photoUrl ? '#fff' : '#f9fafb' 
                }}
              >
                {photoUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photoUrl} alt={`Captured ${i}`} className="w-full h-full object-cover" />
                    {/* Tiny Check Badge */}
                    <div className="absolute top-1 right-1 w-5 h-5 bg-purple-600 rounded-full border border-white flex items-center justify-center shadow-sm">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    </div>
                  </>
                ) : (
                  <ImageIcon className="w-6 h-6 text-gray-300" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Context Menu */}
      {contextMenu && (
        <div 
          className="fixed z-50 bg-white rounded-xl shadow-xl border border-gray-200 py-1 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            onClick={handleDeleteAndRetake}
            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 font-medium transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Xóa và chụp lại
          </button>
        </div>
      )}
    </div>
  );
}
