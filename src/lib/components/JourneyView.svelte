<script lang="ts">
  // Pantalla de inicio: el viaje por las etapas del plan, la etapa elegida y la sesión de hoy.
  import { COURSE, findLesson, type Lesson, type Unit } from '../course.ts';
  import { setMilestone, localDay, frequentMistakes, type Progress } from '../progress.ts';
  import { ERROR_INFO } from '../diagnose.ts';
  import { STAGES, BLOCKS } from '../stages.ts';
  import { access, currentStage, nextLesson, resumeLesson, sessionPlan, stageProgress, unitDone, unitsOf } from '../journey.ts';
  import { settings } from '../settings.svelte.ts';

  interface Props {
    progress: Progress;
    /** Etapa y unidad elegidas; se conservan al volver de una lección. */
    stage: number | null;
    unit: string | null;
    onstart: (lesson: Lesson) => void;
    onprogress: (p: Progress) => void;
  }

  let { progress, stage = $bindable(), unit = $bindable(), onstart, onprogress }: Props = $props();

  const KIND_ICON: Record<Lesson['type'], string> = {
    keys: '♯',
    notes: '♪',
    rhythm: '♩',
    scale: '⇵',
    ear: '👂',
    pair: '↕',
    melody: '♫',
    sight: '♫',
    term: 'ƒ',
    analysis: 'IV',
    piece: '𝄞',
    pedal: 'Ped.',
  };

  const a = $derived(access(progress, settings.testMode));
  const next = $derived(nextLesson(a));
  const here = $derived(currentStage(a));
  const shownStage = $derived(stage ?? here);
  const units = $derived(unitsOf(shownStage));
  const shownUnit = $derived.by((): Unit | null => {
    const chosen = units.find((u) => u.id === unit);
    if (chosen) return chosen;
    // Por defecto, la unidad de la siguiente lección, o la primera sin terminar.
    return (
      units.find((u) => next && u.lessons.includes(next)) ??
      units.find((u) => unitDone(u, a) < u.lessons.length) ??
      units[0] ??
      null
    );
  });
  const plan = $derived(sessionPlan(progress, a, localDay()));
  // «Continuar»: donde lo dejaste, sin tener que buscarlo.
  const resume = $derived(resumeLesson(settings.lastLesson, a));
  const resumeUnit = $derived(resume ? COURSE.find((u) => u.lessons.includes(resume.lesson))! : null);
  const lastTitle = $derived(settings.lastLesson ? findLesson(settings.lastLesson)?.title : undefined);
  const stageInfo = $derived(STAGES[shownStage]);
  // Errores que se repiten (3 o más en dos semanas), con su lección para trabajarlos.
  const frequent = $derived(
    frequentMistakes(progress)
      .filter((m) => m.count >= 3 && m.kind in ERROR_INFO)
      .slice(0, 3)
      .map((m) => {
        const info = ERROR_INFO[m.kind as keyof typeof ERROR_INFO];
        return { ...m, ...info, target: findLesson(info.lesson) };
      }),
  );

  function stars(lesson: Lesson): number {
    const acc = progress.lessons[lesson.id]?.bestAccuracy;
    if (acc === undefined) return 0;
    return acc >= 0.95 ? 3 : acc >= 0.8 ? 2 : 1;
  }

  /** Por qué está cerrada una lección: la anterior de su unidad, o las unidades que se piden antes. */
  function lockReason(u: Unit, lesson: Lesson): string {
    const i = u.lessons.indexOf(lesson);
    const unitOpen = u.lessons.some((l) => a.open(l));
    if (unitOpen && i > 0) return `Después de «${u.lessons[i - 1].title}»`;
    const missing = (u.requires ?? []).map((id) => COURSE.find((x) => x.id === id)!).filter((r) => unitDone(r, a) < r.lessons.length);
    return missing.length ? `Primero: ${missing.map((r) => r.title).join(' y ')}` : 'Bloqueada';
  }

  function pickStage(n: number) {
    stage = n === here ? null : n;
    unit = null;
  }

  function toggleMilestone(id: string, done: boolean) {
    onprogress(setMilestone(progress, id, done));
  }

  const blockName = (id: string) => BLOCKS.find((b) => b.id === id)!;
</script>

<div class="journey">
  {#if resume && resumeUnit}
    <section class="resume" aria-label="Continuar">
      <div class="resume-text">
        <small>
          {#if resume.kind === 'again'}Donde lo dejaste{:else if resume.kind === 'after'}Después de «{lastTitle}»{:else}Lo siguiente del camino{/if}
        </small>
        <strong>{resume.lesson.title}</strong>
        <small>{resumeUnit.title} · {STAGES[resumeUnit.stage].name}</small>
      </div>
      <button class="primary" onclick={() => onstart(resume.lesson)}>Continuar ▶</button>
    </section>
  {/if}
  <!-- El viaje: las 7 etapas del plan -->
  <nav class="road" aria-label="Etapas">
    <h2>El viaje</h2>
    <ol>
      {#each STAGES as s (s.n)}
        {@const sp = stageProgress(s.n, a)}
        {@const done = sp.total > 0 && sp.done === sp.total}
        <li>
          <button
            class="stop"
            class:current={s.n === here}
            class:selected={s.n === shownStage}
            class:done
            onclick={() => pickStage(s.n)}
            aria-current={s.n === shownStage ? 'step' : undefined}
          >
            <span class="dot">{done ? '✓' : s.n}</span>
            <span class="label">
              <strong>{s.name}</strong>
              <small>
                {#if sp.total}{sp.done}/{sp.total} lecciones{:else}Próximamente{/if}
                {#if s.n === here}· estás aquí{/if}
              </small>
            </span>
          </button>
        </li>
      {/each}
    </ol>
  </nav>

  <!-- La etapa elegida -->
  <section class="stage" aria-label="Etapa {shownStage}">
    <header class="stage-head">
      <span class="eyebrow">Etapa {stageInfo.n} · {stageInfo.level}</span>
      <h2>{stageInfo.name}</h2>
      <p class="goal">{stageInfo.goal}</p>
    </header>

    {#if units.length}
      <div class="units" role="tablist">
        {#each units as u (u.id)}
          {@const d = unitDone(u, a)}
          {@const open = u.lessons.some((l) => a.open(l))}
          <button
            class="unit-card"
            class:selected={shownUnit?.id === u.id}
            class:locked={!open}
            role="tab"
            aria-selected={shownUnit?.id === u.id}
            onclick={() => (unit = u.id)}
          >
            <strong>{u.title}</strong>
            {#if u.optional}<small class="optional">Opcional</small>{/if}
            <span class="bar"><span style:width="{(d / u.lessons.length) * 100}%"></span></span>
            <small>{open ? `${d}/${u.lessons.length}` : `🔒 ${lockReason(u, u.lessons[0])}`}</small>
          </button>
        {/each}
      </div>

      {#if shownUnit}
        <p class="unit-desc">{shownUnit.description}</p>
        <ol class="lessons">
          {#each shownUnit.lessons as lesson (lesson.id)}
            {@const open = a.open(lesson)}
            {@const done = a.completed(lesson.id)}
            <li>
              <button
                class="lesson"
                class:done
                class:next={lesson.id === next?.id}
                disabled={!open}
                onclick={() => onstart(lesson)}
              >
                <span class="icon">{open ? KIND_ICON[lesson.type] : '🔒'}</span>
                <span class="text">
                  <strong>{lesson.title}</strong>
                  <small>{lesson.description}</small>
                  {#if !open}<em>{lockReason(shownUnit, lesson)}</em>{/if}
                </span>
                {#if done}
                  <span class="stars" aria-label="{stars(lesson)} estrellas"
                    >{'★'.repeat(stars(lesson))}<span class="off">{'★'.repeat(3 - stars(lesson))}</span></span
                  >
                {:else if lesson.id === next?.id}
                  <span class="tag">Siguiente</span>
                {/if}
              </button>
            </li>
          {/each}
        </ol>
      {/if}
    {:else}
      <div class="soon">
        <p>Esta etapa todavía no tiene lecciones en la app. Es lo que viene en tu plan.</p>
      </div>
    {/if}

    {#if stageInfo.repertoire.length}
      <div class="repertoire">
        <h3>Lo que vas a tocar</h3>
        <ul>
          {#each stageInfo.repertoire as r (r)}<li>{r}</li>{/each}
        </ul>
      </div>
    {/if}
  </section>

  <!-- La sesión de hoy y las metas de la etapa -->
  <aside class="side">
    <section class="session">
      <h2>Sesión de hoy</h2>
      <p class="hint">
        Cada día, un poco de cada cosa y en este orden. ▶ abre la lección que toca en ese bloque; ✓ = hecho hoy.
      </p>
      <ul>
        {#each plan as item (item.block)}
          {@const b = blockName(item.block)}
          <li>
            <div class="block-head">
              <span class="check" class:on={item.doneToday} aria-label={item.doneToday ? 'Hecho hoy' : 'Pendiente'}
                >{item.doneToday ? '✓' : ''}</span
              >
              <strong>{b.name}</strong>
            </div>
            {#if item.lesson && item.kind !== 'locked'}
              <button class="go" onclick={() => onstart(item.lesson!)}>
                <span>{item.kind === 'review' ? 'Repaso: ' : ''}{item.lesson.title}</span>
                <span aria-hidden="true">▶</span>
              </button>
            {:else if item.lesson}
              <small class="later">🔒 Empieza con la unidad «{COURSE.find((u) => u.lessons.includes(item.lesson!))!.title}», que aún está cerrada</small>
            {:else}
              <small class="later">{b.hint}</small>
            {/if}
          </li>
        {/each}
      </ul>
    </section>

    {#if frequent.length}
      <section class="mistakes">
        <h2>Tus errores frecuentes</h2>
        <p class="hint">De las últimas dos semanas. Trabájalos con su lección.</p>
        <ul>
          {#each frequent as m (m.kind)}
            <li>
              <div class="block-head"><strong>{m.label}</strong><span class="share">{m.count}×</span></div>
              <small>{m.advice}</small>
              {#if m.target && a.open(m.target)}
                <button class="go" onclick={() => onstart(m.target!)}>
                  <span>Practicar: {m.target.title}</span><span aria-hidden="true">▶</span>
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <details class="howto">
      <summary>¿Qué son 🔥, ⭐ y las estrellas?</summary>
      <p>🔥 <strong>Racha</strong>: días seguidos en los que has practicado.</p>
      <p>
        ⭐ <strong>XP</strong>: puntos por lección terminada: 5, más 1 por cada acierto al primer intento y 5 extra si
        no fallas ninguna. La <strong>meta diaria</strong> es {progress.dailyGoal} XP: una o dos lecciones.
      </p>
      <p>
        Las <strong>estrellas</strong> de cada lección (1 a 3) dicen tu mejor resultado: 3 con un 95 % de aciertos al
        primer intento, 2 con un 80 %. Repetir una lección siempre ayuda: la app pregunta más lo que menos dominas.
      </p>
    </details>

    {#if stageInfo.milestones.length}
      <section class="milestones">
        <h2>Para pasar de etapa</h2>
        <p class="hint">
          Lo que en una clase comprobaría tu profesor. La app no puede juzgarlo todo (la musicalidad, la memoria a
          largo plazo), así que márcalas tú cuando las consigas.
        </p>
        {#each stageInfo.milestones as m (m.id)}
          <label class="milestone">
            <input
              type="checkbox"
              checked={!!progress.milestones[m.id]}
              onchange={(e) => toggleMilestone(m.id, e.currentTarget.checked)}
            />
            <span>{m.text}</span>
          </label>
        {/each}
      </section>
    {/if}
  </aside>
</div>

<style>
  .howto {
    background: white;
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 0.8rem 1rem;
    font-size: 0.9rem;
    color: var(--ink-soft, var(--ink));
  }
  .howto summary {
    cursor: pointer;
    font-weight: 600;
  }
  .howto p {
    margin: 0.5rem 0 0;
  }
  .journey {
    display: grid;
    grid-template-columns: 230px minmax(0, 1fr) 300px;
    gap: 1.25rem;
    align-items: start;
  }
  .resume {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.9rem 1.25rem;
    border-radius: 16px;
    background: var(--ink);
    color: white;
  }
  .resume-text {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    min-width: 0;
  }
  .resume-text strong {
    font-size: 1.2rem;
  }
  .resume-text small {
    color: #c9cfdd;
  }
  .resume-text small:first-child {
    color: var(--accent);
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.75rem;
  }
  .resume button {
    flex-shrink: 0;
  }
  h2 {
    margin: 0;
  }
  .hint {
    margin: 0.2rem 0 0.75rem;
    color: var(--muted);
    font-size: 0.85rem;
  }

  /* --- El viaje --- */
  .road {
    background: var(--ink);
    color: white;
    border-radius: 16px;
    padding: 1rem 0.75rem;
    position: sticky;
    top: 1rem;
  }
  .road h2 {
    font-size: 0.8rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--accent);
    padding: 0 0.5rem 0.5rem;
  }
  .road ol {
    list-style: none;
    margin: 0;
    padding: 0;
    position: relative;
  }
  /* La línea del camino que une las paradas. */
  .road ol::before {
    content: '';
    position: absolute;
    left: 27px;
    top: 24px;
    bottom: 24px;
    width: 3px;
    background: rgba(255, 255, 255, 0.18);
  }
  .stop {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.45rem 0.5rem;
    min-height: 52px;
    border-radius: 12px;
    cursor: pointer;
    position: relative;
  }
  .stop:hover,
  .stop:focus-visible {
    background: rgba(255, 255, 255, 0.08);
  }
  .stop.selected {
    background: rgba(255, 255, 255, 0.14);
  }
  .dot {
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-weight: 800;
    background: #2c3a5c;
    color: rgba(255, 255, 255, 0.7);
    border: 2px solid rgba(255, 255, 255, 0.25);
    z-index: 1;
  }
  .stop.done .dot {
    background: var(--good);
    border-color: var(--good);
    color: white;
  }
  .stop.current .dot {
    background: var(--accent);
    border-color: #ffd28a;
    color: var(--ink);
    box-shadow: 0 0 0 4px rgba(242, 169, 59, 0.3);
  }
  .label {
    display: flex;
    flex-direction: column;
    line-height: 1.2;
  }
  .label small {
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.75rem;
  }

  /* --- Etapa --- */
  .stage {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-width: 0;
  }
  .stage-head .eyebrow {
    color: var(--accent-dark);
    font-weight: 700;
    font-size: 0.8rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .stage-head h2 {
    font-size: 2rem;
  }
  .goal {
    margin: 0.25rem 0 0;
    font-size: 1.1rem;
    color: var(--ink);
    font-style: italic;
  }
  .units {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 0.6rem;
  }
  .unit-card {
    all: unset;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 0.75rem;
    min-height: 84px;
    background: white;
    border: 2px solid var(--line);
    border-radius: 14px;
    cursor: pointer;
  }
  .unit-card.selected {
    border-color: var(--accent);
    box-shadow: 0 3px 0 var(--accent-dark);
  }
  .unit-card.locked {
    opacity: 0.6;
  }
  .unit-card small {
    color: var(--muted);
  }
  .unit-card .optional {
    align-self: flex-start;
    padding: 0 0.4rem;
    border: 1px solid var(--line);
    border-radius: 6px;
  }
  .bar {
    height: 6px;
    border-radius: 3px;
    background: var(--line);
    overflow: hidden;
  }
  .bar span {
    display: block;
    height: 100%;
    background: var(--good);
  }
  .unit-desc {
    margin: 0;
    color: var(--muted);
  }
  .lessons {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 0.6rem;
  }
  .lesson {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: flex-start;
    gap: 0.7rem;
    padding: 0.8rem;
    min-height: 88px;
    background: white;
    border: 2px solid var(--line);
    border-radius: 14px;
    cursor: pointer;
  }
  .lesson:hover:not(:disabled),
  .lesson:focus-visible {
    border-color: var(--accent);
  }
  .lesson:disabled {
    cursor: default;
    background: transparent;
    border-style: dashed;
  }
  .lesson.next {
    border-color: var(--accent);
    box-shadow: 0 3px 0 var(--accent-dark);
  }
  .icon {
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    display: grid;
    place-items: center;
    font-size: 1.3rem;
    background: var(--bg);
  }
  .lesson.done .icon {
    background: var(--good-soft);
  }
  .lesson.next .icon {
    background: var(--accent);
  }
  .text {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    flex: 1;
    min-width: 0;
  }
  .text small {
    color: var(--muted);
    font-size: 0.82rem;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .text em {
    font-size: 0.78rem;
    color: var(--accent-dark);
    font-style: normal;
  }
  .stars {
    color: var(--accent);
    white-space: nowrap;
  }
  .stars .off {
    color: var(--line);
  }
  .tag {
    background: var(--accent);
    color: var(--ink);
    font-size: 0.72rem;
    font-weight: 800;
    padding: 0.1rem 0.45rem;
    border-radius: 6px;
    white-space: nowrap;
  }
  .soon {
    background: white;
    border: 2px dashed var(--line);
    border-radius: 14px;
    padding: 1rem;
    color: var(--muted);
  }
  .soon p {
    margin: 0;
  }
  .repertoire h3 {
    margin: 0 0 0.3rem;
    font-size: 0.95rem;
  }
  .repertoire ul {
    margin: 0;
    padding-left: 1.1rem;
    color: var(--muted);
  }

  /* --- Lateral --- */
  .side {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    position: sticky;
    top: 1rem;
  }
  .mistakes ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.75rem;
  }
  .mistakes small {
    color: var(--muted);
  }
  .session,
  .mistakes,
  .milestones {
    background: white;
    border: 1px solid var(--line);
    border-radius: 16px;
    padding: 1rem;
  }
  .session h2,
  .mistakes h2,
  .milestones h2 {
    font-size: 1.1rem;
  }
  .session ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 0.75rem;
  }
  .block-head {
    display: flex;
    align-items: center;
    gap: 0.45rem;
  }
  .share {
    margin-left: auto;
    color: var(--muted);
    font-size: 0.8rem;
  }
  .check {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 2px solid var(--line);
    display: grid;
    place-items: center;
    font-size: 0.7rem;
    color: white;
  }
  .check.on {
    background: var(--good);
    border-color: var(--good);
  }
  .go {
    all: unset;
    box-sizing: border-box;
    margin-top: 0.3rem;
    width: 100%;
    min-height: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-radius: 10px;
    background: var(--bg);
    cursor: pointer;
    font-size: 0.9rem;
  }
  .go:hover,
  .go:focus-visible {
    background: #ffe7c2;
  }
  .later {
    display: block;
    margin-top: 0.3rem;
    color: var(--muted);
  }
  .milestone {
    display: flex;
    gap: 0.6rem;
    align-items: flex-start;
    padding: 0.4rem 0;
    min-height: 44px;
    cursor: pointer;
    font-size: 0.9rem;
  }
  .milestone input {
    width: 22px;
    height: 22px;
    accent-color: var(--good);
    flex: none;
  }

  /* Pantallas estrechas: el viaje arriba en horizontal y la sesión debajo. */
  @media (max-width: 1100px) {
    .journey {
      grid-template-columns: minmax(0, 1fr);
    }
    .road,
    .side {
      position: static;
    }
    .road ol {
      display: flex;
      overflow-x: auto;
      gap: 0.25rem;
    }
    .road ol::before {
      display: none;
    }
    .stop {
      width: auto;
      white-space: nowrap;
    }
  }
</style>
