import { Socket } from 'socket.io';

export class SessionController {
  private activeSessions: Set<string>;

  constructor() {
    this.activeSessions = new Set<string>();
  }

  handleStartRecording(socket: Socket, sessionId: string): void {
    this.activeSessions.add(sessionId);
    console.log(`Recording started for session: ${sessionId}`);
    socket.emit('recording-started', { sessionId });
  }

  handleStopRecording(socket: Socket, sessionId: string): void {
    this.activeSessions.delete(sessionId);
    console.log(`Recording stopped for session: ${sessionId}`);
    socket.emit('recording-stopped', { sessionId });
  }

  getActiveSessionsCount(): number {
    return this.activeSessions.size;
  }

  isSessionActive(sessionId: string): boolean {
    return this.activeSessions.has(sessionId);
  }
}

export const sessionController = new SessionController();

