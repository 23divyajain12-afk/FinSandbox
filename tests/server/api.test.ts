import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import http from 'node:http';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

let server: http.Server;
let baseUrl = '';
let dbPath = '';

async function post(pathname: string, body: unknown): Promise<{ status: number; json: any; headers: Headers }> {
  const res = await fetch(`${baseUrl}${pathname}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => null);
  return { status: res.status, json, headers: res.headers };
}

async function get(pathname: string): Promise<{ status: number; json: any }> {
  const res = await fetch(`${baseUrl}${pathname}`);
  return { status: res.status, json: await res.json().catch(() => null) };
}

beforeAll(async () => {
  dbPath = path.join(os.tmpdir(), `finance-sandbox-${process.pid}-${Date.now()}.db`);
  await fs.rm(dbPath, { force: true });
  process.env.DATABASE_PATH = dbPath;
  process.env.AI_PROVIDER = 'offline';
  vi.resetModules();
  const { createApp } = await import('../../server/app');
  server = await new Promise<http.Server>((resolve) => {
    const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
  // Release the SQLite connection so the temp .db file can be removed.
  try {
    const { closeDb } = await import('../../server/db/connection.js');
    closeDb();
  } catch {
    // best-effort
  }
  await fs.rm(dbPath, { force: true });
  await fs.rm(`${dbPath}-wal`, { force: true });
  await fs.rm(`${dbPath}-shm`, { force: true });
});

describe('GET /api/health', () => {
  it('reports the offline provider and disables caching', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ ok: true, provider: 'offline' });
  });
});

describe('POST /api/mentor', () => {
  it('returns an offline mentor response in the requested language', async () => {
    const res = await post('/api/mentor', {
      language: 'hi-IN',
      question: 'How should I start an emergency fund?',
      context: { ageBand: '25-34', incomeBand: '50k-1l', wealthScore: 61 },
    });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.json.meta).toEqual({ provider: 'offline', language: 'hi-IN' });
    expect(res.json.answer.length).toBeGreaterThan(10);
    expect(res.json.action).toEqual({ kind: 'open-mode', mode: 'time-travel', label: 'Open Time Travel' });
  });

  it('rejects a question containing an identifier', async () => {
    const res = await post('/api/mentor', {
      language: 'en-IN',
      question: 'My phone is 9876543210, should I invest?',
      context: {},
    });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('PII_REJECTED');
    expect(res.json.error.fields).toEqual(['question']);
  });

  it('drops local-only fields instead of forwarding or rejecting them', async () => {
    const res = await post('/api/mentor', {
      language: 'en-IN',
      question: 'What is a SIP?',
      nickname: 'Asha',
      city: 'Pune',
      context: { ageBand: '25-34', city: 'Pune', phone: '9876543210' },
    });
    expect(res.status).toBe(200);
    expect(res.json.meta.provider).toBe('offline');
  });

  it('validates the scrubbed payload', async () => {
    const res = await post('/api/mentor', { language: 'fr-FR', question: 'Hello', context: {} });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('VALIDATION_ERROR');
    expect(res.json.error.fields).toContain('language');
  });
});

describe('POST /api/schemes', () => {
  it('serves the offline fallback list with metadata', async () => {
    const res = await post('/api/schemes', {
      language: 'en-IN',
      profile: { ageBand: '25-34', occupation: 'salaried', annualIncomeBand: '50k-1l', taxRegime: 'new', goalCategories: ['retirement'] },
      query: 'pension',
    });
    expect(res.status).toBe(200);
    expect(res.json.meta.provider).toBe('offline');
    expect(res.json.meta.fallback).toBe(true);
    expect(res.json.meta.grounded).toBe(false);
    expect(Array.isArray(res.json.items)).toBe(true);
    expect(res.json.items.length).toBeGreaterThan(0);
    expect(res.json.items.length).toBeLessThanOrEqual(6);
    for (const item of res.json.items) {
      expect(typeof item.source.url).toBe('string');
      expect(item.source.url).toMatch(/^https:\/\//);
    }
  });

  it('rejects a query containing an identifier', async () => {
    const res = await post('/api/schemes', {
      language: 'en-IN',
      profile: {},
      query: 'Check my PAN ABCDE1234F for tax saving',
    });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('PII_REJECTED');
    expect(res.json.error.fields).toEqual(['query']);
  });

  it('validates the allowed values of the scrubbed profile', async () => {
    const res = await post('/api/schemes', {
      language: 'en-IN',
      profile: { occupation: 'astronaut' },
    });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('VALIDATION_ERROR');
    expect(res.json.error.fields).toContain('profile.occupation');
  });
});

describe('/api/leaderboard', () => {
  it('starts empty for a fresh store', async () => {
    const res = await get('/api/leaderboard?challenge_id=crash-panic-v1');
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ challenge_id: 'crash-panic-v1', entries: [], total: 0 });
  });

  it('stores score-only entries and ranks by score then submission order', async () => {
    const a = await post('/api/leaderboard', { anon_handle: 'MintFox_42', challenge_id: 'crash-panic-v1', sim_score: 70 });
    expect(a.status).toBe(201);
    expect(a.json.rank).toBe(1);

    const b = await post('/api/leaderboard', { anon_handle: 'CalmOtter_7', challenge_id: 'crash-panic-v1', sim_score: 92 });
    expect(b.status).toBe(201);
    expect(b.json.rank).toBe(1);

    const c = await post('/api/leaderboard', { anon_handle: 'SlowLoris_9', challenge_id: 'crash-panic-v1', sim_score: 70 });
    expect(c.status).toBe(201);
    expect(c.json.rank).toBe(3);

    const list = await get('/api/leaderboard?challenge_id=crash-panic-v1');
    expect(list.status).toBe(200);
    expect(list.json.total).toBe(3);
    expect(list.json.entries.map((e: any) => [e.rank, e.anon_handle, e.sim_score])).toEqual([
      [1, 'CalmOtter_7', 92],
      [2, 'MintFox_42', 70],
      [3, 'SlowLoris_9', 70],
    ]);
    // Only the three allowed fields are stored.
    for (const entry of list.json.entries) {
      expect(Object.keys(entry).sort()).toEqual(['anon_handle', 'challenge_id', 'rank', 'sim_score']);
    }

    // Other challenges are isolated.
    const other = await get('/api/leaderboard?challenge_id=upi-scam-v1');
    expect(other.json.total).toBe(0);
  });

  it('rejects extra fields such as email or phone', async () => {
    const res = await post('/api/leaderboard', {
      anon_handle: 'MintFox_42',
      challenge_id: 'crash-panic-v1',
      sim_score: 80,
      email: 'asha@example.com',
    });
    expect(res.status).toBe(422);
    expect(res.json.error.code).toBe('PII_REJECTED');
    expect(res.json.error.fields).toEqual(['email']);
  });

  it('rejects handles that look like a PAN, email or other identifier', async () => {
    const panLike = await post('/api/leaderboard', { anon_handle: 'abcde1234f', challenge_id: 'crash-panic-v1', sim_score: 80 });
    expect(panLike.status).toBe(422);
    expect(panLike.json.error.code).toBe('PII_REJECTED');
    expect(panLike.json.error.fields).toEqual(['anon_handle']);
  });

  it('validates score bounds, challenge IDs and query params', async () => {
    const badScore = await post('/api/leaderboard', { anon_handle: 'MintFox_42', challenge_id: 'crash-panic-v1', sim_score: 101 });
    expect(badScore.status).toBe(400);
    expect(badScore.json.error.code).toBe('VALIDATION_ERROR');
    expect(badScore.json.error.fields).toContain('sim_score');

    const badChallenge = await post('/api/leaderboard', { anon_handle: 'MintFox_42', challenge_id: 'unknown-v9', sim_score: 50 });
    expect(badChallenge.status).toBe(400);

    const badQuery = await get('/api/leaderboard?challenge_id=unknown-v9');
    expect(badQuery.status).toBe(400);
    expect(badQuery.json.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects handles with spaces or symbols', async () => {
    const res = await post('/api/leaderboard', { anon_handle: 'Asha Sharma', challenge_id: 'crash-panic-v1', sim_score: 50 });
    expect(res.status).toBe(400);
    expect(res.json.error.code).toBe('VALIDATION_ERROR');
    expect(res.json.error.fields).toContain('anon_handle');
  });
});
