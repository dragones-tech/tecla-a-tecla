// Las etapas del plan (plan-aprender-piano.md): el hilo de la historia. La 6 es opcional.
// Objetivos, metas y repertorio copiados del plan.

export interface Stage {
  n: number;
  name: string;
  /** Nivel aproximado. */
  level: string;
  goal: string;
  /** "Para pasar a la siguiente etapa": se marcan a mano (autoevaluación, como en el plan). */
  milestones: { id: string; text: string }[];
  /** Lo que vas a tocar en esta etapa. */
  repertoire: string[];
}

export const STAGES: Stage[] = [
  {
    n: 0,
    name: 'Preparación',
    level: '1–2 semanas',
    goal: 'Dejar listo el instrumento, la postura y el conocimiento del teclado.',
    milestones: [{ id: 's0-notas', text: 'Encuentro cualquier nota en el teclado en menos de 3 segundos.' }],
    repertoire: [],
  },
  {
    n: 1,
    name: 'Fundamentos',
    level: '≈ RCM preparatorio',
    goal: 'Leer en las dos claves y tocar tu primera canción con la melodía en la derecha y un acorde en la izquierda.',
    milestones: [
      { id: 's1-manos', text: 'Toco con las dos manos una pieza sencilla, sin parar y leyendo.' },
      { id: 's1-claves', text: 'Nombro las notas de ambas claves sin trucos de memoria.' },
      { id: 's1-acompano', text: 'Acompaño una melodía conocida con C y G7.' },
    ],
    repertoire: ['Melodías tradicionales: Oda a la alegría, Au clair de la lune, Estrellita…'],
  },
  {
    n: 2,
    name: 'Principiante',
    level: '≈ RCM 1–2',
    goal: 'Acompañar canciones en tres tonalidades con los acordes principales y tocar tus primeras piezas barrocas.',
    milestones: [
      { id: 's2-escalas', text: 'Toco escalas mayores con las dos manos a 2 octavas.' },
      { id: 's2-cifrado', text: 'Acompaño con I, IV y V7 una canción que no había tocado, leyendo el cifrado.' },
      { id: 's2-minuetos', text: 'Toco los Minuetos en Sol con musicalidad.' },
    ],
    repertoire: [
      'Cuaderno de Ana Magdalena Bach: Minueto en Sol mayor, Minueto en Sol menor y Musette en Re',
      'Türk, Piezas para principiantes',
      'Canciones tradicionales con cifrado',
    ],
  },
  {
    n: 3,
    name: 'Elemental',
    level: '≈ RCM 3–4',
    goal: 'Acompañar canciones en mayor y en menor con distintos patrones y con pedal, y tocar piezas románticas fáciles con expresión.',
    milestones: [
      { id: 's3-burgmuller', text: 'He tocado unos 10 estudios de Burgmüller Op. 100.' },
      { id: 's3-acompano', text: 'Acompaño una canción en menor con un patrón de vals o de acordes quebrados, con pedal.' },
      { id: 's3-transporto', text: 'Transporto una canción sencilla a otra tonalidad.' },
      { id: 's3-lectura', text: 'Leo a primera vista piezas de nivel 1 sin parar.' },
    ],
    repertoire: [
      'Burgmüller, 25 estudios Op. 100',
      'Schumann, Álbum para la juventud Op. 68',
      'Chaikovski, Álbum para la juventud Op. 39',
      'Clementi, Sonatina Op. 36 n.º 1 (primer movimiento)',
    ],
  },
  {
    n: 4,
    name: 'Intermedio bajo',
    level: '≈ RCM 5–6',
    goal: 'Acompañar con las dos manos cualquier canción desde el cifrado y tocar una sonatina y un preludio de Bach.',
    milestones: [
      { id: 's4-dos-manos', text: 'Acompaño con las dos manos una canción nueva, leyendo el cifrado, sin parar y a tempo.' },
      { id: 's4-sonatina', text: 'Toco completa una sonatina o un preludio de Bach con limpieza.' },
    ],
    repertoire: [
      'Bach, Pequeño preludio BWV 939 y Preludio BWV 999',
      'Clementi, Sonatinas Op. 36; Kuhlau, Sonatina Op. 20 n.º 1',
      'Chopin, Vals en la menor; Grieg, Arietta',
    ],
  },
  {
    n: 5,
    name: 'Autonomía',
    level: '≈ RCM 7–8',
    goal: 'Aprender tú solo las piezas y canciones que quieras, desde la partitura: tu biblioteca propia.',
    milestones: [
      { id: 's5-sola', text: 'Aprendí por mi cuenta, desde la partitura, una pieza que elegí yo.' },
      { id: 's5-canciones', text: 'Acompaño canciones de una partitura para piano y voz o de una partitura con cifrado.' },
    ],
    repertoire: [
      'Beethoven, Para Elisa',
      'Bach, Invenciones n.º 1, 4 y 8',
      'Chopin, Preludio en Mi menor Op. 28 n.º 4',
      'Beethoven, Sonata Op. 49 n.º 2',
      'Satie, Gymnopédie n.º 1',
      'Canciones para piano y voz: Brahms, Canción de cuna; Schubert, Heidenröslein',
    ],
  },
  {
    n: 6,
    name: 'Para seguir',
    level: 'Opcional',
    goal: 'Si el piano te enamoró: el repertorio clásico grande o el piano popular por estilos, a tu elección.',
    milestones: [],
    repertoire: [
      'Piano popular: balada, bolero, bossa nova y blues; voicings con tensiones',
      'Mozart, Sonata K. 545',
      'Chopin, Nocturno Op. 9 n.º 2',
      'Bach, Sinfonías a 3 voces n.º 1 y 2',
      'Debussy, Arabesque n.º 1',
    ],
  },
];

/** Los bloques de la sesión, en el orden del plan («Cómo es una sesión de práctica»). */
export const BLOCKS = [
  { id: 'tecnica', name: 'Calentamiento', hint: 'Una escala o un patrón, 3–5 minutos' },
  { id: 'lectura', name: 'Algo nuevo para leer', hint: 'Más fácil que tu nivel, sin detenerte' },
  { id: 'canciones', name: 'Una canción', hint: 'Melodía y acordes con cifrado' },
  { id: 'repertorio', name: 'Tu pieza', hint: 'La pieza que estás aprendiendo' },
  { id: 'teoria', name: 'Oído y teoría', hint: 'Un juego corto' },
] as const;
