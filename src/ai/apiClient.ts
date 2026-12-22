import type {
  ApiErrorBody,
  LeaderboardListResponse,
  LeaderboardSubmitResponse,
  MentorRequest,
  MentorResponse,
  ScenarioGenerateRequest,
  ScenarioGenerateResponse,
  SchemesRequest,
  SchemesResponse,
} from '@shared/types';

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: string[];
  constructor(status: number, body: ApiErrorBody | null) {
    super(body?.error?.message ?? `Request failed (${status})`);
    this.status = status;
    this.code = body?.error?.code ?? 'UNKNOWN';
    this.fields = body?.error?.fields;
  }
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, data as ApiErrorBody | null);
  return data as T;
}

export async function getHealth(): Promise<{ ok: boolean; provider: 'gemini' | 'offline' }> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new ApiError(res.status, null);
  return (await res.json()) as { ok: boolean; provider: 'gemini' | 'offline' };
}

export function requestMentor(req: MentorRequest): Promise<MentorResponse> {
  return postJson<MentorResponse>('/api/mentor', req);
}

export function requestSchemes(req: SchemesRequest): Promise<SchemesResponse> {
  return postJson<SchemesResponse>('/api/schemes', req);
}

export function requestScenario(req: ScenarioGenerateRequest): Promise<ScenarioGenerateResponse> {
  return postJson<ScenarioGenerateResponse>('/api/scenarios/generate', req);
}

export async function getLeaderboard(challengeId: string, limit = 20): Promise<LeaderboardListResponse> {
  const res = await fetch(`/api/leaderboard?challenge_id=${encodeURIComponent(challengeId)}&limit=${limit}`);
  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) throw new ApiError(res.status, data as ApiErrorBody | null);
  return data as LeaderboardListResponse;
}

export function submitLeaderboardScore(entry: {
  anon_handle: string;
  challenge_id: string;
  sim_score: number;
}): Promise<LeaderboardSubmitResponse> {
  return postJson<LeaderboardSubmitResponse>('/api/leaderboard', entry);
}
