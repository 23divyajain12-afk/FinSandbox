import type { LocalAppState } from '@shared/types';
import { defaultState } from './defaults';

export const STORAGE_KEY = 'finance-sandbox:v1';

export function loadState(): LocalAppState | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalAppState>;
    if (parsed.schemaVersion !== 1) return null;
    return {
      ...defaultState,
      ...parsed,
      profile: { ...defaultState.profile, ...parsed.profile },
      settings: { ...defaultState.settings, ...parsed.settings },
      simLog: Array.isArray(parsed.simLog) ? parsed.simLog.slice(0, 90) : [],
    };
  } catch {
    return null;
  }
}

export function saveState(state: LocalAppState): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearState(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}
