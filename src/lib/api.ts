// Cliente de la API del servidor (server/app.ts). El avance de cada perfil vive en SQLite.
import type { LessonResult, Progress } from './progress.ts';

export interface Profile {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
}

export interface ProfileSummary extends Profile {
  xp: number;
  lastActive: string | null;
}

export interface ProfileState {
  profile: Profile;
  progress: Progress;
  prefs: Record<string, unknown>;
}

export const AVATARS = ['🎹', '🎻', '🎺', '🥁', '🎸', '🎷', '🦉', '🐢', '🦊', '🐼', '🐙', '🌻'];

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor.');
  }
  if (res.status === 502 || res.status === 503 || res.status === 504) throw new ApiError(0, 'No hay conexión con el servidor.');
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Error ${res.status}`);
  return data as T;
}

const P = (id: string) => `/profiles/${encodeURIComponent(id)}`;

export const api = {
  listProfiles: () => call<ProfileSummary[]>('GET', '/profiles'),
  createProfile: (name: string, emoji: string) => call<Profile>('POST', '/profiles', { name, emoji }),
  updateProfile: (id: string, changes: { name?: string; emoji?: string }) => call<Profile>('PATCH', P(id), changes),
  deleteProfile: (id: string) => call<{ ok: true }>('DELETE', P(id)),
  state: (id: string) => call<ProfileState>('GET', `${P(id)}/state`),
  addResult: (id: string, result: LessonResult, day: string) =>
    call<{ progress: Progress }>('POST', `${P(id)}/results`, { result, day }),
  setMilestone: (id: string, milestone: string, done: boolean) =>
    call<{ progress: Progress }>('PUT', `${P(id)}/milestones/${encodeURIComponent(milestone)}`, { done }),
  savePrefs: (id: string, prefs: Record<string, unknown>) => call<{ ok: true }>('PUT', `${P(id)}/prefs`, { prefs }),
  importProgress: (id: string, progress: Progress) => call<{ progress: Progress }>('PUT', `${P(id)}/progress`, { progress }),
  backupUrl: '/api/backup',
};
