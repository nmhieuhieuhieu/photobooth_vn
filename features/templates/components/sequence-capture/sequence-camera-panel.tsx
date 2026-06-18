import React, { useEffect, useState, useRef } from 'react';
import { useSequenceCamera } from '../../hooks/use-sequence-camera';
import { Button } from '@/components/ui/button';
import { Template } from '../../domain/template.types';
import { SelectedLayoutSequenceItem } from '../../domain/sequence.types';
import { AlertCircle, Pause, Loader2, Check } from 'lucide-react';

interface SequenceCameraPanelProps {
  controller: any; // Type from useCaptureSequenceController
  activeItem: SelectedLayoutSequenceItem | undefined;
  activeTemplate: Template | null | undefined;
}

export function SequenceCameraPanel({ controller, activeItem, activeTemplate }: SequenceCameraPanelProps) {
  const { videoRef, isCameraReady, error, startCamera, stopCamera, capturePhoto } = useSequenceCamera();
  const [countdown, setCountdown] = useState<number | null>(null);
  const [initialCountdown, setInitialCountdown] = useState<number>(5);
  
  // Start camera when preparing
  useEffect(() => {
    if (controller.status === 'preparing') {
      startCamera().then(() => {});
    }
  }, [controller.status, startCamera]);

  useEffect(() => {
    if (controller.status === 'preparing' && isCameraReady) {
      controller.setStatus('countdown');
    }
  }, [controller.status, isCameraReady, controller]);

  // Handle Countdown Logic
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const clearTimer = () => {
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (controller.status !== 'countdown') {
      clearTimer();
      setCountdown(null);
      return;
    }

    if (!activeItem || controller.activeCapturePosition >= controller.captureIndexes.length) {
      return;
    }

    const currentCaptureIndex = controller.captureIndexes[controller.activeCapturePosition];
    const countdownConfig = activeItem.countdowns.find(c => c.captureIndex === currentCaptureIndex);
    const startSeconds = countdownConfig ? countdownConfig.seconds : 5;

    setInitialCountdown(startSeconds);
    setCountdown(startSeconds);

    countdownIntervalRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev === null) return null;
        if (prev <= 1) {
          clearTimer();
          handleCapture(currentCaptureIndex);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearTimer();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controller.status, activeItem, controller.activeCapturePosition, controller.captureIndexes]);

  const handleCapture = async (captureIndex: number) => {
    if (!activeItem) return;
    controller.setStatus('capturing');
    
    try {
      const blob = await capturePhoto();
      if (!blob) throw new Error("Failed to capture blob");

      await controller.saveCapturedPhoto(activeItem.sequenceId, captureIndex, blob);
      
      if (controller.autoCapture) {
        advance();
      } else {
        controller.setStatus('reviewing');
      }
    } catch (err) {
      console.error(err);
      controller.setStatus('error', "Không thể chụp hoặc lưu ảnh.");
    }
  };

  const isAdvancingRef = useRef(false);

  useEffect(() => {
    if (controller.status === 'reviewing' || controller.status === 'countdown') {
      isAdvancingRef.current = false;
    }
  }, [controller.status]);

  const advance = () => {
    if (isAdvancingRef.current) return;
    isAdvancingRef.current = true;

    if (!activeItem || !activeTemplate) return;
    const isLastCapture = controller.activeCapturePosition === controller.captureIndexes.length - 1;
    
    if (isLastCapture) {
      controller.setStatus('rendering');
    } else {
      controller.advanceToNextCapture();
    }
  };

  if (error) {
    return (
      <div className="w-full h-full rounded-[24px] bg-slate-900 border border-slate-800 flex items-center justify-center">
        <div className="text-center max-w-md">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h3 className="text-white font-bold text-lg mb-2">Lỗi Camera</h3>
          <p className="text-gray-400 text-sm mb-6">{error}</p>
          <Button onClick={startCamera} variant="outline" className="border-gray-700 text-white hover:bg-gray-800 rounded-xl">
            Thử lại
          </Button>
        </div>
      </div>
    );
  }

  // Calculate SVG circular progress dash offset
  const radius = 90;
  const circumference = 2 * Math.PI * radius;
  const progressPercent = countdown !== null && initialCountdown > 0 
    ? (countdown / initialCountdown) 
    : 0;
  const strokeDashoffset = circumference - progressPercent * circumference;

  return (
    <div className="w-full aspect-video rounded-[24px] bg-black border border-gray-100 overflow-hidden relative shadow-lg">
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        className="w-full h-full object-cover scale-x-[-1]"
      />

      {/* Countdown Overlay with Circular Ring */}
      {controller.status === 'countdown' && countdown !== null && countdown > 0 && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/20 backdrop-blur-[2px]">
          <div className="relative w-64 h-64 flex items-center justify-center">
             {/* Background Track */}
             <svg className="absolute inset-0 w-full h-full -rotate-90 transform" viewBox="0 0 200 200">
                <circle 
                  cx="100" cy="100" r={radius}
                  fill="rgba(0,0,0,0.4)"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="8"
                />
                {/* Progress Ring */}
                <circle 
                  cx="100" cy="100" r={radius}
                  fill="transparent"
                  stroke="#a855f7" // purple-500
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-1000 ease-linear"
                />
             </svg>
             <span className="text-8xl font-bold text-white drop-shadow-2xl z-10">{countdown}</span>
          </div>
          <div className="mt-6 text-center">
            <h3 className="text-2xl font-bold text-white shadow-black drop-shadow-lg">
              Chuẩn bị chụp ảnh {Math.min(controller.activeCapturePosition + 1, controller.captureIndexes.length)} / {controller.captureIndexes.length}
            </h3>
          </div>
        </div>
      )}

      {/* Manual Review Overlay */}
      {controller.status === 'reviewing' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
           <div className="text-center text-white mb-6">
             <h3 className="text-2xl font-bold">Ảnh đã chụp</h3>
             <p className="text-gray-300">Bạn có muốn tiếp tục không?</p>
           </div>
           <div className="flex gap-4">
             <Button variant="outline" className="border-gray-600 rounded-xl text-white hover:bg-gray-800" onClick={controller.retakeCurrent}>
               Chụp lại
             </Button>
             <Button className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl" onClick={advance}>
               Tiếp tục
             </Button>
           </div>
        </div>
      )}

      {/* Paused Overlay */}
      {controller.status === 'paused' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-md">
           <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mb-6">
             <Pause className="w-10 h-10 text-white" />
           </div>
           <h3 className="text-3xl font-bold text-white mb-2">Đã tạm dừng</h3>
           <p className="text-gray-300">Nhấn Tiếp tục để tiếp tục chuỗi chụp</p>
        </div>
      )}

      {/* Switching Layout Overlay */}
      {controller.status === 'switching-layout' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50 backdrop-blur-md">
           <Loader2 className="w-12 h-12 text-purple-500 animate-spin mb-4" />
           <h3 className="text-xl font-bold text-white">Đang chuyển sang bố cục tiếp theo...</h3>
        </div>
      )}

      {/* Completed Overlay */}
      {controller.status === 'completed' && controller.isSequenceComplete && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 backdrop-blur-md z-50">
           <div className="text-center text-white mb-8">
             <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-green-500/30">
               <Check className="w-12 h-12 text-white" />
             </div>
             <h3 className="text-4xl font-bold mb-3 drop-shadow-md">Hoàn tất chuỗi chụp!</h3>
             <p className="text-gray-300 text-lg">Tất cả ảnh của bạn đã được xử lý xong.</p>
           </div>
           <Button className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl px-12 h-14 text-xl font-bold shadow-lg shadow-purple-600/30 transition-transform hover:scale-105" onClick={() => controller.finishSequence()}>
             Kế tiếp
           </Button>
        </div>
      )}

    </div>
  );
}
