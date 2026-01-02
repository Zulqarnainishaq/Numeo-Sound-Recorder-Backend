import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { TranslationAPI } from '../src/external/translationApi.js';
import type { TranslationRequest } from '../src/types/index.js';

// Mock fetch globally
global.fetch = jest.fn() as unknown as typeof fetch;

describe('TranslationAPI', () => {
  let translationAPI: TranslationAPI;
  let mockRequest: TranslationRequest;

  beforeEach(() => {
    translationAPI = new TranslationAPI();
    mockRequest = {
      sentence: 'Hello world',
      sessionId: 'test-session-123',
      timestamp: Date.now(),
    };
    jest.clearAllMocks();
    delete process.env.OPENAI_API_KEY;
  });

  describe('isConfigured', () => {
    it('should return false when API key is not set', () => {
      const api = new TranslationAPI();
      expect(api.isConfigured()).toBe(false);
    });

    it('should return true when API key is set', () => {
      const api = new TranslationAPI({ apiKey: 'test-key' });
      expect(api.isConfigured()).toBe(true);
    });
  });

  describe('translateWithOpenAI', () => {
    it('should throw error when API key is not configured', async () => {
      const api = new TranslationAPI();
      await expect(api.translateWithOpenAI(mockRequest)).rejects.toThrow(
        'OpenAI API key not configured'
      );
    });

    it('should translate text successfully', async () => {
      // Arrange
      const api = new TranslationAPI({ apiKey: 'test-api-key' });
      const mockResponse = {
        choices: [
          {
            message: {
              content: 'Hola mundo',
            },
          },
        ],
      };

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      // Act
      const result = await api.translateWithOpenAI(mockRequest);

      // Assert
      expect(result.original).toBe('Hello world');
      expect(result.translated).toBe('Hola mundo');
      expect(result.sessionId).toBe('test-session-123');
      expect(global.fetch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({
            'Authorization': 'Bearer test-api-key',
          }),
        })
      );
    });

    it('should handle API errors', async () => {
      // Arrange
      const api = new TranslationAPI({ apiKey: 'test-api-key' });

      (global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: {
            message: 'Invalid API key',
          },
        }),
      });

      // Act & Assert
      await expect(api.translateWithOpenAI(mockRequest)).rejects.toThrow(
        'OpenAI API error: Invalid API key'
      );
    });

    it('should return original text when translation is empty', async () => {
      // Arrange
      const api = new TranslationAPI({ apiKey: 'test-api-key' });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: '',
              },
            },
          ],
        }),
      });

      // Act
      const result = await api.translateWithOpenAI(mockRequest);

      // Assert
      expect(result.translated).toBe('Hello world'); // Falls back to original
    });
  });
});

