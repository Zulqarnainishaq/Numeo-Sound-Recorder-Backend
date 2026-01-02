import type { TranslationRequest, TranslationResponse } from '../translation/translation.types.js';

export interface SocketError {
  message: string;
  code?: string;
}

export interface StartRecordingEvent {
  sessionId: string;
}

export interface StopRecordingEvent {
  sessionId: string;
}

export interface SocketEvents {
  'start-recording': StartRecordingEvent;
  'sentence': TranslationRequest;
  'translation-result': TranslationResponse;
  'error': SocketError;
  'stop-recording': StopRecordingEvent;
  'recording-started': StartRecordingEvent;
  'recording-stopped': StopRecordingEvent;
}

