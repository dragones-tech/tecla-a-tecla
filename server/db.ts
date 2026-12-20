// Base de datos SQLite (node:sqlite, sin dependencias nativas).
//
// Una "casa" (household) agrupa perfiles; hoy hay una sola, pero el esquema ya está listo para que,
// al publicar la app en un dominio, cada casa tenga su acceso.
// Cada perfil guarda su avance actual (JSON, calculado con progress.ts) y el historial de lecciones.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { randomUUID } from 'node:crypto';
import { applyResult, emptyProgress, setMilestone, type LessonResult, type Progress } from '../src/lib/progress.ts';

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

const SCHEMA_VERSION = 1;

const SCHEMA = `
CREATE TABLE households (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE profiles (
  id TEXT PRIMARY KEY,
  household_id TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  emoji TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX profiles_household ON profiles(household_id);
-- Avance actual del perfil (Progress de src/lib/progress.ts, en JSON).
CREATE TABLE progress (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
-- Preferencias del perfil (nombres de las notas, sonidos...), en JSON.
CREATE TABLE prefs (
  profile_id TEXT PRIMARY KEY REFERENCES profiles(id) ON DELETE CASCADE,
  data TEXT NOT NULL
);
-- Historial: una fila por lección terminada.
CREATE TABLE lesson_results (
  id INTEGER PRIMARY KEY,
  profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  day TEXT NOT NULL,
  total INTEGER NOT NULL,
  first_try_correct INTEGER NOT NULL,
  mistakes TEXT NOT NULL,
  answers TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX lesson_results_profile_day ON lesson_results(profile_id, day);
`;

/** La casa que se usa mientras no haya cuentas. */
export const HOME = 'casa';

export class Store {
  readonly db: DatabaseSync;

  constructor(path: string) {
    if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
    this.db = new DatabaseSync(path);
    this.db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    this.migrate();
  }

  private migrate() {
    const { user_version } = this.db.prepare('PRAGMA user_version').get() as { user_version: number };
    if (user_version < 1) {
      this.db.exec('BEGIN');
      this.db.exec(SCHEMA);
      this.db.prepare('INSERT INTO households (id, name, created_at) VALUES (?, ?, ?)').run(HOME, 'Casa', now());
      this.db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);
      this.db.exec('COMMIT');
    }
  }

  close() {
    this.db.close();
  }

  // --- Perfiles ---

  listProfiles(household = HOME): ProfileSummary[] {
    const rows = this.db
      .prepare(
        `SELECT p.id, p.name, p.emoji, p.created_at, g.data
         FROM profiles p LEFT JOIN progress g ON g.profile_id = p.id
         WHERE p.household_id = ? ORDER BY p.created_at`,
      )
      .all(household) as { id: string; name: string; emoji: string; created_at: string; data: string | null }[];
    return rows.map((r) => {
      const p: Progress = r.data ? JSON.parse(r.data) : emptyProgress();
      return { id: r.id, name: r.name, emoji: r.emoji, createdAt: r.created_at, xp: p.xp, lastActive: p.lastActive };
    });
  }

  getProfile(id: string, household = HOME): Profile | null {
    const r = this.db
      .prepare('SELECT id, name, emoji, created_at FROM profiles WHERE id = ? AND household_id = ?')
      .get(id, household) as { id: string; name: string; emoji: string; created_at: string } | undefined;
    return r ? { id: r.id, name: r.name, emoji: r.emoji, createdAt: r.created_at } : null;
  }

  createProfile(name: string, emoji: string, household = HOME): Profile {
    const p: Profile = { id: randomUUID(), name, emoji, createdAt: now() };
    this.tx(() => {
      this.db
        .prepare('INSERT INTO profiles (id, household_id, name, emoji, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(p.id, household, p.name, p.emoji, p.createdAt);
      this.saveProgress(p.id, emptyProgress());
      this.db.prepare('INSERT INTO prefs (profile_id, data) VALUES (?, ?)').run(p.id, '{}');
    });
    return p;
  }

  updateProfile(id: string, changes: { name?: string; emoji?: string }) {
    if (changes.name !== undefined) this.db.prepare('UPDATE profiles SET name = ? WHERE id = ?').run(changes.name, id);
    if (changes.emoji !== undefined) this.db.prepare('UPDATE profiles SET emoji = ? WHERE id = ?').run(changes.emoji, id);
  }

  /** Borra el perfil con todo su avance e historial. */
  deleteProfile(id: string) {
    this.db.prepare('DELETE FROM profiles WHERE id = ?').run(id);
  }

  // --- Avance ---

  getProgress(id: string): Progress {
    const r = this.db.prepare('SELECT data FROM progress WHERE profile_id = ?').get(id) as { data: string } | undefined;
    // Los campos nuevos de Progress se completan con sus valores por defecto.
    return { ...emptyProgress(), ...(r ? JSON.parse(r.data) : {}) };
  }

  saveProgress(id: string, p: Progress) {
    this.db
      .prepare(
        `INSERT INTO progress (profile_id, data, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(profile_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      )
      .run(id, JSON.stringify(p), now());
  }

  /** Registra una lección terminada y devuelve el avance actualizado. */
  addResult(id: string, result: LessonResult, day: string): Progress {
    let next!: Progress;
    this.tx(() => {
      next = applyResult(this.getProgress(id), result, day);
      this.saveProgress(id, next);
      this.db
        .prepare(
          `INSERT INTO lesson_results (profile_id, lesson_id, day, total, first_try_correct, mistakes, answers, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          id,
          result.lessonId,
          day,
          result.total,
          result.firstTryCorrect,
          JSON.stringify(result.mistakes ?? []),
          JSON.stringify(result.answers),
          now(),
        );
    });
    return next;
  }

  setMilestone(id: string, milestone: string, done: boolean): Progress {
    const next = setMilestone(this.getProgress(id), milestone, done);
    this.saveProgress(id, next);
    return next;
  }

  history(id: string): { lessonId: string; day: string; total: number; firstTryCorrect: number }[] {
    return (
      this.db
        .prepare(
          'SELECT lesson_id, day, total, first_try_correct FROM lesson_results WHERE profile_id = ? ORDER BY id',
        )
        .all(id) as { lesson_id: string; day: string; total: number; first_try_correct: number }[]
    ).map((r) => ({ lessonId: r.lesson_id, day: r.day, total: r.total, firstTryCorrect: r.first_try_correct }));
  }

  // --- Preferencias ---

  getPrefs(id: string): Record<string, unknown> {
    const r = this.db.prepare('SELECT data FROM prefs WHERE profile_id = ?').get(id) as { data: string } | undefined;
    return r ? JSON.parse(r.data) : {};
  }

  savePrefs(id: string, prefs: Record<string, unknown>) {
    this.db
      .prepare('INSERT INTO prefs (profile_id, data) VALUES (?, ?) ON CONFLICT(profile_id) DO UPDATE SET data = excluded.data')
      .run(id, JSON.stringify(prefs));
  }

  /** Copia completa de la base de datos en un archivo (para descargarla como respaldo). */
  backupTo(path: string) {
    this.db.prepare('VACUUM INTO ?').run(path);
  }

  private tx(fn: () => void) {
    this.db.exec('BEGIN');
    try {
      fn();
      this.db.exec('COMMIT');
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    }
  }
}

function now(): string {
  return new Date().toISOString();
}
