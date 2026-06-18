import { db, GalleryAssetRecord } from '../../templates/infrastructure/database';


export interface SaveGalleryAssetInput {
  source: Blob | string; // Accept Blob or Data URL
  userId: string;
  type: 'SINGLE' | 'STRIP' | 'SEQUENCE';
  templateId?: string;
  sequenceId?: string;
}

export interface GalleryRepository {
  getAll(userId: string): Promise<GalleryAssetRecord[]>;
  save(input: SaveGalleryAssetInput): Promise<GalleryAssetRecord>;
  delete(id: string, userId: string): Promise<void>;
}

export const DexieGalleryRepository: GalleryRepository = {
  async getAll(userId: string): Promise<GalleryAssetRecord[]> {
    return db.galleryAssets
      .where('userId')
      .equals(userId)
      .reverse()
      .sortBy('createdAt');
  },

  async save(input: SaveGalleryAssetInput): Promise<GalleryAssetRecord> {
    let blob: Blob;

    if (typeof input.source === 'string') {
      // It's a Data URL, we need to convert it to Blob
      const response = await fetch(input.source);
      blob = await response.blob();
    } else {
      blob = input.source;
    }

    const newRecord: GalleryAssetRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      sessionId: `session-${Date.now()}`,
      sequenceId: input.sequenceId,
      templateId: input.templateId || 'unknown',
      type: input.type,
      blob: blob,
      filename: `photobooth-${Date.now()}.png`,
      mimeType: blob.type || 'image/png',
      width: 0, // In a real app we might want to get actual dimensions
      height: 0,
      sizeBytes: blob.size,
      capturedAt: Date.now(),
      createdAt: Date.now(),
      printCount: 0,
      emailSentCount: 0,
      uploadStatus: 'local',
    };

    await db.galleryAssets.add(newRecord);
    return newRecord;
  },

  async delete(id: string, userId: string): Promise<void> {
    const record = await db.galleryAssets.get(id);
    if (record && record.userId === userId) {
      await db.galleryAssets.delete(id);
    }
  }
};
