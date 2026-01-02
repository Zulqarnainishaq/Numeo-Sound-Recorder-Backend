import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { SpeechToTextAPI } from '../src/external/speechToTextApi.js';

// Mock fetch globally
global.fetch = jest.fn() as unknown as typeof fetch;

describe('SpeechToTextAPI', () => {
  let speechToTextAPI: SpeechToTextAPI;
  let mockAudioData: Buffer;

  beforeEach(() => {
    speechToTextAPI = new SpeechToTextAPI();
    mockAudioData = Buffer.from('mock audio data');
    jest.clearAllMocks();
    delete process.env.SPEECH_TO_TEXT_PROVIDER;
    delete process.env.SPEECH_TO_TEXT_API_KEY;
  });

  describe('isConfigured', () => {
    it('should return false when provider is mock', () => {
      const api = new SpeechToTextAPI({ provider: 'mock' });
      expect(api.isConfigured()).toBe(false);
    });

    it('should return false when no API key is provided', () => {
      const api = new SpeechToTextAPI({ provider: 'assemblyai' });
      expect(api.isConfigured()).toBe(false);
    });

    it('should return true when provider and API key are configured', () => {
      const api = new SpeechToTextAPI({
        provider: 'assemblyai',
        apiKey: 'test-api-key',
      });
      expect(api.isConfigured()).toBe(true);
    });
  });

  describe('getProvider', () => {
    it('should return the configured provider', () => {
      const api = new SpeechToTextAPI({ provider: 'deepgram' });
      expect(api.getProvider()).toBe('deepgram');
    });

    it('should return mock as default', () => {
      const api = new SpeechToTextAPI();
      expect(api.getProvider()).toBe('mock');
    });
  });

  describe('transcribeWithAssemblyAI', () => {
    it('should throw error when API key is not configured', async () => {
      const api = new SpeechToTextAPI({ provider: 'assemblyai' });
      await expect(api.transcribeWithAssemblyAI(mockAudioData)).rejects.toThrow(
        'AssemblyAI API key not configured'
      );
    });

    it('should transcribe audio successfully', async () => {
      // Arrange
      const api = new SpeechToTextAPI({
        provider: 'assemblyai',
        apiKey: 'test-api-key',
      });

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ upload_url: 'https://example.com/audio.wav' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'transcript-123' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'completed',
            text: 'Hello world',
          }),
        });

      // Act
      const result = await api.transcribeWithAssemblyAI(mockAudioData);

      // Assert
      expect(result).toBe('Hello world');
      expect(global.fetch).toHaveBeenCalledTimes(3);
    });

    it('should handle transcription errors', async () => {
      // Arrange
      const api = new SpeechToTextAPI({
        provider: 'assemblyai',
        apiKey: 'test-api-key',
      });

      (global.fetch as any)
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ upload_url: 'https://example.com/audio.wav' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({ id: 'transcript-123' }),
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            status: 'error',
            error: 'Transcription failed',
          }),
        });

      // Act & Assert
      await expect(api.transcribeWithAssemblyAI(mockAudioData)).rejects.toThrow(
        'Transcription failed'
      );
    });
  });

  describe('transcribeWithDeepgram', () => {
    it('should throw error when API key is not configured', async () => {
      const api = new SpeechToTextAPI({ provider: 'deepgram' });
      await expect(api.transcribeWithDeepgram(mockAudioData)).rejects.toThrow(
        'Deepgram API key not configured'
      );
    });

    it('should transcribe audio successfully', async () => {
      // Arrange
      const api = new SpeechToTextAPI({
        provider: 'deepgram',
        apiKey: 'test-api-key',
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: {
            channels: [
              {
                alternatives: [
                  {
                    transcript: 'Hello world from Deepgram',
                  },
                ],
              },
            ],
          },
        }),
      });

      // Act
      const result = await api.transcribeWithDeepgram(mockAudioData);

      // Assert
      expect(result).toBe('Hello world from Deepgram');
      expect(global.fetch).toHaveBeenCalledTimes(1);
    });

    it('should return empty string when no transcript is available', async () => {
      // Arrange
      const api = new SpeechToTextAPI({
        provider: 'deepgram',
        apiKey: 'test-api-key',
      });

      (global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          results: {
            channels: [],
          },
        }),
      });

      // Act
      const result = await api.transcribeWithDeepgram(mockAudioData);

      // Assert
      expect(result).toBe('');
    });
  });
});

