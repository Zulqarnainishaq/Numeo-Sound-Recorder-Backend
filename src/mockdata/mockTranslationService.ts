import type { TranslationRequest, TranslationResponse } from '../types/translation/translation.types.js';
import translationsData from './translations.json';

const mockTranslations = translationsData.mockTranslations as Record<string, string>;

function generateMockTranslation(sentence: string): string {
  const lowerSentence = sentence.toLowerCase().trim();
  
  if (mockTranslations[lowerSentence]) {
    return mockTranslations[lowerSentence];
  }
  
  if (lowerSentence.length === 0) {
    return '';
  }
  
  const words = sentence.split(' ');
  if (words.length === 1) {
    return `[Translated] ${sentence}`;
  }
  
  return `[Translated] ${sentence}`;
}

export async function getMockTranslation(
  request: TranslationRequest
): Promise<TranslationResponse> {
  const delay = Math.random() * 300 + 200;
  await new Promise<void>(resolve => {
    setTimeout(() => resolve(), delay);
  });
  
  if (Math.random() < 0.05) {
    throw new Error('Translation service temporarily unavailable');
  }
  
  const translated = generateMockTranslation(request.sentence);
  
  return {
    original: request.sentence,
    translated: translated,
    sessionId: request.sessionId,
    timestamp: Date.now(),
  };
}

