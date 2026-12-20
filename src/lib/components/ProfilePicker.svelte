<script lang="ts">
  import { onMount } from 'svelte';
  import { api, AVATARS, type ProfileState, type ProfileSummary } from '../api.ts';
  import { clearLegacyProgress, legacyProgress, localDay } from '../progress.ts';
  import { legacyPrefs } from '../settings.svelte.ts';

  interface Props {
    onpick: (s: ProfileState) => void;
  }
  let { onpick }: Props = $props();

  let profiles = $state<ProfileSummary[] | null>(null);
  let error = $state<string | null>(null);
  let busy = $state(false);
  // Formulario de perfil nuevo o de edición.
  let form = $state<{ id: string | null; name: string; emoji: string } | null>(null);
  let editing = $state(false);
  let confirmDelete = $state<string | null>(null);
  let legacy = $state(legacyProgress());

  async function load() {
    error = null;
    try {
      profiles = await api.listProfiles();
      if (!profiles.length) newForm();
    } catch (e) {
      error = (e as Error).message;
    }
  }
  onMount(load);

  function newForm() {
    const used = new Set(profiles?.map((p) => p.emoji));
    form = { id: null, name: '', emoji: AVATARS.find((a) => !used.has(a)) ?? AVATARS[0] };
  }

  async function act(fn: () => Promise<unknown>) {
    busy = true;
    error = null;
    try {
      await fn();
    } catch (e) {
      error = (e as Error).message;
    } finally {
      busy = false;
    }
  }

  function save(e: SubmitEvent) {
    e.preventDefault();
    const f = form!;
    act(async () => {
      if (f.id) await api.updateProfile(f.id, { name: f.name, emoji: f.emoji });
      else {
        const p = await api.createProfile(f.name, f.emoji);
        // El primer perfil hereda las preferencias que había en este navegador.
        if (!profiles?.length) {
          const prefs = legacyPrefs();
          if (prefs) await api.savePrefs(p.id, prefs);
        }
      }
      form = null;
      await load();
    });
  }

  function pick(id: string) {
    if (editing) return;
    act(async () => onpick(await api.state(id)));
  }

  function remove(id: string) {
    act(async () => {
      await api.deleteProfile(id);
      confirmDelete = null;
      await load();
    });
  }

  /** Pasa el avance de antes de los perfiles a este perfil. */
  function adopt(id: string) {
    act(async () => {
      await api.importProgress(id, legacy!);
      clearLegacyProgress();
      legacy = null;
      await load();
    });
  }

  function discardLegacy() {
    clearLegacyProgress();
    legacy = null;
  }

  function lastSeen(day: string | null): string {
    if (!day) return 'Aún no ha practicado';
    const days = Math.round((Date.parse(localDay()) - Date.parse(day)) / 86_400_000);
    if (days <= 0) return 'Practicó hoy';
    if (days === 1) return 'Practicó ayer';
    return `Practicó hace ${days} días`;
  }
</script>

<section class="picker">
  <h1>Tecla a Tecla</h1>
  <h2>¿Quién va a practicar?</h2>

  {#if error}
    <div class="error" role="alert">
      {error}
      {#if !profiles}
        <small>Comprueba que el servidor está encendido (<code>npm start</code>).</small>
        <button class="secondary" onclick={load}>Reintentar</button>
      {/if}
    </div>
  {/if}

  {#if profiles}
    <div class="grid">
      {#each profiles as p (p.id)}
        <div class="card-wrap">
          <button class="profile" class:editing onclick={() => pick(p.id)} disabled={busy} aria-label="Practicar como {p.name}">
            <span class="avatar">{p.emoji}</span>
            <strong>{p.name}</strong>
            <small>⭐ {p.xp} XP · {lastSeen(p.lastActive)}</small>
          </button>
          {#if editing}
            <div class="tools">
              {#if confirmDelete === p.id}
                <span class="warn">¿Borrar a {p.name} y todo su avance?</span>
                <button class="secondary danger" onclick={() => remove(p.id)} disabled={busy}>Sí, borrar</button>
                <button class="secondary" onclick={() => (confirmDelete = null)}>No</button>
              {:else}
                <button class="secondary" onclick={() => (form = { id: p.id, name: p.name, emoji: p.emoji })}>Cambiar</button>
                <button class="secondary" onclick={() => (confirmDelete = p.id)}>Borrar</button>
              {/if}
            </div>
          {/if}
        </div>
      {/each}
      {#if !form}
        <button class="profile add" onclick={newForm} disabled={busy}>
          <span class="avatar">＋</span>
          <strong>Nuevo perfil</strong>
          <small>Cada persona a su ritmo</small>
        </button>
      {/if}
    </div>

    {#if form}
      <form class="form" onsubmit={save}>
        <h3>{form.id ? 'Cambiar perfil' : 'Nuevo perfil'}</h3>
        <label>
          <span>Nombre</span>
          <!-- svelte-ignore a11y_autofocus -->
          <input bind:value={form.name} maxlength="40" required autofocus placeholder="¿Cómo te llamas?" />
        </label>
        <div class="avatars" role="radiogroup" aria-label="Avatar">
          {#each AVATARS as a (a)}
            <button type="button" role="radio" aria-checked={form.emoji === a} class:on={form.emoji === a} onclick={() => (form!.emoji = a)}>
              {a}
            </button>
          {/each}
        </div>
        <div class="actions">
          {#if profiles.length}
            <button type="button" class="secondary" onclick={() => (form = null)}>Cancelar</button>
          {/if}
          <button class="primary" disabled={busy || !form.name.trim()}>{form.id ? 'Guardar' : 'Crear perfil'}</button>
        </div>
      </form>
    {/if}

    {#if legacy && profiles.length}
      <div class="legacy">
        <p>
          En este navegador hay avance de antes de los perfiles (⭐ {legacy.xp} XP,
          {Object.keys(legacy.lessons).length} lecciones). ¿De quién es?
        </p>
        <div class="actions">
          {#each profiles as p (p.id)}
            <button class="secondary" onclick={() => adopt(p.id)} disabled={busy}>{p.emoji} De {p.name}</button>
          {/each}
          <button class="link quiet" onclick={discardLegacy}>De nadie: descartarlo</button>
        </div>
      </div>
    {/if}

    {#if profiles.length}
      <div class="foot">
        <button class="link" onclick={() => ((editing = !editing), (confirmDelete = null))}>
          {editing ? 'Listo' : 'Editar perfiles'}
        </button>
        <a class="link" href={api.backupUrl} download>Descargar copia de seguridad</a>
      </div>
    {/if}
  {/if}
</section>

<style>
  .picker {
    min-height: 90vh;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.25rem;
    text-align: center;
  }
  h1 {
    margin: 0;
    font-size: 1.3rem;
    color: var(--muted);
  }
  h2 {
    margin: 0 0 0.5rem;
    font-size: 2.2rem;
  }
  .grid {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 1.25rem;
    max-width: 1000px;
  }
  .card-wrap {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }
  .profile {
    all: unset;
    box-sizing: border-box;
    width: 200px;
    min-height: 210px;
    padding: 1.25rem 1rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    background: white;
    border: 2px solid var(--line);
    border-bottom-width: 5px;
    border-radius: 22px;
    cursor: pointer;
    transition: transform 0.1s;
  }
  .profile:hover:not(:disabled):not(.editing),
  .profile:focus-visible {
    border-color: var(--accent);
    transform: translateY(-2px);
  }
  .profile.editing {
    cursor: default;
  }
  .profile.add {
    border-style: dashed;
    color: var(--muted);
  }
  .avatar {
    font-size: 3.6rem;
    line-height: 1.1;
  }
  .profile strong {
    font-size: 1.3rem;
    color: var(--ink);
  }
  .profile small {
    color: var(--muted);
  }
  .tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem;
    max-width: 200px;
  }
  .warn {
    font-size: 0.85rem;
    color: var(--bad);
    font-weight: 700;
  }
  .form,
  .legacy {
    background: white;
    border: 1px solid var(--line);
    border-radius: 18px;
    padding: 1.25rem 1.5rem;
    width: min(520px, 92vw);
    display: flex;
    flex-direction: column;
    gap: 1rem;
    text-align: left;
  }
  .form h3 {
    margin: 0;
  }
  .form label {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-weight: 700;
  }
  .form input {
    font: inherit;
    font-size: 1.15rem;
    padding: 0.6rem 0.8rem;
    border: 2px solid var(--line);
    border-radius: 12px;
  }
  .form input:focus {
    outline: none;
    border-color: var(--accent);
  }
  .avatars {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.4rem;
  }
  .avatars button {
    all: unset;
    text-align: center;
    font-size: 1.9rem;
    min-height: 52px;
    border-radius: 12px;
    cursor: pointer;
    border: 2px solid transparent;
  }
  .avatars button.on {
    border-color: var(--accent);
    background: var(--bg);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.5rem;
  }
  .legacy p {
    margin: 0;
  }
  .legacy .actions {
    justify-content: flex-start;
  }
  .tools .secondary {
    padding: 0.4rem 0.9rem;
  }
  .danger {
    background: var(--bad);
    color: white;
    border-color: var(--bad);
    box-shadow: 0 4px 0 #9c3029;
  }
  .quiet {
    color: var(--muted);
  }
  .error {
    background: #fdecea;
    color: var(--bad);
    border-radius: 14px;
    padding: 0.9rem 1.2rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    font-weight: 700;
  }
  .error small {
    font-weight: 400;
    color: var(--ink);
  }
  .foot {
    display: flex;
    gap: 2rem;
  }
  .foot .link {
    color: var(--muted);
  }
</style>
