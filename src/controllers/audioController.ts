import { Socket } from 'socket.io';
import { speechToTextService } from '../services/speechToTextService.js';
import { translationService } from '../services/translationService.js';
import type { SocketError } from '../types/socket/socket.types.js';
import type { TranslationRequest } from '../types/translation/translation.types.js';

interface AudioDataRequest {
  audio: string; // Base64 encoded audio
  mimeType: string;
  sessionId: string;
  timestamp: number;
}

export class AudioController {
  async handleAudioData(socket: Socket, data: AudioDataRequest): Promise<void> {
    try {
      console.log(`Received audio data for session: ${data.sessionId}, size: ${data.audio.length} chars`);
      
      // Convert base64 to Buffer
      let audioBuffer: Buffer;
      try {
        audioBuffer = Buffer.from(data.audio, 'base64');
        console.log(`Audio buffer size: ${audioBuffer.length} bytes`);
        
        if (audioBuffer.length === 0) {
          throw new Error('Audio buffer is empty');
        }
      } catch (bufferError) {
        console.error('Error converting base64 to buffer:', bufferError);
        throw new Error('Invalid audio data format');
      }

      // Process audio for speech-to-text
      console.log('Processing audio with speech-to-text service...');
      const transcribedText = await speechToTextService.transcribeAudio(audioBuffer);

      console.log(`Transcribed text: ${transcribedText}`);

      // Check if this is a mock transcription
      const mockPhrases = [
        'Hello, this is a test transcription',
        'The quick brown fox jumps over the lazy dog',
        'This is a sample audio transcription',
        'Speech to text conversion is working',
      ];
      
      const isMockTranscription = mockPhrases.some(phrase => 
        transcribedText.toLowerCase().trim() === phrase.toLowerCase().trim() ||
        transcribedText.toLowerCase().includes(phrase.toLowerCase())
      );

      // Only send transcription if it's not a mock (or send with a flag)
      if (!isMockTranscription) {
        // Send speech-to-text result back to client
        socket.emit('speech-to-text-result', {
          text: transcribedText,
          sessionId: data.sessionId,
          timestamp: Date.now(),
        });
      } else {
        console.log('Skipping mock transcription - not sending to client');
        // Send an empty result or skip entirely
        socket.emit('speech-to-text-result', {
          text: '',
          sessionId: data.sessionId,
          timestamp: Date.now(),
          isMock: true,
        });
        return; // Don't translate mock transcriptions
      }

      // Optionally, automatically translate the transcribed text
      if (transcribedText.trim().length > 0) {
        const translationRequest: TranslationRequest = {
          sentence: transcribedText,
          sessionId: data.sessionId,
          timestamp: Date.now(),
        };

        try {
          const translation = await translationService.translateSentence(translationRequest);
          socket.emit('translation-result', translation);
          console.log(`Translation sent: ${translation.translated}`);
        } catch (translationError) {
          console.error('Translation error:', translationError);
          // Don't fail the whole request if translation fails
        }
      }
    } catch (error) {
      console.error('Audio processing error:', error);
      const socketError: SocketError = {
        message: error instanceof Error ? error.message : 'Audio processing failed',
        code: 'AUDIO_PROCESSING_ERROR',
      };
      socket.emit('error', socketError);
    }
  }
}

export const audioController = new AudioController();

