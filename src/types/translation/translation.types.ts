export interface TranslationRequest {
  sentence: string;
  sessionId: string;
  timestamp: number;
}

export interface TranslationResponse {
  original: string;
  translated: string;
  sessionId: string;
  timestamp: number;
}

