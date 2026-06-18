import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useCamera } from '@/hooks/use-camera';

const cameraUtilsMock = vi.hoisted(() => ({
  initializeCamera: vi.fn(),
  capturePhotoFromVideo: vi.fn(),
  createFlashEffect: vi.fn(),
  stopMediaStream: vi.fn(),
}));

vi.mock('@/lib/camera-utils', () => cameraUtilsMock);
vi.mock('@/hooks/use-toast', () => ({
  toast: vi.fn(),
}));

function CameraHarness() {
  const camera = useCamera();

  return (
    <div>
      <video ref={camera.videoRef} />
      <canvas ref={camera.canvasRef} />
      <button onClick={() => void camera.startCamera()} type='button'>
        Start camera
      </button>
      <span data-testid='camera-error'>{camera.error}</span>
      <span data-testid='camera-ready'>{String(camera.isCameraReady)}</span>
    </div>
  );
}

describe('useCamera', () => {
  it('surfaces a permission error when camera initialization fails', async () => {
    cameraUtilsMock.initializeCamera.mockRejectedValueOnce(new Error('Permission denied'));

    render(<CameraHarness />);

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Start camera' }));
    });

    await waitFor(() => {
      expect(screen.getByTestId('camera-error')).toHaveTextContent(
        'Failed to access camera. Please check permissions.',
      );
    });

    expect(screen.getByTestId('camera-ready')).toHaveTextContent('false');
  });
});
