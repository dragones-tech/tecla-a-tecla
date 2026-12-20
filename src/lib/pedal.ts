// Pedal de resonancia «sincopado» (legato pedal), como lo enseñan Faber y Alfred:
// se toca el acorde y DESPUÉS se levanta el pedal y se vuelve a pisar, con el acorde aún sujeto.
// Así el pedal recoge el acorde nuevo sin mezclarlo con el anterior y sin cortar el sonido.

export type PedalPhase =
  /** Esperando el acorde (todas sus notas a la vez). */
  | 'chord'
  /** Acorde tocado: levantar el pedal (desde el 2.º acorde). */
  | 'up'
  /** Pedal arriba: volver a pisar mientras se sujeta el acorde. */
  | 'down'
  | 'done';

export interface PedalState {
  /** Acorde actual (índice). */
  index: number;
  phase: PedalPhase;
  /** Se repite el acorde tras un fallo: no se exige el pedal pisado al tocarlo. */
  retry: boolean;
  mistakes: number;
}

export interface PedalStep {
  state: PedalState;
  /** Mensaje de fallo, si lo hubo en este evento. */
  error?: string;
  /** El acorde quedó bien enlazado. */
  linked?: boolean;
}

export const startPedal = (): PedalState => ({ index: 0, phase: 'chord', retry: false, mistakes: 0 });

const fail = (s: PedalState, error: string): PedalStep => ({
  state: { ...s, phase: 'chord', retry: true, mistakes: s.mistakes + 1 },
  error,
});

/**
 * Avanza con un evento. held: teclas pulsadas ahora (después del evento); pedal: si está pisado (después del evento).
 * chords: notas de cada acorde (o una sola nota).
 */
export function pedalStep(
  s: PedalState,
  chords: number[][],
  ev: { kind: 'note-on' | 'note-off' | 'pedal'; midi?: number },
  held: Set<number>,
  pedal: boolean,
): PedalStep {
  if (s.phase === 'done') return { state: s };
  const chord = chords[s.index];
  const holding = chord.every((m) => held.has(m));
  const first = s.index === 0;
  // «el acorde» o «la nota», según lo que haya que tocar.
  const one = chord.length === 1;
  const it = one ? 'la nota' : 'el acorde';
  const It = one ? 'La nota' : 'El acorde';

  switch (s.phase) {
    case 'chord': {
      if (ev.kind === 'note-on' && ev.midi !== undefined && !chord.includes(ev.midi)) {
        return { state: s, error: one ? 'Esa no es la nota. Mira la tecla marcada.' : 'Esa tecla no es del acorde. Mira las notas marcadas.' };
      }
      // El acorde cuenta al tocar su última nota (no al pisar el pedal con las teclas ya abajo).
      if (!holding || ev.kind !== 'note-on') return { state: s };
      // El acorde ya está sujeto: ¿cómo estaba el pedal?
      if (first && pedal && !s.retry) {
        return fail(s, `Empieza con el pedal arriba: primero ${it}, luego el pedal.`);
      }
      if (!first && !pedal && !s.retry) {
        return fail(
          s,
          `Levantaste el pedal antes de tocar ${it}: el sonido se corta entre los dos. Mantén el pedal pisado hasta tocar ${one ? 'la nota nueva' : 'el acorde nuevo'}, y levántalo justo después.`,
        );
      }
      return { state: { ...s, phase: first || !pedal ? 'down' : 'up' } };
    }
    case 'up': {
      if (ev.kind === 'note-off' && !holding) {
        return fail(s, `Soltaste ${it} sin cambiar el pedal: sigue sonando mezclado con lo anterior. Levanta el pedal justo después de tocar.`);
      }
      if (ev.kind === 'pedal' && !pedal) return { state: { ...s, phase: 'down' } };
      if (ev.kind === 'note-on' && ev.midi !== undefined && !chord.includes(ev.midi)) {
        return fail(s, 'No cambiaste el pedal: lo anterior y lo nuevo suenan mezclados. Toca, levanta y vuelve a pisar.');
      }
      return { state: s };
    }
    case 'down': {
      if (ev.kind === 'note-off' && !holding) {
        return fail(s, `Soltaste ${it} antes de pisar el pedal: el sonido se corta. ${It === 'La nota' ? 'Sujétala' : 'Sujétalo'} hasta que el pie baje.`);
      }
      if (ev.kind === 'pedal' && pedal) {
        const next = s.index + 1;
        return {
          state: { ...s, index: next, phase: next >= chords.length ? 'done' : 'chord', retry: false },
          linked: true,
        };
      }
      return { state: s };
    }
  }
  return { state: s };
}
