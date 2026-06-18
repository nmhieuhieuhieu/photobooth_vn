import { PhotoboothDatabase } from './database';

const db = new PhotoboothDatabase();

export const sequenceStorage = {
  db,
  
  async saveCapturedPhoto(sequenceId: string, captureIndex: number, blob: Blob): Promise<number> {
    return await db.sequenceCapturedPhotos.add({
      sequenceId,
      captureIndex,
      blob,
      createdAt: Date.now(),
    });
  },

  async getCapturedPhoto(id: number): Promise<Blob | undefined> {
    const record = await db.sequenceCapturedPhotos.get(id);
    return record?.blob;
  },

  async getPhotosForSequence(sequenceId: string) {
    return await db.sequenceCapturedPhotos.where('sequenceId').equals(sequenceId).toArray();
  },

  async clearSequencePhotos(sequenceId: string) {
    const records = await db.sequenceCapturedPhotos.where('sequenceId').equals(sequenceId).toArray();
    const ids = records.map(r => r.id).filter((id): id is number => id !== undefined);
    await db.sequenceCapturedPhotos.bulkDelete(ids);
  },

  async saveRenderedResult(sequenceId: string, blob: Blob): Promise<number> {
    return await db.sequenceRenderedResults.add({
      sequenceId,
      blob,
      createdAt: Date.now(),
    });
  },

  async getRenderedResult(id: number): Promise<Blob | undefined> {
    const record = await db.sequenceRenderedResults.get(id);
    return record?.blob;
  },

  async saveFinalSequenceLayoutToGallery(
    sessionId: string,
    sequenceId: string,
    templateId: string,
    blob: Blob,
    thumbnailBlob: Blob,
    dimensions: { width: number; height: number },
    sizeBytes: number
  ) {
    return await db.transaction('rw', [db.sequenceRenderedResults, db.galleryAssets], async () => {
      // 1. Save to sequence rendered results (legacy/internal)
      const renderId = await db.sequenceRenderedResults.add({
        sequenceId,
        blob,
        createdAt: Date.now(),
      });

      // 2. Save to Gallery Asset
      const galleryAssetId = crypto.randomUUID();
      await db.galleryAssets.add({
        id: galleryAssetId,
        sessionId,
        sequenceId,
        templateId,
        type: 'sequence-result',
        blob,
        thumbnailBlob,
        filename: `PB_${formatDateForFilename(new Date())}.jpg`,
        mimeType: 'image/jpeg',
        width: dimensions.width,
        height: dimensions.height,
        sizeBytes,
        capturedAt: Date.now(),
        createdAt: Date.now(),
        printCount: 0,
        emailSentCount: 0,
        uploadStatus: 'local',
      });

      return { renderId, galleryAssetId };
    });
  }
};

function formatDateForFilename(date: Date): string {
  const yyyy = date.getFullYear();
  const MM = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const HH = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${yyyy}${MM}${dd}_${HH}${mm}${ss}`;
}
