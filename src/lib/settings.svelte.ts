// Ajustes. Dos tipos:
// - Del equipo (la latencia del piano en esta Surface): en localStorage, compartidos por todos.
// - De cada persona (nombres de las notas, sonidos, modo…): en el servidor, con su perfil.
import { setNaming, type Naming } from './notes.ts';

const DEVICE_KEY = 'tecla-a-tecla:settings';

interface Device {
  /** Corrección de latencia en ms: lo que tarda en llegar lo tocado respecto al clic oído. */
  latencyMs: number;
  /** Si la latencia ya se calibró alguna vez. */
  calibrated: boolean;
  /** Los ejemplos («Escuchar») suenan en el piano conectado por USB, no en los altavoces. */
  pianoOut: boolean;
}

export interface Prefs {
  sounds: boolean;
  /** Nombres de las notas: solfeo, letras o ambos. */
  naming: Naming;
  /** Modo prueba: todo abierto y sin guardar el progreso. */
  testMode: boolean;
  /** Al segundo fallo en la misma pregunta, mostrar la respuesta. */
  revealAnswer: boolean;
  /** Digitación de la edición (Mutopia) encima de las notas. Apagada: se estudia antes de tocar, no se lee a la vez. */
  fingering: boolean;
  /** La última lección que se abrió (fuera del modo prueba): para «Continuar» en la página principal. */
  lastLesson: string | null;
  /** Sin teclado en pantalla al leer partitura: los errores se ven en la partitura (como en el piano de verdad). */
  hideKeyboard: boolean;
  /** La partitura de las piezas: una línea que avanza o una hoja de varios sistemas. */
  scoreLayout: 'line' | 'page';
  /** Números de conteo («1 y 2 y») bajo la partitura: ayuda opcional, con menos XP. */
  counts: boolean;
  /** Con metrónomo, ver al instante si cada nota entró antes, a tiempo o tarde (el acierto da la mitad de XP). */
  instant: boolean;
  /** Antes de tocar con metrónomo, una vuelta de práctica a tu ritmo (no cuenta para la XP). */
  practiceFirst: boolean;
  /** Récord personal de cada juego del gimnasio (puntos). */
  gymBest: Record<string, number>;
}

export const DEFAULT_PREFS: Prefs = { sounds: true, naming: 'both', testMode: false, revealAnswer: true, fingering: false, lastLesson: null, hideKeyboard: false, scoreLayout: 'page', counts: false, instant: false, practiceFirst: true, gymBest: {} };

function loadDevice(): Device {
  const defaults: Device = { latencyMs: 0, calibrated: false, pianoOut: true };
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return defaults;
    const { latencyMs, calibrated, pianoOut } = JSON.parse(raw);
    return { latencyMs: latencyMs ?? 0, calibrated: calibrated ?? false, pianoOut: pianoOut ?? true };
  } catch {
    return defaults;
  }
}

/** Preferencias que había en este navegador antes de los perfiles (para el primer perfil). */
export function legacyPrefs(): Partial<Prefs> | null {
  try {
    const raw = localStorage.getItem(DEVICE_KEY);
    if (!raw) return null;
    const { sounds, naming, testMode, revealAnswer } = JSON.parse(raw);
    if (naming === undefined && sounds === undefined) return null;
    return { sounds, naming, testMode, revealAnswer };
  } catch {
    return null;
  }
}

class Settings {
  #d = $state(loadDevice());
  #p = $state<Prefs>({ ...DEFAULT_PREFS });
  #savePrefs: ((p: Prefs) => void) | null = null;

  constructor() {
    setNaming(this.#p.naming);
  }

  /** Carga las preferencias del perfil elegido; `save` las guarda cuando cambian. */
  usePrefs(prefs: Partial<Prefs>, save: ((p: Prefs) => void) | null) {
    this.#p = { ...DEFAULT_PREFS, ...prefs };
    this.#savePrefs = save;
    setNaming(this.#p.naming);
  }

  get naming() {
    return this.#p.naming;
  }
  set naming(v: Naming) {
    this.#p.naming = v;
    setNaming(v);
    this.#save();
  }

  get testMode() {
    return this.#p.testMode;
  }
  set testMode(v: boolean) {
    this.#p.testMode = v;
    this.#save();
  }

  get revealAnswer() {
    return this.#p.revealAnswer;
  }
  set revealAnswer(v: boolean) {
    this.#p.revealAnswer = v;
    this.#save();
  }

  get fingering() {
    return this.#p.fingering;
  }
  set fingering(v: boolean) {
    this.#p.fingering = v;
    this.#save();
  }

  get scoreView() {
    return this.#p.scoreLayout;
  }
  set scoreView(v: 'line' | 'page') {
    this.#p.scoreLayout = v;
    this.#save();
  }

  get counts() {
    return this.#p.counts;
  }
  set counts(v: boolean) {
    this.#p.counts = v;
    this.#save();
  }
  get gymBest() {
    return this.#p.gymBest ?? {};
  }
  /** Guarda la puntuación si supera el récord; devuelve si es récord nuevo. */
  record(id: string, score: number): boolean {
    const best = this.gymBest[id] ?? 0;
    if (score <= best) return false;
    this.#p.gymBest = { ...this.gymBest, [id]: score };
    this.#save();
    return true;
  }
  get practiceFirst() {
    return this.#p.practiceFirst;
  }
  set practiceFirst(v: boolean) {
    this.#p.practiceFirst = v;
    this.#save();
  }
  get instant() {
    return this.#p.instant;
  }
  set instant(v: boolean) {
    this.#p.instant = v;
    this.#save();
  }

  get hideKeyboard() {
    return this.#p.hideKeyboard;
  }
  set hideKeyboard(v: boolean) {
    this.#p.hideKeyboard = v;
    this.#save();
  }

  get lastLesson() {
    return this.#p.lastLesson;
  }
  set lastLesson(v: string | null) {
    if (this.#p.lastLesson === v) return;
    this.#p.lastLesson = v;
    this.#save();
  }

  get sounds() {
    return this.#p.sounds;
  }
  set sounds(v: boolean) {
    this.#p.sounds = v;
    this.#save();
  }

  get latencyMs() {
    return this.#d.latencyMs;
  }
  get calibrated() {
    return this.#d.calibrated;
  }
  get pianoOut() {
    return this.#d.pianoOut;
  }
  set pianoOut(v: boolean) {
    this.#d.pianoOut = v;
    localStorage.setItem(DEVICE_KEY, JSON.stringify(this.#d));
  }
  setLatency(ms: number) {
    this.#d.latencyMs = Math.round(ms);
    this.#d.calibrated = true;
    localStorage.setItem(DEVICE_KEY, JSON.stringify(this.#d));
  }

  #save() {
    this.#savePrefs?.({ ...this.#p });
  }
}

export const settings = new Settings();
