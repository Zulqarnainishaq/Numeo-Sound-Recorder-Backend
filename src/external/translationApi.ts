import axios, { AxiosError } from 'axios';
import type { TranslationRequest, TranslationResponse } from '../types/translation/translation.types.js';

interface TranslationConfig {
  apiKey?: string;
  apiUrl?: string;
  model?: string;
}

export class TranslationAPI {
  private config: TranslationConfig;

  constructor(config: TranslationConfig = {}) {
    this.config = {
      apiKey: process.env.OPENAI_API_KEY,
      apiUrl: process.env.OPENAI_API_URL || 'https://api.openai.com/v1/chat/completions',
      model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
      ...config,
    };
  }

  async translateWithOpenAI(request: TranslationRequest): Promise<TranslationResponse> {
    if (!this.config.apiKey) {
      throw new Error('OpenAI API key not configured');
    }

    if (!this.config.apiUrl) {
      throw new Error('OpenAI API URL not configured');
    }

    try {
      const response = await axios.post(
        this.config.apiUrl,
        {
          model: this.config.model,
          messages: [
            {
              role: 'system',
              content: 'You are a translation assistant. Translate the given text to English. Only return the translated text, nothing else.',
            },
            {
              role: 'user',
              content: request.sentence,
            },
          ],
          temperature: 0.3,
          max_tokens: 500,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.config.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const translated = response.data.choices[0]?.message?.content?.trim() || request.sentence;

      return {
        original: request.sentence,
        translated: translated,
        sessionId: request.sessionId,
        timestamp: Date.now(),
      };
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const errorMessage = (axiosError.response?.data as any)?.error?.message || axiosError.message;
        console.error('OpenAI translation error:', errorMessage);
        throw new Error(`OpenAI API error: ${errorMessage}`);
      }
      console.error('OpenAI translation error:', error);
      throw error;
    }
  }

  isConfigured(): boolean {
    return !!this.config.apiKey;
  }
}

export const translationAPI = new TranslationAPI();

