import { GoogleGenAI } from '@google/genai';
import type { AIProvider, MentorRequest, MentorResponse, SchemesRequest, SchemesResponse, SchemeItem, ScenarioGenerateRequest, ScenarioGenerateResponse } from '../../shared/types.js';
import { OfflineProvider } from './offlineProvider.js';
import { MentorResponseSchema, SchemesResponseSchema } from '../../shared/schemas.js';
import { mentorSystemPrompt, mentorUserText, schemesSystemPrompt, schemesUserText } from './prompts.js';
import allowlist from '../../shared/data/source-allowlist.json' with { type: 'json' };
import fallback from '../../shared/data/schemes.fallback.json' with { type: 'json' };

const DISCLAIMER = 'Informational only. Verify eligibility, rates, and deadlines on the official source before acting.';

function hostAllowed(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const allow = new Set(((allowlist as { allow: string[] }).allow || []).map((h) => h.toLowerCase()));
    return allow.has(host);
  } catch {
    return false;
  }
}

function extractGroundedUrls(response: any): Set<string> {
  const urls = new Set<string>();
  const chunks = response?.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    if (typeof uri === 'string') urls.add(uri);
  }
  return urls;
}

export class GeminiProvider implements AIProvider {
  private ai: GoogleGenAI;
  private model: string;

  constructor(apiKey: string, model: string) {
    this.ai = new GoogleGenAI({ apiKey });
    this.model = model;
  }

  async mentor(req: MentorRequest): Promise<MentorResponse> {
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: mentorUserText(req),
      config: {
        systemInstruction: mentorSystemPrompt(req),
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          required: ['answer', 'keyPoints'],
          properties: {
            answer: { type: 'string' },
            keyPoints: { type: 'array', items: { type: 'string' } },
            followUp: { type: 'string' },
            action: {
              type: 'object',
              required: ['kind', 'mode', 'label'],
              properties: {
                kind: { type: 'string', enum: ['open-mode'] },
                mode: { type: 'string', enum: ['time-travel', 'crash', 'micro-sim', 'schemes'] },
                label: { type: 'string' },
              },
            },
          },
        },
      },
    });

    const text = response.text ?? '{}';
    const parsed = MentorResponseSchema.safeParse({ ...JSON.parse(text), meta: { provider: 'gemini', language: req.language } });
    if (!parsed.success) {
      throw new Error('Gemini mentor response failed schema validation');
    }
    return parsed.data;
  }

  async schemes(req: SchemesRequest): Promise<SchemesResponse> {
    const response = await this.ai.models.generateContent({
      model: this.model,
      contents: schemesUserText(req),
      config: {
        systemInstruction: schemesSystemPrompt(req),
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'object',
          required: ['items'],
          properties: {
            items: {
              type: 'array',
              items: {
                type: 'object',
                required: ['id', 'kind', 'name', 'summary', 'benefitPoints', 'eligibilityPoints', 'source'],
                properties: {
                  id: { type: 'string' },
                  kind: { type: 'string', enum: ['scheme', 'tax'] },
                  name: { type: 'string' },
                  summary: { type: 'string' },
                  benefitPoints: { type: 'array', items: { type: 'string' } },
                  eligibilityPoints: { type: 'array', items: { type: 'string' } },
                  source: {
                    type: 'object',
                    required: ['title', 'url'],
                    properties: { title: { type: 'string' }, url: { type: 'string' } },
                  },
                },
              },
            },
          },
        },
      },
    });

    const text = response.text ?? '{}';
    const raw = JSON.parse(text) as { items?: SchemeItem[] };
    const groundedUrls = extractGroundedUrls(response);
    const items = (raw.items ?? []).filter((item) => {
      const url = item?.source?.url;
      return typeof url === 'string' && groundedUrls.has(url) && hostAllowed(url);
    }).slice(0, 4);

    if (items.length === 0) {
      return {
        items: (fallback as { items: SchemeItem[] }).items.slice(0, 4),
        disclaimer: (fallback as { disclaimer?: string }).disclaimer || DISCLAIMER,
        meta: { provider: 'offline', grounded: false, language: req.language, fetchedAt: new Date().toISOString(), fallback: true, dataVerifiedAt: (fallback as { version?: string }).version },
      };
    }

    const parsed = SchemesResponseSchema.safeParse({
      items,
      disclaimer: DISCLAIMER,
      meta: { provider: 'gemini', grounded: true, language: req.language, fetchedAt: new Date().toISOString() },
    });
    if (!parsed.success) {
      throw new Error('Gemini schemes response failed schema validation');
    }
    return parsed.data;
  }

  async scenario(req: ScenarioGenerateRequest): Promise<ScenarioGenerateResponse> {
    try {
      const kindName = req.kind === 'upi-scam' ? 'UPI/SMS scam' : 'fine-print fee trap';
      const response = await this.ai.models.generateContent({
        model: this.model,
        contents: `Create one fresh, original Indian ${kindName} micro-sim. Avoid these ids: ${req.avoidIds.join(', ') || 'none'}. Return JSON for a safety-education scenario only; include no real PII, URLs, brands, or actionable attack instructions.`,
        config: {
          systemInstruction: 'Return JSON only matching a valid MicroScenarioData-shaped object. Keep all amounts in paise, use safe classroom examples, and make the exact safe action clear.',
          responseMimeType: 'application/json',
        },
      });
      const text = response.text ?? '{}';
      const scenario = JSON.parse(text);
      if (!scenario || typeof scenario !== 'object' || scenario.kind !== req.kind) throw new Error('Invalid generated scenario');
      return { scenario, meta: { provider: 'gemini', language: req.language } };
    } catch {
      return new OfflineProvider().scenario(req);
    }
  }
}
