import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { TranslationService } from '../src/services/translationService.js';
import { translationAPI } from '../src/external/translationApi.js';
import { getMockTranslation } from '../src/mockdata/mockTranslationService.js';
import type { TranslationRequest, TranslationResponse } from '../src/types/index.js';

// Mock the external dependencies
jest.mock('../src/external/translationApi.js');
jest.mock('../src/mockdata/mockTranslationService.js');

describe('TranslationService', () => {
  let translationService: TranslationService;
  let mockRequest: TranslationRequest;

  beforeEach(() => {
    translationService = new TranslationService();
    mockRequest = {
      sentence: 'Hello world',
      sessionId: 'test-session-123',
      timestamp: Date.now(),
    };
    jest.clearAllMocks();
    // Reset environment variables
    delete process.env.USE_REAL_TRANSLATION;
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('translateSentence', () => {
    it('should use mock translation when OpenAI is not configured', async () => {
      // Arrange
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(false);
      const mockResponse: TranslationResponse = {
        original: 'Hello world',
        translated: '[Translated] Hello world',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (getMockTranslation as jest.MockedFunction<typeof getMockTranslation>).mockResolvedValue(mockResponse);

      // Act
      const result = await translationService.translateSentence(mockRequest);

      // Assert
      expect(getMockTranslation).toHaveBeenCalledWith(mockRequest);
      expect(translationAPI.translateWithOpenAI).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });

    it('should use mock translation when USE_REAL_TRANSLATION is not set to true', async () => {
      // Arrange
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(true);
      process.env.USE_REAL_TRANSLATION = 'false';
      const mockResponse: TranslationResponse = {
        original: 'Hello world',
        translated: '[Translated] Hello world',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (getMockTranslation as jest.MockedFunction<typeof getMockTranslation>).mockResolvedValue(mockResponse);

      // Act
      const result = await translationService.translateSentence(mockRequest);

      // Assert
      expect(getMockTranslation).toHaveBeenCalledWith(mockRequest);
      expect(translationAPI.translateWithOpenAI).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });

    it('should use OpenAI API when configured and USE_REAL_TRANSLATION is true', async () => {
      // Arrange
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(true);
      process.env.USE_REAL_TRANSLATION = 'true';
      const mockResponse: TranslationResponse = {
        original: 'Hello world',
        translated: 'Hola mundo',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (translationAPI.translateWithOpenAI as jest.MockedFunction<typeof translationAPI.translateWithOpenAI>).mockResolvedValue(mockResponse);

      // Act
      const result = await translationService.translateSentence(mockRequest);

      // Assert
      expect(translationAPI.translateWithOpenAI).toHaveBeenCalledWith(mockRequest);
      expect(getMockTranslation).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });

    it('should fallback to mock translation when OpenAI API fails', async () => {
      // Arrange
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(true);
      process.env.USE_REAL_TRANSLATION = 'true';
      const apiError = new Error('API Error');
      (translationAPI.translateWithOpenAI as jest.MockedFunction<typeof translationAPI.translateWithOpenAI>).mockRejectedValue(apiError);
      const mockResponse: TranslationResponse = {
        original: 'Hello world',
        translated: '[Translated] Hello world',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (getMockTranslation as jest.MockedFunction<typeof getMockTranslation>).mockResolvedValue(mockResponse);

      // Act
      const result = await translationService.translateSentence(mockRequest);

      // Assert
      expect(translationAPI.translateWithOpenAI).toHaveBeenCalled();
      expect(getMockTranslation).toHaveBeenCalledWith(mockRequest);
      expect(result).toEqual(mockResponse);
    });

    it('should throw error when OpenAI fails and not configured', async () => {
      // Arrange
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(false);
      const apiError = new Error('API Error');
      (getMockTranslation as any).mockRejectedValue(apiError);

      // Act & Assert
      await expect(translationService.translateSentence(mockRequest)).rejects.toThrow('API Error');
    });

    it('should handle empty sentence', async () => {
      // Arrange
      const emptyRequest: TranslationRequest = {
        sentence: '',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (translationAPI.isConfigured as jest.MockedFunction<typeof translationAPI.isConfigured>).mockReturnValue(false);
      const mockResponse: TranslationResponse = {
        original: '',
        translated: '',
        sessionId: 'test-session-123',
        timestamp: Date.now(),
      };
      (getMockTranslation as jest.MockedFunction<typeof getMockTranslation>).mockResolvedValue(mockResponse);

      // Act
      const result = await translationService.translateSentence(emptyRequest);

      // Assert
      expect(result.translated).toBe('');
    });
  });
});

