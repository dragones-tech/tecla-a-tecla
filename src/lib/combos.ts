// Combos de dedos (técnica), transcritos de ejercicios de dominio público con su digitación impresa.
// Cada uno indica su fuente; no se inventan patrones ni digitaciones.
import type { Combo } from './technique.ts';

export const COMBOS: Combo[] = [];

export const getCombo = (id: string) => COMBOS.find((c) => c.id === id);
