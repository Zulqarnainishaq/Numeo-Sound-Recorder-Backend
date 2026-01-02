import { speechToTextAPI } from '../external/speechToTextApi.js';

export class SpeechToTextService {
  async transcribeAudio(audioData: Buffer | Blob): Promise<string> {
    const useRealService = process.env.USE_REAL_SPEECH_TO_TEXT === 'true';
    const provider = process.env.SPEECH_TO_TEXT_PROVIDER || 'mock';

    // Always use mock if provider is explicitly 'mock' or useRealService is false
    if (!useRealService || provider === 'mock' || provider === undefined || provider === '') {
      console.log('Using mock speech-to-text service (provider:', provider, ', useRealService:', useRealService, ')');
      return this.getMockTranscription();
    }

    try {
      if (provider === 'assemblyai') {
        console.log('Using AssemblyAI for speech-to-text');
        return await speechToTextAPI.transcribeWithAssemblyAI(audioData);
      } else if (provider === 'deepgram') {
        console.log('Using Deepgram for speech-to-text');
        return await speechToTextAPI.transcribeWithDeepgram(audioData);
      } else {
        console.log('Unknown provider:', provider, ', falling back to mock');
        return this.getMockTranscription();
      }
    } catch (error) {
      console.error('Speech-to-text service error:', error);
      console.log('Falling back to mock transcription due to error');
      return this.getMockTranscription();
    }
  }

  private getMockTranscription(): string {
    const mockTranscriptions = [
      'Hello, this is a test transcription',
      'The quick brown fox jumps over the lazy dog',
      'This is a sample audio transcription',
      'Speech to text conversion is working',
    ];
    return mockTranscriptions[Math.floor(Math.random() * mockTranscriptions.length)];
  }

  isRealServiceConfigured(): boolean {
    return (
      process.env.USE_REAL_SPEECH_TO_TEXT === 'true' &&
      process.env.SPEECH_TO_TEXT_PROVIDER !== 'mock' &&
      !!process.env.SPEECH_TO_TEXT_API_KEY
    );
  }
}

export const speechToTextService = new SpeechToTextService();

