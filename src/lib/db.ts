// Accès minimal à IndexedDB : une base, un magasin clé → valeur.
// Robuste aux coupures de connexion connues de WebKit sur iOS : en cas d'échec,
// la connexion est recréée et l'opération retentée une fois.

/** Nom de la base, propre au dossier de publication (plusieurs applis peuvent partager un même domaine). */
export function dbName(): string {
  const scope = typeof location !== 'undefined' ? new URL('./', location.href).pathname : '/';
  return scope === '/' ? 'tora-ia' : `tora-ia:${scope}`;
}
const DB_VERSION = 1;
const STORE = 'kv';

let dbPromise: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(dbName(), DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = () => {
        const db = req.result;
        // Une autre version de l'appli veut modifier la base : on libère la connexion.
        db.onversionchange = () => {
          db.close();
          dbPromise = null;
        };
        db.onclose = () => {
          dbPromise = null;
        };
        resolve(db);
      };
      req.onerror = () => reject(req.error ?? new Error("Impossible d'ouvrir le stockage local."));
      // onblocked : on attend simplement, l'ouverture aboutira quand l'autre onglet aura libéré la base.
    });
    dbPromise.catch(() => {
      dbPromise = null;
    });
  }
  return dbPromise;
}

function once<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        let tx: IDBTransaction;
        try {
          tx = db.transaction(STORE, mode);
        } catch (e) {
          reject(e);
          return;
        }
        const req = fn(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(req.result as T);
        tx.onerror = () => reject(tx.error ?? new Error('Erreur de stockage'));
        tx.onabort = () => reject(tx.error ?? new Error('Transaction annulée'));
      }),
  );
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  try {
    return await once<T>(mode, fn);
  } catch {
    // Connexion perdue (iOS, mise en arrière-plan prolongée) : on repart de zéro une fois.
    dbPromise = null;
    return once<T>(mode, fn);
  }
}

export const kvGet = <T>(key: string): Promise<T | undefined> => run<T | undefined>('readonly', (s) => s.get(key));
export const kvSet = (key: string, value: unknown): Promise<void> => run<void>('readwrite', (s) => s.put(value, key)).then(() => undefined);
export const kvDel = (key: string): Promise<void> => run<void>('readwrite', (s) => s.delete(key)).then(() => undefined);

/** Pour les tests : oublie la connexion ouverte. */
export function _resetDbForTests(): void {
  dbPromise = null;
}
