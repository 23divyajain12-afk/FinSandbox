import type { AIProvider, MentorRequest, MentorResponse, SchemesRequest, SchemesResponse } from '../../shared/types.js';
import { env } from '../env.js';
import { GeminiProvider } from './geminiProvider.js';
import { OfflineProvider } from './offlineProvider.js';

export function getProvider(): AIProvider {
  if (env.AI_PROVIDER === 'offline' || !env.GEMINI_API_KEY) return new OfflineProvider();
  return new GeminiProvider(env.GEMINI_API_KEY, env.GEMINI_MODEL);
}

export type { AIProvider, MentorRequest, MentorResponse, SchemesRequest, SchemesResponse };
