import { Template } from './template.types';

export type CaptureCountdown = {
  captureIndex: number;
  seconds: number;
};

export type SelectedLayoutSequenceItem = {
  sequenceId: string;
  templateId: string;
  order: number;
  countdowns: CaptureCountdown[];
};

export type CaptureSequenceConfig = {
  defaultCountdownSeconds: number;
  processingSeconds: number;
  betweenCapturesSeconds: number;
  betweenLayoutsSeconds: number;
};
