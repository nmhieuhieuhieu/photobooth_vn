import Dexie, { Table } from 'dexie';
import { Template } from '../domain/template.types';

export interface TemplateAssetRecord {
  id: string; // uuid
  templateId: string;
  type: 'background' | 'foreground' | 'overlay' | 'thumbnail' | 'image';
  blob: Blob;
  mimeType: string;
  createdAt: number;
}

export interface CaptureSessionRecord {
  id: string;
  templateId: string;
  startedAt: number;
  completedAt?: number;
}

export interface CapturedAssetRecord {
  id: string;
  sessionId: string;
  captureIndex: number;
  blob: Blob;
  createdAt: number;
}

export interface RenderedOutputRecord {
  id: string;
  sessionId: string;
  templateId: string;
  blob: Blob;
  createdAt: number;
}

export interface SequenceCapturedPhotoRecord {
  id?: number;
  sequenceId: string;
  captureIndex: number;
  blob: Blob;
  createdAt: number;
}

export interface SequenceRenderedResultRecord {
  id?: number;
  sequenceId: string;
  blob: Blob;
  createdAt: number;
}

export interface SequenceDraftAssetRecord {
  id: string;
  userId: string;
  sequenceId: string;
  templateId: string;
  blob: Blob;
  createdAt: number;
}

export interface GalleryAssetRecord {
  id: string; // uuid
  userId: string;
  sessionId: string;
  sequenceId?: string;
  templateId: string;
  type: 'SINGLE' | 'STRIP' | 'SEQUENCE';
  blob: Blob;
  thumbnailBlob?: Blob;
  filename: string;
  mimeType: string;
  width: number;
  height: number;
  sizeBytes: number;
  capturedAt: number;
  createdAt: number;
  printCount: number;
  emailSentCount: number;
  uploadStatus: 'local' | 'uploading' | 'uploaded' | 'failed';
  remoteAssetId?: string;
  remoteUrl?: string;
}

export interface PrintJobRecord {
  id: string;
  assetIds: string[];
  printerId: string;
  paperSize: string;
  copies: number;
  status: 'pending' | 'sending' | 'printing' | 'completed' | 'failed';
  error?: string;
  retryCount: number;
  lastError?: string;
  idempotencyKey?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface EmailShareJobRecord {
  id: string;
  assetIds: string[];
  recipients: string[];
  status: 'pending' | 'sending' | 'sent' | 'failed';
  error?: string;
  retryCount: number;
  lastError?: string;
  idempotencyKey?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface ShareLinkRecord {
  id: string;
  assetIds: string[];
  token: string;
  publicUrl: string;
  expiresAt: number;
  revokedAt?: number;
  retryCount: number;
  lastError?: string;
  idempotencyKey?: string;
  createdAt: number;
  updatedAt: number;
  completedAt?: number;
}

export interface AppSettingsRecord {
  key: string;
  value: any;
}

export class PhotoboothDatabase extends Dexie {
  templates!: Table<Template, string>; // string is the primary key type (id)
  templateAssets!: Table<TemplateAssetRecord, string>;
  captureSessions!: Table<CaptureSessionRecord, string>;
  capturedAssets!: Table<CapturedAssetRecord, string>;
  renderedOutputs!: Table<RenderedOutputRecord, string>;
  
  // Phase 3 sequence tables
  sequenceCapturedPhotos!: Table<SequenceCapturedPhotoRecord, number>;
  sequenceRenderedResults!: Table<SequenceRenderedResultRecord, number>;
  sequenceDraftAssets!: Table<SequenceDraftAssetRecord, string>;
  
  // Gallery tables
  galleryAssets!: Table<GalleryAssetRecord, string>;
  printJobs!: Table<PrintJobRecord, string>;
  emailShareJobs!: Table<EmailShareJobRecord, string>;
  shareLinks!: Table<ShareLinkRecord, string>;
  
  settings!: Table<AppSettingsRecord, string>;

  constructor() {
    super('PhotoboothDatabase');
    
    // Define tables and indexes
    this.version(5).stores({
      templates: 'id, name, source, userId, createdAt, updatedAt', // Primary key and indexed props
      templateAssets: 'id, templateId, type',
      captureSessions: 'id, templateId, startedAt',
      capturedAssets: 'id, sessionId, captureIndex',
      renderedOutputs: 'id, sessionId, templateId',
      sequenceCapturedPhotos: '++id, sequenceId, [sequenceId+captureIndex]',
      sequenceRenderedResults: '++id, sequenceId',
      galleryAssets: 'id, userId, type, templateId, sequenceId, createdAt, [userId+createdAt]',
      printJobs: 'id, status, createdAt',
      emailShareJobs: 'id, status, createdAt',
      shareLinks: 'id, token, createdAt',
      settings: 'key',
    });

    this.version(6).stores({
      sequenceDraftAssets: 'id, sequenceId, templateId, createdAt'
    });

    this.version(7).stores({
      sequenceDraftAssets: 'id, userId, sequenceId, templateId, createdAt, [userId+sequenceId]'
    }).upgrade(async (tx) => {
       // Xử lý các record cũ chưa có userId hoặc đánh dấu legacy
       return tx.table('sequenceDraftAssets').toCollection().modify(draft => {
         if (!draft.userId) {
           draft.userId = 'legacy';
         }
       });
    });
  }
}

export const db = new PhotoboothDatabase();
