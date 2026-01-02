import axios, { AxiosError } from 'axios';

interface SpeechToTextConfig {
  provider?: 'google' | 'assemblyai' | 'deepgram' | 'mock';
  apiKey?: string;
  apiUrl?: string;
  uploadUrl?: string;
}

export class SpeechToTextAPI {
  private config: SpeechToTextConfig;

  constructor(config: SpeechToTextConfig = {}) {
    const provider = (process.env.SPEECH_TO_TEXT_PROVIDER as any) || 'mock';
    
    // Determine API key based on provider
    let apiKey = process.env.SPEECH_TO_TEXT_API_KEY;
    if (!apiKey) {
      if (provider === 'assemblyai') {
        apiKey = process.env.ASSEMBLYAI_API_KEY;
      } else if (provider === 'deepgram') {
        apiKey = process.env.DEEPGRAM_API_KEY;
      }
    }
    
    // Determine API URL based on provider
    let apiUrl = process.env.SPEECH_TO_TEXT_API_URL;
    if (!apiUrl) {
      if (provider === 'assemblyai') {
        apiUrl = process.env.ASSEMBLYAI_API_URL;
      } else if (provider === 'deepgram') {
        apiUrl = process.env.DEEPGRAM_API_URL;
      }
    }
    
    this.config = {
      provider,
      apiKey,
      apiUrl,
      uploadUrl: process.env.ASSEMBLYAI_UPLOAD_URL,
      ...config,
    };
    
    // Debug logging
    console.log('SpeechToTextAPI Config:', {
      provider: this.config.provider,
      hasApiKey: !!this.config.apiKey,
      hasApiUrl: !!this.config.apiUrl,
      hasUploadUrl: !!this.config.uploadUrl,
    });
  }

  async transcribeWithGoogle(audioData: Buffer | Blob): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('Google Speech-to-Text API key not configured');
    }

    throw new Error('Google Speech-to-Text not yet implemented');
  }

  async transcribeWithAssemblyAI(audioData: Buffer | Blob): Promise<string> {
    // Re-check environment variables at runtime in case they weren't loaded during construction
    const apiKey = this.config.apiKey || process.env.ASSEMBLYAI_API_KEY;
    const apiUrl = this.config.apiUrl || process.env.ASSEMBLYAI_API_URL;
    const uploadUrl = this.config.uploadUrl || process.env.ASSEMBLYAI_UPLOAD_URL;
    
    console.log('AssemblyAI Config Check:', {
      hasApiKey: !!apiKey,
      hasApiUrl: !!apiUrl,
      hasUploadUrl: !!uploadUrl,
      provider: this.config.provider,
      envProvider: process.env.SPEECH_TO_TEXT_PROVIDER,
    });
    
    if (!apiKey) {
      console.error('AssemblyAI API key missing. Checked:', {
        configApiKey: !!this.config.apiKey,
        envApiKey: !!process.env.ASSEMBLYAI_API_KEY,
        envProvider: process.env.SPEECH_TO_TEXT_PROVIDER,
      });
      throw new Error('AssemblyAI API key not configured. Please set ASSEMBLYAI_API_KEY in your .env file.');
    }

    if (!apiUrl) {
      throw new Error('AssemblyAI API URL not configured. Please set ASSEMBLYAI_API_URL in your .env file.');
    }

    if (!uploadUrl) {
      throw new Error('AssemblyAI Upload URL not configured. Please set ASSEMBLYAI_UPLOAD_URL in your .env file.');
    }

    try {
      const uploadResponse = await axios.post(
        uploadUrl,
        audioData,
        {
          headers: {
            'authorization': apiKey,
          },
        }
      );

      const { upload_url } = uploadResponse.data as { upload_url: string };

      if (!upload_url) {
        throw new Error('Failed to get upload URL from AssemblyAI');
      }

      const transcriptResponse = await axios.post(
        apiUrl,
        {
          audio_url: upload_url,
          language_code: 'en',
        },
        {
          headers: {
            'authorization': apiKey,
            'content-type': 'application/json',
          },
        }
      );

      const { id } = transcriptResponse.data as { id: string };

      if (!id) {
        throw new Error('Failed to get transcript ID from AssemblyAI');
      }

      const maxAttempts = 20;
      let attempts = 0;
      let result: any;

      do {
        await new Promise(resolve => setTimeout(resolve, 3000));
        attempts++;

        const statusResponse = await axios.get(`${apiUrl}/${id}`, {
          headers: {
            'authorization': apiKey,
          },
        });

        result = statusResponse.data;

        if (attempts >= maxAttempts) {
          throw new Error('Transcription timeout: Maximum polling attempts reached');
        }
      } while (result.status !== 'completed' && result.status !== 'error');

      if (result.status === 'error') {
        throw new Error(result.error || 'Transcription failed');
      }

      return result.text || '';
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const errorMessage = (axiosError.response?.data as any)?.error || axiosError.message;
        console.error('AssemblyAI transcription error:', errorMessage);
        throw new Error(`AssemblyAI API error: ${errorMessage}`);
      }
      console.error('AssemblyAI transcription error:', error);
      throw error;
    }
  }

  async transcribeWithDeepgram(audioData: Buffer | Blob): Promise<string> {
    if (!this.config.apiKey) {
      throw new Error('Deepgram API key not configured');
    }

    if (!this.config.apiUrl) {
      throw new Error('Deepgram API URL not configured');
    }

    try {
      const response = await axios.post(
        this.config.apiUrl,
        audioData,
        {
          headers: {
            'Authorization': `Token ${this.config.apiKey}`,
            'Content-Type': 'audio/webm',
          },
        }
      );

      const data: any = response.data;
      return data.results?.channels[0]?.alternatives[0]?.transcript || '';
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const axiosError = error as AxiosError;
        const errorMessage = (axiosError.response?.data as any)?.error || axiosError.message;
        console.error('Deepgram transcription error:', errorMessage);
        throw new Error(`Deepgram API error: ${errorMessage}`);
      }
      console.error('Deepgram transcription error:', error);
      throw error;
    }
  }

  isConfigured(): boolean {
    return this.config.provider !== 'mock' && !!this.config.apiKey;
  }

  getProvider(): string {
    return this.config.provider || 'mock';
  }
}

export const speechToTextAPI = new SpeechToTextAPI();

