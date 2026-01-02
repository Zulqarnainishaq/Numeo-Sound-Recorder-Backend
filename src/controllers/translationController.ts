import { Socket } from 'socket.io';
import { translationService } from '../services/translationService.js';
import type { TranslationRequest } from '../types/translation/translation.types.js';
import type { SocketError } from '../types/socket/socket.types.js';

export class TranslationController {
  async handleTranslationRequest(
    socket: Socket,
    data: TranslationRequest
  ): Promise<void> {
    try {
      console.log(`Received sentence for translation: ${data.sentence.substring(0, 50)}...`);

      const translation = await translationService.translateSentence(data);

      socket.emit('translation-result', translation);
      console.log(`Translation sent: ${translation.translated}`);
    } catch (error) {
      console.error('Translation error:', error);
      const socketError: SocketError = {
        message: error instanceof Error ? error.message : 'Translation failed',
        code: 'TRANSLATION_ERROR',
      };
      socket.emit('error', socketError);
    }
  }
}

export const translationController = new TranslationController();

