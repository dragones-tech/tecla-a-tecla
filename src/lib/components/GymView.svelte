<script lang="ts">
  // Gimnasio: practicar cuando quieras, fuera del curso y sin presión. Lectura rápida, canciones por imitación y
  // las piezas que ya superaste.
  import { COURSE, type Lesson } from '../course.ts';
  import { getPiece } from '../pieces.ts';
  import { FINGER_DRILLS, GYM_SONGS, READING_DRILLS, type GymSong, type ReadingDrill } from '../gym.ts';
  import type { Progress } from '../progress.ts';
  import { settings } from '../settings.svelte.ts';
  import { COMBOS } from '../combos.ts';
  import type { Combo } from '../technique.ts';
  import { access, currentStage } from '../journey.ts';

  interface Props {
    progress: Progress;
    ondrill: (d: ReadingDrill) => void;
    onsong: (s: GymSong) => void;
    onpiece: (ref: string) => void;
    /** Con mix: la mezcla de combos dominados (se encadenan al azar). */
    oncombo: (c: Combo, mix?: Combo[]) => void;
    /** Tocar libre: lo que tocas se escribe en el pentagrama. */
    onfree: () => void;
    onexit: () => void;
  }

  let { progress, ondrill, onsong, onpiece, oncombo, onfree, onexit }: Props = $props();

  /**
   * Un combo «ya llegó» en el curso si está abierta alguna lección que lo usa de calentamiento (o, si ninguna lo usa,
   * si su etapa ya llegó). Recomendado: el primero que ya llegó y aún no se domina.
   */
  const acc = $derived(access(progress, settings.testMode));
  const stageNow = $derived(currentStage(acc));
  const lessonsOf = new Map<string, Lesson[]>();
  for (const u of COURSE) for (const l of u.lessons) for (const id of l.warmup ?? []) lessonsOf.set(id, [...(lessonsOf.get(id) ?? []), l]);
  const reached = (c: Combo) => (lessonsOf.has(c.id) ? lessonsOf.get(c.id)!.some((l) => acc.open(l)) : c.stage <= stageNow);
  /** Dominados: con dominio alto o con récord en el gimnasio. */
  const mastered = $derived(COMBOS.filter((c) => (progress.mastery[`combo:${c.id}`] ?? 0) >= 0.8 || settings.gymBest[`combo:${c.id}`]));
  const recommended = $derived(COMBOS.find((c) => reached(c) && (progress.mastery[`combo:${c.id}`] ?? 0) < 0.8)?.id ?? null);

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

  <div class="cards">
    <button class="card" onclick={onfree}>
      <strong>🎹 Tocar libre</strong>
      <small>Lo que tocas se escribe en el pentagrama</small>
    </button>
  </div>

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

  {#if COMBOS.length}
    <h3>Combos</h3>
    <p class="why">Patrones de cinco dedos de los métodos clásicos. Cópialos y, con metrónomo, tres veces limpias seguidas suben el tempo.</p>
    <div class="cards">
      <button
        class="card"
        disabled={mastered.length < 2}
        onclick={() => oncombo(mastered[Math.floor(Math.random() * mastered.length)], mastered)}
      >
        <strong>🎲 Mezcla</strong>
        <small>{mastered.length < 2 ? 'Domina al menos dos combos y se abre' : `Los ${mastered.length} que ya dominas, al azar`}</small>
      </button>
      {#each COMBOS as c (c.id)}
        <button class="card" class:rec={c.id === recommended} onclick={() => oncombo(c)}>
          {#if c.id === recommended}<span class="tag">Recomendado ahora</span>{:else if !reached(c)}<span class="tag soft">Aún no llega en el curso: juega igual</span>{/if}
          <strong>{c.title}</strong>
          <small>{c.hands === 'both' ? 'Las dos manos' : c.hands === 'right' ? 'Mano derecha' : 'Mano izquierda'}</small>
          {#if settings.gymBest[`combo:${c.id}`]}<span class="best">Récord: {settings.gymBest[`combo:${c.id}`]} bpm</span>{/if}
        </button>
      {/each}
    </div>
  {/if}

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
  .card.rec {
    border-color: var(--good);
    box-shadow: 0 0 0 2px var(--good) inset;
  }
  .tag {
    font-size: 0.75rem;
    font-weight: 700;
    color: var(--good);
  }
  .tag.soft {
    color: var(--muted);
    font-weight: 500;
  }
  h3 {
    margin: 0.5rem 0 0;
  }
  .best {
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--good);
  }
</style>
