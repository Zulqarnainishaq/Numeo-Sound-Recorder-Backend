import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import { getMockTranslation } from '../src/mockdata/mockTranslationService.js';
import type { TranslationRequest, TranslationResponse } from '../src/types/index.js';

// Mock setTimeout to control delays in tests
jest.useFakeTimers();

describe('MockTranslationService', () => {
  let mockRequest: TranslationRequest;

  beforeEach(() => {
    mockRequest = {
      sentence: 'hello',
      sessionId: 'test-session-123',
      timestamp: Date.now(),
    };
    jest.clearAllTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.useFakeTimers();
  });

  describe('getMockTranslation', () => {
    it('should return translation for known phrases', async () => {
      // Arrange
      const request: TranslationRequest = {
        sentence: 'hello',
        sessionId: 'test-session',
        timestamp: Date.now(),
      };

      // Act
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500); // Advance past delay
      const result = await promise;

      // Assert
      expect(result.original).toBe('hello');
      expect(result.translated).toBe('Hello');
      expect(result.sessionId).toBe('test-session');
      expect(result.timestamp).toBeGreaterThan(0);
    });

    it('should return prefixed translation for unknown phrases', async () => {
      // Arrange
      const request: TranslationRequest = {
        sentence: 'unknown phrase',
        sessionId: 'test-session',
        timestamp: Date.now(),
      };
      
      // Mock Math.random to avoid the 5% error chance
      const originalRandom = Math.random;
      Math.random = jest.fn(() => 0.5); // 50% - should not trigger error

      // Act
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500);
      const result = await promise;

      // Restore
      Math.random = originalRandom;

      // Assert
      expect(result.original).toBe('unknown phrase');
      expect(result.translated).toContain('[Translated]');
      expect(result.translated).toContain('unknown phrase');
    });

    it('should handle empty sentence', async () => {
      // Arrange
      const request: TranslationRequest = {
        sentence: '',
        sessionId: 'test-session',
        timestamp: Date.now(),
      };

      // Act
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500);
      const result = await promise;

      // Assert
      expect(result.original).toBe('');
      expect(result.translated).toBe('');
    });

    it('should simulate API delay', async () => {
      // Arrange
      const request: TranslationRequest = {
        sentence: 'test',
        sessionId: 'test-session',
        timestamp: Date.now(),
      };

      // Act
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500); // Advance past the delay
      const result = await promise;

      // Assert - function should complete after delay
      expect(result).toBeDefined();
      expect(result.original).toBe('test');
    });

    it('should occasionally throw error (5% chance)', async () => {
      // Arrange
      const request: TranslationRequest = {
        sentence: 'test',
        sessionId: 'test-session',
        timestamp: Date.now(),
      };

      // Mock Math.random to return value < 0.05 (5% chance)
      const originalRandom = Math.random;
      Math.random = jest.fn(() => 0.03); // 3% - should trigger error

      // Act & Assert
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500);
      await expect(promise).rejects.toThrow('Translation service temporarily unavailable');

      // Restore
      Math.random = originalRandom;
    });

    it('should preserve sessionId and timestamp', async () => {
      // Arrange
      const sessionId = 'unique-session-456';
      const timestamp = 1234567890;
      const request: TranslationRequest = {
        sentence: 'test',
        sessionId,
        timestamp,
      };

      // Act
      const promise = getMockTranslation(request);
      jest.advanceTimersByTime(500);
      const result = await promise;

      // Assert
      expect(result.sessionId).toBe(sessionId);
      expect(result.timestamp).toBeGreaterThan(timestamp);
    });
  });
});

