<script lang="ts">
  import { onMount } from 'svelte';
  import type { Lesson } from './lib/course.ts';
  import { applyResult, currentStreak, emptyProgress, localDay, type LessonResult, type Progress } from './lib/progress.ts';
  import { api, type Profile, type ProfileState } from './lib/api.ts';
  import { input, installComputerKeyboard } from './lib/input.svelte.ts';
  import { settings, type Prefs } from './lib/settings.svelte.ts';
  import ProfilePicker from './lib/components/ProfilePicker.svelte';
  import JourneyView from './lib/components/JourneyView.svelte';
  import PianoPanel from './lib/components/PianoPanel.svelte';
  import LessonView from './lib/components/LessonView.svelte';
  import Summary from './lib/components/Summary.svelte';
  import GymView from './lib/components/GymView.svelte';
  import SpeedGame from './lib/components/SpeedGame.svelte';
  import GymSong from './lib/components/GymSong.svelte';
  import FreePlay from './lib/components/FreePlay.svelte';
  import GymShell from './lib/components/GymShell.svelte';
  import PiecePlayer from './lib/components/PiecePlayer.svelte';
  import { getPiece } from './lib/pieces.ts';
  import TechniqueGame from './lib/components/TechniqueGame.svelte';
  import type { Combo } from './lib/technique.ts';
  import { warmupFor, type GymSong as Song, type ReadingDrill } from './lib/gym.ts';

  type View =
    | { name: 'home' }
    | { name: 'lesson'; lesson: Lesson; run: number }
    | { name: 'summary'; lesson: Lesson; result: LessonResult; goalReached: boolean }
    | { name: 'gym' }
    | { name: 'gym-drill'; drill: ReadingDrill; recordId?: string; run: number }
    | { name: 'gym-song'; song: Song; run: number }
    | { name: 'gym-piece'; ref: string; run: number }
    | { name: 'gym-combo'; combo: Combo; run: number; mix?: Combo[] }
    | { name: 'free-play' };

  // Quién practica. Se recuerda solo en esta pestaña: al abrir la app de nuevo se vuelve a elegir,
  // para que nadie sume su práctica al perfil de otro.
  const ACTIVE = 'tecla-a-tecla:active-profile';
  let profile = $state<Profile | null>(null);
  let restoring = $state(!!sessionStorage.getItem(ACTIVE));
  let progress: Progress = $state(emptyProgress());
  let saveError = $state<string | null>(null);
  let view: View = $state({ name: 'home' });

  let prefsTimer: ReturnType<typeof setTimeout> | undefined;
  function usePrefs(id: string, prefs: Record<string, unknown>) {
    settings.usePrefs(prefs as Partial<Prefs>, (p) => {
      clearTimeout(prefsTimer);
      prefsTimer = setTimeout(() => api.savePrefs(id, { ...p }).catch(failed), 300);
    });
  }

  function enter(s: ProfileState) {
    profile = s.profile;
    progress = s.progress;
    usePrefs(s.profile.id, s.prefs);
    sessionStorage.setItem(ACTIVE, s.profile.id);
    saveError = null;
    stage = null;
    unit = null;
    view = { name: 'home' };
  }

  function leave() {
    clearTimeout(prefsTimer);
    settings.usePrefs({}, null);
    sessionStorage.removeItem(ACTIVE);
    profile = null;
    openMenu = null;
  }

  function failed(e: Error) {
    saveError = `No se pudo guardar: ${e.message}`;
  }
  // Al abrir una lección o el resumen se empieza arriba; al volver al camino, donde estabas.
  let pathScroll = 0;
  let lastView = 'home';
  $effect(() => {
    const name = view.name;
    if (name === lastView && name !== 'lesson') return;
    if (lastView === 'home') pathScroll = window.scrollY;
    window.scrollTo(0, name === 'home' ? pathScroll : 0);
    lastView = name;
  });
  let run = 0;
  // Etapa y unidad elegidas en el inicio (null = la actual); se conservan al volver de una lección.
  let stage: number | null = $state(null);
  let unit: string | null = $state(null);
  let openMenu: 'piano' | 'settings' | 'profile' | null = $state(null);

  const pianoState = $derived(
    input.midiStatus === 'ready' && input.devices.length
      ? { cls: 'on', text: input.devices[0] }
      : input.midiStatus === 'unsupported' || input.midiStatus === 'denied'
        ? { cls: 'bad', text: 'Sin MIDI' }
        : { cls: 'off', text: 'Conectar piano' },
  );

  /** Hitos de etapa marcados en el inicio. */
  function updateProgress(p: Progress) {
    if (settings.testMode || !profile) {
      progress = p;
      return;
    }
    const id = profile.id;
    const changed = Object.keys({ ...p.milestones, ...progress.milestones }).filter(
      (k) => !!p.milestones[k] !== !!progress.milestones[k],
    );
    progress = p;
    for (const m of changed)
      api
        .setMilestone(id, m, !!p.milestones[m])
        .then((r) => profile?.id === id && (progress = r.progress))
        .catch(failed);
  }

  const today = $derived(progress.days[localDay()] ?? { xp: 0, lessons: 0 });
  const streak = $derived(currentStreak(progress));
  const goalPct = $derived(Math.min(100, (today.xp / progress.dailyGoal) * 100));

  function start(lesson: Lesson) {
    // Para «Continuar» en la página principal (el modo prueba no cuenta para la historia).
    if (!settings.testMode) settings.lastLesson = lesson.id;
    view = { name: 'lesson', lesson, run: ++run };
  }

  /** Una partida o canción del gimnasio: un poco de XP y el dominio de las notas (no cuenta para el curso). */
  function gymResult(result: LessonResult) {
    if (settings.testMode || !profile) return;
    progress = applyResult(progress, result, localDay());
    const id = profile.id;
    api
      .addResult(id, result, localDay())
      .then((r) => {
        if (profile?.id === id) progress = r.progress;
      })
      .catch(failed);
  }

  /** Calentar la lectura con las notas de la lección que no salió. */
  function warmup(lesson: Lesson) {
    const w = warmupFor(lesson)!;
    view = {
      name: 'gym-drill',
      drill: { id: `warmup:${lesson.id}`, mode: 'note', title: `Calentar la lectura · ${lesson.title}`, detail: '', clef: w.clef, pool: w.pool },
      run: ++run,
    };
  }

  function finish(lesson: Lesson, result: LessonResult) {
    // En modo prueba se ve el resultado, pero no cuenta para la historia.
    if (settings.testMode) {
      view = { name: 'summary', lesson, result, goalReached: false };
      return;
    }
    const before = today.xp;
    const day = localDay();
    // Se muestra al momento; el servidor guarda la lección y devuelve el avance definitivo.
    progress = applyResult(progress, result, day);
    const after = progress.days[day].xp;
    const id = profile!.id;
    api
      .addResult(id, result, day)
      .then((r) => {
        if (profile?.id === id) progress = r.progress;
        saveError = null;
      })
      .catch(failed);
    view = { name: 'summary', lesson, result, goalReached: before < progress.dailyGoal && after >= progress.dailyGoal };
  }


  onMount(() => {
    const last = sessionStorage.getItem(ACTIVE);
    if (last)
      api
        .state(last)
        .then(enter)
        .catch(() => sessionStorage.removeItem(ACTIVE))
        .finally(() => (restoring = false));
    const uninstall = installComputerKeyboard();
    // Un botón tocado con el dedo o el ratón no se queda con el foco: si no, Espacio o Enter lo volverían a pulsar
    // además de hacer lo suyo (Empezar, Continuar). Con el tabulador, el foco se mantiene.
    const unfocus = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest?.('button');
      if (b) setTimeout(() => b.blur(), 0);
    };
    window.addEventListener('pointerup', unfocus);
    // Si el permiso MIDI ya se concedió antes, conectar sin preguntar.
    navigator.permissions
      ?.query({ name: 'midi' as PermissionName })
      .then((s) => {
        if (s.state === 'granted') void input.connectMidi();
      })
      .catch(() => {});
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker.register('/sw.js').catch(() => {});
    }
    // Los menús de la cabecera se cierran al tocar fuera.
    const close = (e: PointerEvent) => {
      if (!(e.target as Element).closest('.menu-wrap')) openMenu = null;
    };
    window.addEventListener('pointerdown', close);
    return () => {
      uninstall();
      window.removeEventListener('pointerup', unfocus);
      window.removeEventListener('pointerdown', close);
    };
  });
</script>

<main class:wide={view.name === 'home'}>
  {#if saveError}
    <div class="save-error" role="alert">
      {saveError}
      <button class="link" onclick={() => (saveError = null)}>Cerrar</button>
    </div>
  {/if}
  {#if !profile}
    {#if !restoring}
      <ProfilePicker onpick={enter} />
    {/if}
  {:else if view.name === 'home'}
    <header class="top">
      <h1>Tecla a Tecla</h1>
      <div class="menu-wrap">
        <button
          class="chip who"
          onclick={() => (openMenu = openMenu === 'profile' ? null : 'profile')}
          aria-expanded={openMenu === 'profile'}
          title="Perfil"
        >
          <span class="who-emoji">{profile.emoji}</span>{profile.name}
        </button>
        {#if openMenu === 'profile'}
          <div class="menu profile-menu">
            <p>Practicando como <strong>{profile.name}</strong>.</p>
            <button class="secondary" onclick={leave}>Cambiar de perfil</button>
          </div>
        {/if}
      </div>
      {#if settings.testMode}
        <span class="test-badge" title="Todo abierto; el progreso no se guarda">Modo prueba</span>
      {/if}
      <div class="stats">
        <button class="chip" onclick={() => (view = { name: 'gym' })} title="Practicar cuando quieras, sin presión">🏋 Gimnasio</button>
        <span class="stat" title="Racha de días seguidos">🔥 {streak}</span>
        <span class="stat" title="Experiencia total">⭐ {progress.xp}</span>
        <div class="goal" title="Meta diaria: {today.xp}/{progress.dailyGoal} XP">
          <div class="goal-fill" style:width="{goalPct}%"></div>
          <small>Hoy {today.xp}/{progress.dailyGoal} XP</small>
        </div>

        <div class="menu-wrap">
          <button
            class="chip {pianoState.cls}"
            onclick={() => (openMenu = openMenu === 'piano' ? null : 'piano')}
            aria-expanded={openMenu === 'piano'}
          >
            <span class="led"></span>🎹 {pianoState.text}
          </button>
          {#if openMenu === 'piano'}
            <div class="menu piano-menu">
              {#key settings.naming}<PianoPanel />{/key}
            </div>
          {/if}
        </div>

        <div class="menu-wrap">
          <button
            class="chip"
            onclick={() => (openMenu = openMenu === 'settings' ? null : 'settings')}
            aria-expanded={openMenu === 'settings'}
            aria-label="Ajustes">⚙</button
          >
          {#if openMenu === 'settings'}
            <div class="menu settings-menu">
              <label class="row">
                <span>Nombres de las notas</span>
                <select bind:value={settings.naming}>
                  <option value="both">Do (C)</option>
                  <option value="solfege">Do Re Mi</option>
                  <option value="letters">C D E</option>
                </select>
              </label>
              <label class="row">
                <span>Sonidos de acierto y fallo</span>
                <input type="checkbox" bind:checked={settings.sounds} />
              </label>
              <label class="row">
                <span>
                  Los ejemplos suenan en el piano
                  <small class="note">{input.outputName ? `(${input.outputName})` : '(sin piano conectado: suenan aquí)'}</small>
                </span>
                <input type="checkbox" bind:checked={settings.pianoOut} />
              </label>
              <label class="row">
                <span>Practicar a tu ritmo antes de tocar con metrónomo</span>
                <input type="checkbox" bind:checked={settings.practiceFirst} />
              </label>
              <label class="row">
                <span>Mostrar la respuesta al segundo fallo</span>
                <input type="checkbox" bind:checked={settings.revealAnswer} />
              </label>
              <div class="mode">
                <span>Modo</span>
                <div class="seg" role="radiogroup">
                  <button role="radio" aria-checked={!settings.testMode} class:on={!settings.testMode} onclick={() => (settings.testMode = false)}>
                    Historia
                  </button>
                  <button role="radio" aria-checked={settings.testMode} class:on={settings.testMode} onclick={() => (settings.testMode = true)}>
                    Prueba
                  </button>
                </div>
                <small>
                  {settings.testMode
                    ? 'Todas las lecciones abiertas. Lo que hagas no se guarda ni cuenta para la historia.'
                    : 'Las lecciones se abren en orden, como en el plan.'}
                </small>
              </div>
            </div>
          {/if}
        </div>
      </div>
    </header>
    <!-- Al cambiar la nomenclatura se vuelven a dibujar los nombres. -->
    {#key settings.naming}
      <JourneyView {progress} bind:stage bind:unit onstart={start} onprogress={updateProgress} />
    {/key}
  {:else if view.name === 'lesson'}
    {#key view.run}
      {@const lesson = view.lesson}
      <LessonView
        {lesson}
        mastery={progress.mastery}
        firstTime={!progress.lessons[lesson.id]}
        onfinish={(r) => finish(lesson, r)}
        onexit={() => (view = { name: 'home' })}
      />
    {/key}
  {:else if view.name === 'gym'}
    <GymView
      {progress}
      ondrill={(d) => (view = { name: 'gym-drill', drill: d, recordId: d.id, run: ++run })}
      onsong={(s) => (view = { name: 'gym-song', song: s, run: ++run })}
      onpiece={(ref) => (view = { name: 'gym-piece', ref, run: ++run })}
      oncombo={(c, mix) => (view = { name: 'gym-combo', combo: c, run: ++run, mix })}
      onfree={() => (view = { name: 'free-play' })}
      onexit={() => (view = { name: 'home' })}
    />
  {:else if view.name === 'free-play'}
    <FreePlay onexit={() => (view = { name: 'gym' })} />
  {:else if view.name === 'gym-drill'}
    {#key view.run}
      <SpeedGame drill={view.drill} recordId={view.recordId} mastery={progress.mastery} onresult={gymResult} onexit={() => (view = { name: 'gym' })} />
    {/key}
  {:else if view.name === 'gym-song'}
    {#key view.run}
      <GymSong song={view.song} onresult={gymResult} onexit={() => (view = { name: 'gym' })} />
    {/key}
  {:else if view.name === 'gym-combo'}
    {#key view.run}
      {@const combo = view.combo}
      <GymShell title="" onexit={() => (view = { name: 'gym' })}>
        <TechniqueGame
          {combo}
          mastered={!!view.mix || (progress.mastery[`combo:${combo.id}`] ?? 0) >= 0.8 || !!settings.gymBest[`combo:${combo.id}`]}
          onresult={gymResult}
          onnext={() => {
            // Mezcla: otro combo al azar (nunca el mismo dos veces seguidas), como el entrenamiento variado.
            const mix = view.name === 'gym-combo' ? view.mix : undefined;
            if (!mix) return (view = { name: 'gym' });
            const others = mix.filter((c) => c.id !== combo.id);
            view = { name: 'gym-combo', combo: others[Math.floor(Math.random() * others.length)], run: ++run, mix };
          }}
        />
      </GymShell>
    {/key}
  {:else if view.name === 'gym-piece'}
    {#key view.run}
      {@const piece = getPiece(view.ref)}
      <GymShell title="" onexit={() => (view = { name: 'gym' })}>
        <PiecePlayer {piece} bpm={null} prepare={false} retry={false} onanswer={() => {}} onnext={() => (view = { name: 'gym' })} />
      </GymShell>
    {/key}
  {:else}
    {@const lesson = view.lesson}
    <Summary
      result={view.result}
      {streak}
      goalReached={view.goalReached}
      oncontinue={() => (view = { name: 'home' })}
      onrepeat={() => start(lesson)}
      onwarmup={warmupFor(lesson) ? () => warmup(lesson) : undefined}
    />
  {/if}
</main>

<style>
  main {
    max-width: 1100px;
    margin: 0 auto;
    padding: 1rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
  }
  main.wide {
    max-width: 1440px;
  }
  .top {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.75rem 1rem;
  }
  h1 {
    margin: 0;
    font-size: 1.6rem;
  }
  .test-badge {
    background: #7a4fd0;
    color: white;
    font-weight: 800;
    font-size: 0.8rem;
    padding: 0.25rem 0.6rem;
    border-radius: 999px;
  }
  .stats {
    margin-left: auto;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    font-weight: 700;
  }
  .stat {
    white-space: nowrap;
  }
  .goal {
    position: relative;
    width: 150px;
    height: 28px;
    border-radius: 14px;
    background: var(--line);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .goal-fill {
    position: absolute;
    inset: 0 auto 0 0;
    background: var(--accent);
  }
  .goal small {
    position: relative;
    font-size: 0.75rem;
  }
  .menu-wrap {
    position: relative;
  }
  .chip {
    all: unset;
    box-sizing: border-box;
    min-height: 44px;
    min-width: 44px;
    padding: 0 0.85rem;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    border-radius: 999px;
    background: white;
    border: 1px solid var(--line);
    cursor: pointer;
    font-weight: 600;
    white-space: nowrap;
    max-width: 240px;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .chip:focus-visible {
    outline: 3px solid var(--accent);
  }
  .led {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #b9b3a8;
    flex: none;
  }
  .chip.on .led {
    background: var(--good);
    box-shadow: 0 0 0 3px var(--good-soft);
  }
  .chip.bad .led {
    background: var(--bad);
  }
  .menu {
    position: absolute;
    right: 0;
    top: calc(100% + 8px);
    z-index: 20;
    box-shadow: 0 12px 32px rgba(31, 42, 68, 0.18);
    border-radius: 16px;
    font-weight: 400;
  }
  .profile-menu {
    left: 0;
    right: auto;
    width: 260px;
    background: white;
    border: 1px solid var(--line);
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .profile-menu p {
    margin: 0;
  }
  .who-emoji {
    font-size: 1.4rem;
  }
  .save-error {
    position: fixed;
    left: 50%;
    bottom: 1rem;
    transform: translateX(-50%);
    z-index: 50;
    background: #fdecea;
    color: var(--bad);
    font-weight: 700;
    border-radius: 14px;
    padding: 0.75rem 1.1rem;
    display: flex;
    gap: 1rem;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
  }
  .piano-menu {
    width: min(760px, 90vw);
  }
  .settings-menu {
    width: 320px;
    background: white;
    border: 1px solid var(--line);
    padding: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 44px;
  }
  .row select {
    font: inherit;
    padding: 0.4rem;
    border-radius: 8px;
    border: 1px solid var(--line);
  }
  .row input {
    width: 22px;
    height: 22px;
    accent-color: var(--good);
  }
  .mode {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .mode small {
    color: var(--muted);
  }
  .seg {
    display: grid;
    grid-template-columns: 1fr 1fr;
    background: var(--bg);
    border-radius: 12px;
    padding: 4px;
  }
  .seg button {
    all: unset;
    text-align: center;
    min-height: 40px;
    border-radius: 9px;
    cursor: pointer;
    font-weight: 700;
  }
  .seg button.on {
    background: white;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  }
  .row .note {
    display: block;
    color: var(--muted);
    font-size: 0.8rem;
  }
</style>
