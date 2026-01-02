import type { TranslationRequest, TranslationResponse } from '../types/index.js';
import { translationAPI } from '../external/translationApi.js';
import { getMockTranslation } from '../mockdata/mockTranslationService.js';

export class TranslationService {
  async translateSentence(request: TranslationRequest): Promise<TranslationResponse> {
    try {
      if (translationAPI.isConfigured() && process.env.USE_REAL_TRANSLATION === 'true') {
        console.log('Using OpenAI API for translation');
        return await translationAPI.translateWithOpenAI(request);
      }

      console.log('Using mock translation service');
      return await getMockTranslation(request);
    } catch (error) {
      console.error('Translation service error:', error);
      if (translationAPI.isConfigured()) {
        console.log('Falling back to mock translation due to error');
        return await getMockTranslation(request);
      }
      throw error;
    }
  }
}

export const translationService = new TranslationService();
