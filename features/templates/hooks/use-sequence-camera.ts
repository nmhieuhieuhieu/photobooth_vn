'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { initializeCamera, stopMediaStream, captureBlobFromVideo, createFlashEffect } from '@/lib/camera-utils';

export function useSequenceCamera() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;

    try {
      if (cameraStreamRef.current) {
        stopMediaStream(cameraStreamRef.current);
      }

      const mediaStream = await initializeCamera({
        facingMode: 'user',
      });

      if (mediaStream && videoRef.current) {
        videoRef.current.srcObject = mediaStream;
        cameraStreamRef.current = mediaStream;
        setIsCameraReady(true);
        setError(null);
      }
    } catch {
      setError('Failed to access camera. Please check permissions.');
      setIsCameraReady(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (cameraStreamRef.current) {
      stopMediaStream(cameraStreamRef.current);
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraReady(false);
  }, []);

  const capturePhoto = useCallback(async (): Promise<Blob | null> => {
    if (!videoRef.current || isCapturing) return null;

    setIsCapturing(true);
    try {
      // Create flash effect
      createFlashEffect(document.body);
      
      // Small delay for flash effect
      await new Promise((resolve) => setTimeout(resolve, 100));

      const blob = await captureBlobFromVideo(videoRef.current, {
        format: 'image/jpeg',
        quality: 0.9,
      });

      return blob;
    } finally {
      setIsCapturing(false);
    }
  }, [isCapturing]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    isCameraReady,
    isCapturing,
    error,
    startCamera,
    stopCamera,
    capturePhoto,
  };
}
