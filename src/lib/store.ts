// État global de l'appli : la sauvegarde, chargée depuis IndexedDB puis réenregistrée à chaque changement.
import { useEffect, useState } from 'preact/hooks';
import type { Save } from './types';
import { defaultSave, sanitizeSave } from './save';
import { kvGet, kvSet } from './db';

const KEY = 'save';
let state: Save = defaultSave();
let loaded = false;
let storageError: string | null = null;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  for (const l of listeners) l();
}

export function getSave(): Save {
  return state;
}

export function getStorageError(): string | null {
  return storageError;
}

export async function loadSave(): Promise<void> {
  try {
    const raw = await kvGet<unknown>(KEY);
    state = raw ? sanitizeSave(raw) : defaultSave();
    if (!raw) await kvSet(KEY, state);
  } catch (e) {
    // On garde une sauvegarde vierge en mémoire et on prévient l'utilisateur.
    storageError = (e as Error).message || 'Stockage local indisponible.';
    state = defaultSave();
  }
  loaded = true;
  emit();
}

export async function flush(): Promise<void> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  try {
    await kvSet(KEY, state);
    storageError = null;
  } catch (e) {
    storageError = (e as Error).message || "Impossible d'enregistrer la progression.";
    emit();
  }
}

export function update(fn: (s: Save) => Save): void {
  state = fn(state);
  emit();
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(), 250);
}

/** Remplace toute la sauvegarde (import, réinitialisation) et l'écrit immédiatement. */
export async function replaceSave(next: Save): Promise<void> {
  state = next;
  emit();
  await flush();
}

export function useSave(): Save {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return state;
}

export const isLoaded = () => loaded;

if (typeof document !== 'undefined') {
  // iOS peut fermer l'appli sans prévenir : on écrit dès qu'elle passe en arrière-plan.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
}
