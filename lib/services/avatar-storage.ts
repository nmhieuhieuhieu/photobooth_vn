import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';

export interface AvatarStorageConfig {
  maxSizeMB: number;
  allowedMimeTypes: string[];
}

export const AVATAR_CONFIG: AvatarStorageConfig = {
  maxSizeMB: 5,
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
};

export class AvatarStorageService {
  private static UPLOAD_DIR = path.join(process.cwd(), 'public', 'uploads', 'avatars');

  static async init() {
    try {
      await fs.access(this.UPLOAD_DIR);
    } catch {
      await fs.mkdir(this.UPLOAD_DIR, { recursive: true });
    }
  }

  static async saveAvatar(buffer: Buffer): Promise<string> {
    await this.init();

    // Process image: resize, convert to WebP, and strip EXIF (sharp removes metadata by default)
    const processedBuffer = await sharp(buffer)
      .resize(400, 400, { fit: 'cover', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();

    const fileName = `${uuidv4()}.webp`;
    const filePath = path.join(this.UPLOAD_DIR, fileName);

    await fs.writeFile(filePath, processedBuffer);

    return `/uploads/avatars/${fileName}`;
  }

  static async deleteAvatar(url: string): Promise<boolean> {
    try {
      if (!url.startsWith('/uploads/avatars/')) return false;
      const fileName = path.basename(url);
      
      // Prevent path traversal
      if (fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
        return false;
      }
      
      const filePath = path.join(this.UPLOAD_DIR, fileName);
      await fs.unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }
}
