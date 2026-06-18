import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePhotoGallery } from '@/hooks/use-photo-gallery';

vi.mock('@/hooks/use-toast', () => ({
  toast: vi.fn(),
}));

describe('usePhotoGallery', () => {
  it('saves photos, reports stats, and persists to localStorage', async () => {
    const { result } = renderHook(() => usePhotoGallery());

    await act(async () => {
      await result.current.saveToGallery('data:image/png;base64,photo-a', {
        hasStickers: true,
        stickerCount: 2,
      });
    });

    await act(async () => {
      await result.current.saveToGallery('data:image/png;base64,photo-b', {
        hasStickers: false,
        stickerCount: 0,
      });
    });

    await waitFor(() => {
      expect(result.current.galleryPhotos).toHaveLength(2);
    });

    expect(result.current.getGalleryStats()).toEqual({
      totalPhotos: 2,
      photosWithStickers: 1,
      totalStickers: 2,
    });

    const stored = localStorage.getItem('galleryPhotos');
    expect(stored).not.toBeNull();
    expect(JSON.parse(stored!)).toHaveLength(2);
  });

  it('deletes and clears photos from storage', async () => {
    const { result } = renderHook(() => usePhotoGallery());

    await act(async () => {
      await result.current.saveToGallery('data:image/png;base64,photo-a');
    });

    const [savedPhoto] = result.current.galleryPhotos;
    expect(savedPhoto).toBeDefined();

    act(() => {
      result.current.deleteFromGallery(savedPhoto.id);
    });

    expect(result.current.galleryPhotos).toHaveLength(0);

    await act(async () => {
      await result.current.saveToGallery('data:image/png;base64,photo-b');
    });

    act(() => {
      result.current.clearGallery();
    });

    expect(result.current.galleryPhotos).toEqual([]);
    expect(localStorage.getItem('galleryPhotos')).toBeNull();
  });
});
