<script lang="ts">
  // Gimnasio: practicar cuando quieras, fuera del curso y sin presión. Lectura rápida, canciones por imitación y
  // las piezas que ya superaste.
  import { COURSE } from '../course.ts';
  import { getPiece } from '../pieces.ts';
  import { FINGER_DRILLS, GYM_SONGS, READING_DRILLS, type GymSong, type ReadingDrill } from '../gym.ts';
  import type { Progress } from '../progress.ts';
  import { settings } from '../settings.svelte.ts';

  interface Props {
    progress: Progress;
    ondrill: (d: ReadingDrill) => void;
    onsong: (s: GymSong) => void;
    onpiece: (ref: string) => void;
    onexit: () => void;
  }

  let { progress, ondrill, onsong, onpiece, onexit }: Props = $props();

  /** Piezas de lecciones ya superadas (en modo prueba, todas), sin repetir. */
  const known = $derived.by(() => {
    const seen = new Set<string>();
    const out: { ref: string; title: string }[] = [];
    for (const u of COURSE)
      for (const l of u.lessons) {
        if (l.type !== 'piece' || l.memory) continue;
        if (!settings.testMode && !(progress.lessons[l.id]?.completions ?? 0)) continue;
        for (const ref of l.pieces) {
          const id = ref.split('@')[0].split(':')[0];
          if (seen.has(id)) continue;
          seen.add(id);
          out.push({ ref: id, title: getPiece(id).title });
        }
      }
    return out;
  });
</script>

<section class="gym">
  <header>
    <button class="ghost close" onclick={onexit} aria-label="Volver al curso">←</button>
    <h1>🏋 Gimnasio</h1>
    <p>Para practicar cuando quieras, sin presión: no cuenta para el curso (solo un poco de XP).</p>
  </header>

  <h2>🖐 Dedos</h2>
  <p class="why">Memoria muscular: aprende los «controles» (cada dedo de cada mano) hasta tocarlos sin mirar.</p>
  <div class="cards">
    {#each FINGER_DRILLS as d (d.id)}
      <button class="card" onclick={() => ondrill(d)}>
        <strong>{d.title}</strong>
        <small>{d.detail}</small>
        {#if settings.gymBest[d.id]}<span class="best">Récord: {settings.gymBest[d.id]}</span>{/if}
      </button>
    {/each}
  </div>

  <h2>Calentar la lectura</h2>
  <p class="why">60 segundos para que leer las notas se vuelva automático. Primero exactitud, luego velocidad.</p>
  <div class="cards">
    {#each READING_DRILLS as d (d.id)}
      <button class="card" onclick={() => ondrill(d)}>
        <strong>{d.title}</strong>
        <small>{d.detail}</small>
        {#if settings.gymBest[d.id]}<span class="best">Récord: {settings.gymBest[d.id]}</span>{/if}
      </button>
    {/each}
  </div>

  <h2>Canciones por imitación</h2>
  <p class="why">Escucha una frase y cópiala: el teclado te guía. Para tocar algo bonito ya, sin tener que leerlo.</p>
  <div class="cards">
    {#each GYM_SONGS as s (s.piece)}
      <button class="card" onclick={() => onsong(s)}>
        <strong>{s.title}</strong>
        <small>{s.detail}</small>
        {#if progress.lessons[`gym:song:${s.piece}`]}<span class="best">✓ Tocada {progress.lessons[`gym:song:${s.piece}`].completions} {progress.lessons[`gym:song:${s.piece}`].completions === 1 ? 'vez' : 'veces'}</span>{/if}
      </button>
    {/each}
  </div>

  <h2>Lo que ya sabes</h2>
  {#if known.length}
    <p class="why">Las piezas que ya superaste, para tocarlas a tu ritmo cuando te apetezca.</p>
    <div class="cards">
      {#each known as k (k.ref)}
        <button class="card" onclick={() => onpiece(k.ref)}><strong>{k.title}</strong></button>
      {/each}
    </div>
  {:else}
    <p class="why">Aquí aparecerán las piezas del curso a medida que las superes.</p>
  {/if}
</section>

<style>
  .gym {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  header {
    display: flex;
    align-items: baseline;
    gap: 0.5rem 1rem;
    flex-wrap: wrap;
  }
  header h1 {
    margin: 0;
  }
  header p,
  .why {
    margin: 0;
    color: var(--muted);
  }
  .close {
    font-size: 1.4rem;
  }
  h2 {
    margin: 1rem 0 0;
  }
  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr));
    gap: 0.75rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    padding: 0.9rem 1rem;
    text-align: left;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--card, #fff);
  }
  .card small {
    color: var(--muted);
  }
  .best {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--good);
  }
</style>
