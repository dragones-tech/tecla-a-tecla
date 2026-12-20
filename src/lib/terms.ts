// Signos y términos de las partituras, con su significado estándar.

export interface Term {
  id: string;
  /** Cómo se ve en la partitura. */
  symbol: string;
  /** Cómo dibujarlo: texto de dinámica (cursiva negrita), horquilla, signo de compás o palabra. */
  display: 'dynamic' | 'hairpin-cresc' | 'hairpin-dim' | 'time' | 'word';
  /** Nombre (normalmente en italiano). */
  name: string;
  meaning: string;
}

export const TERMS: Record<string, Term> = Object.fromEntries(
  (
    [
      { id: 'pp', symbol: 'pp', display: 'dynamic', name: 'pianissimo', meaning: 'Muy suave' },
      { id: 'p', symbol: 'p', display: 'dynamic', name: 'piano', meaning: 'Suave' },
      { id: 'mp', symbol: 'mp', display: 'dynamic', name: 'mezzo piano', meaning: 'Medio suave' },
      { id: 'mf', symbol: 'mf', display: 'dynamic', name: 'mezzo forte', meaning: 'Medio fuerte' },
      { id: 'f', symbol: 'f', display: 'dynamic', name: 'forte', meaning: 'Fuerte' },
      { id: 'ff', symbol: 'ff', display: 'dynamic', name: 'fortissimo', meaning: 'Muy fuerte' },
      { id: 'cresc', symbol: '<', display: 'hairpin-cresc', name: 'crescendo', meaning: 'Ir aumentando el volumen' },
      { id: 'dim', symbol: '>', display: 'hairpin-dim', name: 'diminuendo', meaning: 'Ir disminuyendo el volumen' },
      { id: 'C', symbol: 'C', display: 'time', name: 'compasillo', meaning: 'Compás de 4/4' },
      { id: 'sostenuto', symbol: 'sostenuto', display: 'word', name: 'sostenuto', meaning: 'Sostenido, con las notas bien mantenidas' },
      { id: 'legato', symbol: 'legato', display: 'word', name: 'legato', meaning: 'Ligado, sin cortes entre notas' },
      { id: 'staccato', symbol: 'staccato', display: 'word', name: 'staccato', meaning: 'Picado, notas cortas y separadas' },
      { id: 'rit', symbol: 'rit.', display: 'word', name: 'ritardando', meaning: 'Ir más despacio poco a poco' },
      { id: 'a-tempo', symbol: 'a tempo', display: 'word', name: 'a tempo', meaning: 'Volver a la velocidad anterior' },
      { id: 'adagio', symbol: 'Adagio', display: 'word', name: 'adagio', meaning: 'Lento' },
      { id: 'andante', symbol: 'Andante', display: 'word', name: 'andante', meaning: 'Al paso, tranquilo' },
      { id: 'moderato', symbol: 'Moderato', display: 'word', name: 'moderato', meaning: 'Moderado' },
      { id: 'allegro', symbol: 'Allegro', display: 'word', name: 'allegro', meaning: 'Rápido y alegre' },
      // Etapa 3: los que aparecen en Burgmüller, Schumann y Chaikovski.
      { id: 'andantino', symbol: 'Andantino', display: 'word', name: 'andantino', meaning: 'Algo más ligero que andante' },
      { id: 'largo', symbol: 'Largo', display: 'word', name: 'largo', meaning: 'Muy lento y amplio' },
      { id: 'allegretto', symbol: 'Allegretto', display: 'word', name: 'allegretto', meaning: 'Algo rápido, menos que allegro' },
      { id: 'vivace', symbol: 'vivace', display: 'word', name: 'vivace', meaning: 'Vivo, rápido y animado' },
      { id: 'grazioso', symbol: 'grazioso', display: 'word', name: 'grazioso', meaning: 'Con gracia' },
      { id: 'leggiero', symbol: 'leggiero', display: 'word', name: 'leggiero', meaning: 'Ligero, sin peso' },
      { id: 'dolce', symbol: 'dolce', display: 'word', name: 'dolce', meaning: 'Dulce' },
      { id: 'cantabile', symbol: 'cantabile', display: 'word', name: 'cantabile', meaning: 'Cantando, la melodía bien unida' },
      { id: 'espressivo', symbol: 'espressivo', display: 'word', name: 'espressivo', meaning: 'Con expresión' },
      { id: 'scherzando', symbol: 'scherzando', display: 'word', name: 'scherzando', meaning: 'Juguetón, ligero' },
      { id: 'rall', symbol: 'rall.', display: 'word', name: 'rallentando', meaning: 'Ir más despacio poco a poco (como rit.)' },
      { id: 'dc-fine', symbol: 'D.C. al Fine', display: 'word', name: 'da capo al fine', meaning: 'Volver al principio y terminar donde pone Fine' },
      // Etapa 4: Burgmüller 12–18.
      { id: 'allegro-moderato', symbol: 'Allegro moderato', display: 'word', name: 'allegro moderato', meaning: 'Rápido, pero sin exagerar' },
      { id: 'allegro-agitato', symbol: 'Allegro agitato', display: 'word', name: 'allegro agitato', meaning: 'Rápido e inquieto, agitado' },
      { id: 'molto-agitato', symbol: 'Allegro molto agitato', display: 'word', name: 'allegro molto agitato', meaning: 'Rápido y muy agitado' },
      { id: 'tempo-di-valse', symbol: 'Tempo di Valse', display: 'word', name: 'tempo di valse', meaning: 'A tiempo de vals: un pulso fuerte por compás' },
      { id: 'binaria', symbol: 'A B', display: 'word', name: 'forma binaria', meaning: 'Dos partes distintas, cada una suele repetirse' },
      { id: 'ternaria', symbol: 'A B A', display: 'word', name: 'forma ternaria', meaning: 'Una parte, otra distinta y vuelta a la primera' },
    ] satisfies Term[]
  ).map((t) => [t.id, t]),
);
