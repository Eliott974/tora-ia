// État global de l'appli : la sauvegarde, chargée depuis IndexedDB puis réenregistrée à chaque changement.
//
// Règle d'or : on n'écrit JAMAIS dans le stockage tant que la lecture n'a pas réussi.
// Sinon, une sauvegarde vierge (affichée après un échec de lecture) pourrait écraser la vraie progression.
import { useEffect, useState } from 'preact/hooks';
import type { Save } from './types';
import { defaultSave, sanitizeSave } from './save';
import { kvGet, kvSet } from './db';

const KEY = 'save';
let state: Save = defaultSave();
let loaded = false;
/** Écriture interdite : la lecture a échoué, ou la sauvegarde vient d'une version plus récente. */
let writeBlocked = false;
let storageError: string | null = null;
const listeners = new Set<() => void>();
let saveTimer: ReturnType<typeof setTimeout> | null = null;

function emit() {
  for (const l of listeners) l();
}

export const getSave = (): Save => state;
export const getStorageError = (): string | null => storageError;
export const isWriteBlocked = (): boolean => writeBlocked;
export const isLoaded = (): boolean => loaded;

export async function loadSave(): Promise<void> {
  let raw: unknown;
  try {
    raw = await kvGet<unknown>(KEY);
  } catch (e) {
    // Lecture impossible : on n'écrit rien, pour ne pas écraser une progression existante.
    writeBlocked = true;
    storageError = `Lecture du stockage impossible (${(e as Error).message || 'erreur inconnue'}). Ta progression n'est pas perdue : relance l'appli.`;
    state = defaultSave();
    loaded = true;
    emit();
    return;
  }
  if (raw === undefined || raw === null) {
    state = defaultSave();
    writeBlocked = false;
    loaded = true;
    emit();
    await flush();
    return;
  }
  try {
    state = sanitizeSave(raw);
    writeBlocked = false;
  } catch (e) {
    // Données présentes mais illisibles par cette version : on les garde intactes à côté.
    try {
      await kvSet(`save-backup-${Date.now()}`, raw);
    } catch {
      /* rien de plus à faire */
    }
    writeBlocked = true;
    storageError = `${(e as Error).message} Ta progression est conservée : mets à jour l'appli ou importe une sauvegarde.`;
    state = defaultSave();
  }
  loaded = true;
  emit();
}

export async function flush(): Promise<boolean> {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (!loaded || writeBlocked) return false;
  try {
    await kvSet(KEY, state);
    if (storageError) {
      storageError = null;
      emit();
    }
    return true;
  } catch (e) {
    storageError = `Impossible d'enregistrer la progression (${(e as Error).message || 'erreur inconnue'}). Exporte une sauvegarde depuis les Réglages.`;
    emit();
    return false;
  }
}

export function update(fn: (s: Save) => Save): void {
  state = fn(state);
  emit();
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => void flush(), 250);
}

/**
 * Remplace toute la sauvegarde (import, réinitialisation) et l'écrit immédiatement.
 * C'est un choix explicite de l'utilisateur : il lève le blocage d'écriture. Lève une erreur si l'écriture échoue.
 */
export async function replaceSave(next: Save): Promise<void> {
  state = next;
  loaded = true;
  writeBlocked = false;
  storageError = null;
  emit();
  if (!(await flush())) throw new Error(storageError ?? "L'enregistrement a échoué.");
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

/** Pour les tests : revient à l'état initial « rien de chargé ». */
export function _resetStoreForTests(): void {
  state = defaultSave();
  loaded = false;
  writeBlocked = false;
  storageError = null;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
}

if (typeof document !== 'undefined') {
  // iOS peut fermer l'appli sans prévenir : on écrit dès qu'elle passe en arrière-plan.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush();
  });
  window.addEventListener('pagehide', () => void flush());
}
