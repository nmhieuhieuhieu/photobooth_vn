import React from 'react';
import { Clock3, LayoutTemplate, Check } from 'lucide-react';
import { Template } from '../../domain/template.types';
import { SelectedLayoutSequenceItem } from '../../domain/sequence.types';

interface SequenceProgressSidebarProps {
  sequenceItems: SelectedLayoutSequenceItem[];
  templates: Template[];
  controller: any;
}

export function SequenceProgressSidebar({
  sequenceItems,
  templates,
  controller,
}: SequenceProgressSidebarProps) {
  const activeItemIndex = sequenceItems.findIndex((item) => item.sequenceId === controller.activeSequenceId);

  return (
    <aside className="w-[380px] bg-white rounded-2xl shadow-sm border border-purple-100 flex flex-col h-full overflow-hidden">
      <div className="p-6 border-b border-purple-50 shrink-0">
        <h3 className="text-sm font-bold uppercase tracking-[0.15em] text-gray-800">Tiến trình</h3>
        <p className="mt-1 text-xs text-gray-500">Theo dõi trạng thái từng bố cục trong chuỗi chụp.</p>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {sequenceItems.map((item, index) => {
          const template = templates.find((entry) => entry.id === item.templateId);
          const isActive = controller.activeSequenceId === item.sequenceId;

          const uniqueIndexes = Array.from(new Set(item.countdowns.map(c => c.captureIndex))).sort((a, b) => a - b);
          const totalCaptures = uniqueIndexes.length;
          const maxCountdownSeconds = item.countdowns.length > 0
            ? Math.max(...item.countdowns.map(c => c.seconds))
            : 0;
          const layoutPhotos = controller.capturedPhotos[item.sequenceId] || {};
          const capturedCount = uniqueIndexes.filter((captureIndex) => Boolean(layoutPhotos[captureIndex])).length;
          const isFullyCaptured = totalCaptures > 0 && capturedCount >= totalCaptures;
          const isCompleted = isFullyCaptured;
          const isPending = !isActive && (activeItemIndex === -1 || index > activeItemIndex);
          const layoutStatus = isCompleted
            ? 'completed'
            : isActive
              ? controller.status === 'paused' ? 'paused' : 'active'
              : isPending
                ? 'pending'
                : 'completed';

          // Determine card classes based on status
          let cardClasses = 'rounded-2xl border p-4 transition-all ';
          if (layoutStatus === 'active' || layoutStatus === 'paused') {
            cardClasses += 'border-purple-400 bg-purple-50/50 shadow-sm';
          } else if (layoutStatus === 'completed') {
            cardClasses += 'border-green-100 bg-white opacity-80';
          } else {
            cardClasses += 'border-gray-100 bg-white opacity-60';
          }

          return (
            <div key={item.sequenceId} className={cardClasses}>
              <div className="flex items-start gap-4">
                {/* Number or Check */}
                <div className="shrink-0 mt-1">
                  {layoutStatus === 'completed' ? (
                    <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white">
                      <Check className="w-5 h-5" />
                    </div>
                  ) : (
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${layoutStatus === 'active' || layoutStatus === 'paused' ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
                      {index + 1}
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-gray-900 text-lg mb-0.5">{template?.name || '---'}</h4>
                      <div className="text-[13px] text-gray-500 font-medium">
                        {totalCaptures} lần chụp
                      </div>
                    </div>
                    {/* Status Badge */}
                    {layoutStatus === 'completed' && (
                      <div className="text-[10px] font-bold text-green-700 bg-green-50 px-2 py-1 rounded-md uppercase tracking-wider">
                        Hoàn tất
                      </div>
                    )}
                    {layoutStatus === 'paused' && (
                      <div className="text-[10px] font-bold text-gray-700 bg-gray-100 px-2 py-1 rounded-md uppercase tracking-wider">
                        Đã tạm dừng
                      </div>
                    )}
                    {layoutStatus === 'active' && (
                      <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-[10px] font-bold uppercase tracking-wider">
                        <div className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse"></div>
                        Đang chụp
                      </span>
                    )}
                    {layoutStatus === 'pending' && (
                      <span className="px-3 py-1 rounded-full bg-gray-100 text-gray-500 text-[10px] font-bold uppercase tracking-wider">
                        Chờ tới lượt
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-4 text-[13px] text-gray-500 font-medium mt-3">
                    <div className="flex items-center gap-1.5">
                      <LayoutTemplate className="w-4 h-4 text-gray-400" />
                      <span>4" x {template?.name === 'Ảnh đơn' ? '6"' : '4"'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Clock3 className="w-4 h-4 text-gray-400" />
                      <span>{maxCountdownSeconds}s</span>
                    </div>
                  </div>

                  {/* Active Capture Steps Indicator */}
                  {isActive && (
                    <div className="mt-4 pt-4 border-t border-purple-100 flex items-center gap-2">
                      {uniqueIndexes.map((cIdx, i) => {
                        const isCaptured = Boolean(layoutPhotos[cIdx]);
                        const currentCaptureIndex = controller.captureIndexes[controller.activeCapturePosition];
                        const isCurrent = cIdx === currentCaptureIndex && !isCaptured;
                        
                        return (
                          <div 
                            key={cIdx} 
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold
                              ${isCaptured ? 'bg-green-100 text-green-600' : isCurrent ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-400'}
                            `}
                          >
                            {isCaptured ? <Check className="w-4 h-4" /> : i + 1}
                          </div>
                        );
                      })}
                    </div>
                  )}

                </div>
              </div>
            </div>
          );
        })}

        {/* Info Tip Card */}
        <div className="mt-8 p-4 bg-purple-50 rounded-2xl flex items-start gap-3">
           <div className="p-2 bg-white rounded-full shrink-0 shadow-sm">
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#9333ea" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
               <path d="M9 18h6"></path><path d="M10 22h4"></path><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1.45.62 2.84 1.5 3.5.76.76 1.23 1.52 1.41 2.5"></path>
             </svg>
           </div>
           <div>
             <div className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-1">Lưu ý</div>
             <div className="text-xs text-gray-600 leading-relaxed">Giữ nguyên vị trí và biểu cảm để có những tấm ảnh đẹp nhất nhé!</div>
           </div>
        </div>

      </div>
    </aside>
  );
}
