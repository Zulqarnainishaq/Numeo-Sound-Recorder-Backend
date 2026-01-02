import { Server, Socket } from 'socket.io';
import { translationController } from '../controllers/translationController.js';
import { sessionController } from '../controllers/sessionController.js';
import { audioController } from '../controllers/audioController.js';
import type { TranslationRequest } from '../types/translation/translation.types.js';

export class SocketRoutes {
  private io: Server;

  constructor(io: Server) {
    this.io = io;
    this.setupSocketHandlers();
  }

  private setupSocketHandlers(): void {
    this.io.on('connection', (socket: Socket) => {
      console.log(`Client connected: ${socket.id}`);

      socket.on('start-recording', (data: { sessionId: string }) => {
        const { sessionId } = data;
        sessionController.handleStartRecording(socket, sessionId);
      });

      socket.on('sentence', async (data: TranslationRequest) => {
        await translationController.handleTranslationRequest(socket, data);
      });

      socket.on('audio-data', async (data: any) => {
        await audioController.handleAudioData(socket, data);
      });

      socket.on('stop-recording', (data: { sessionId: string }) => {
        const { sessionId } = data;
        sessionController.handleStopRecording(socket, sessionId);
      });

      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });
  }

  getActiveSessionsCount(): number {
    return sessionController.getActiveSessionsCount();
  }
}

