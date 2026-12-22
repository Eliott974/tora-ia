import { useEffect, useRef, useState } from 'preact/hooks';
import { useSave, update, replaceSave, getSave } from '../lib/store';
import { buildExport, defaultSave, exportFileName, parseExport } from '../lib/save';
import type { Save, Settings } from '../lib/types';
import { Modal, Segmented, Toggle } from '../components/ui';
import { Icon } from '../components/Icon';
import { isIos, isStandalone, shareFile } from '../lib/platform';
import { buildIcs } from '../lib/reminder';
import { playFx } from '../lib/fx';
import { WORLDS } from '../lib/content';
import { unlockBadges } from '../lib/badges';
import { plural } from '../lib/typo';

const setSetting = <K extends keyof Settings>(k: K, v: Settings[K]) => update((s) => ({ ...s, settings: { ...s.settings, [k]: v } }));

function formatDate(iso: string | null): string {
  if (!iso) return 'jamais';
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

export function SettingsScreen() {
  const save = useSave();
  const st = save.settings;
  const [persist, setPersist] = useState<string>('…');
  const [pending, setPending] = useState<Save | null>(null);
  const [message, setMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [resetStep, setResetStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    (async () => {
      try {
        if (!navigator.storage?.persisted) return setPersist('inconnu');
        setPersist((await navigator.storage.persisted()) ? 'persistant' : 'non garanti');
      } catch {
        setPersist('inconnu');
      }
    })();
  }, []);

  const doExport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await exportNow();
    } finally {
      setBusy(false);
    }
  };

  const exportNow = async () => {
    const now = new Date();
    // La date d'export est aussi écrite dans le fichier : après un import, l'appli sait qu'une sauvegarde existe.
    const text = buildExport({ ...getSave(), lastExportAt: now.toISOString() }, now);
    const name = exportFileName();
    const file = new File([text], name, { type: 'application/json' });
    try {
      await shareFile(file);
      update((s) => unlockBadges({ ...s, lastExportAt: now.toISOString() }, now).save);
      setMessage({ kind: 'ok', text: 'Sauvegarde exportée. Range-la dans Fichiers ou iCloud Drive.' });
    } catch (e) {
      if ((e as Error).name === 'AbortError') return; // l'utilisateur a annulé le partage
      setMessage({ kind: 'error', text: "L'export a échoué : " + (e as Error).message });
    }
  };

  const addReminder = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await shareFile(new File([buildIcs(st.reminderTime)], 'rappel-tora-ia.ics', { type: 'text/calendar' }));
      setMessage({ kind: 'ok', text: 'Fichier de rappel créé. Ouvre-le pour l\'ajouter à ton Calendrier.' });
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMessage({ kind: 'error', text: 'Le rappel n\'a pas pu être créé : ' + (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (f.size > 5_000_000) {
      setMessage({ kind: 'error', text: 'Fichier trop volumineux pour être une sauvegarde Tora IA.' });
      return;
    }
    try {
      setPending(parseExport(await f.text()));
    } catch (err) {
      setMessage({ kind: 'error', text: (err as Error).message });
    }
  };

  const confirmImport = async () => {
    if (!pending) return;
    try {
      await replaceSave(pending);
      setMessage({ kind: 'ok', text: 'Progression importée.' });
    } catch (e) {
      setMessage({ kind: 'error', text: "L'import n'a pas pu être enregistré : " + (e as Error).message });
    }
    setPending(null);
  };

  const doReset = async () => {
    try {
      await replaceSave(defaultSave());
      setMessage({ kind: 'ok', text: 'Progression réinitialisée.' });
    } catch (e) {
      setMessage({ kind: 'error', text: 'La réinitialisation a échoué : ' + (e as Error).message });
    }
    setResetStep(0);
  };

  return (
    <div class="settings">
      <h1>Réglages</h1>
      {message && (
        <div class={`banner settings__msg ${message.kind === 'ok' ? 'banner--ok' : 'banner--error'}`} role={message.kind === 'ok' ? 'status' : 'alert'}>
          {message.text}
          <button class="icon-btn" onClick={() => setMessage(null)} aria-label="Fermer le message"><Icon name="close" size={18} /></button>
        </div>
      )}

      <section class="panel">
        <h2><Icon name="target" /> Objectif quotidien</h2>
        <Segmented
          label="Temps d'entraînement par jour"
          value={st.dailyGoalMin}
          options={[{ value: 5, label: '5 min' }, { value: 10, label: '10 min' }, { value: 15, label: '15 min' }]}
          onChange={(v) => setSetting('dailyGoalMin', v)}
        />
      </section>

      <section class="panel">
        <h2>Apparence</h2>
        <Segmented
          label="Thème"
          value={st.theme}
          options={[{ value: 'auto', label: 'Auto' }, { value: 'clair', label: 'Clair' }, { value: 'sombre', label: 'Sombre' }]}
          onChange={(v) => setSetting('theme', v)}
        />
        <Segmented
          label="Taille du texte"
          value={st.textScale}
          options={[{ value: 0, label: 'A−' }, { value: 1, label: 'A' }, { value: 2, label: 'A+' }, { value: 3, label: 'A++' }]}
          onChange={(v) => setSetting('textScale', v)}
        />
        <Toggle label="Réduire les animations" checked={st.reducedMotion} onChange={(v) => setSetting('reducedMotion', v)} />
      </section>

      <section class="panel">
        <h2>Sons et vibrations</h2>
        <Toggle label="Effets sonores" checked={st.sound} hint="Le bouton silencieux de l'iPhone les coupe aussi." onChange={(v) => { setSetting('sound', v); if (v) playFx('ok'); }} />
        <Toggle
          label="Retours haptiques"
          checked={st.haptics}
          onChange={(v) => { setSetting('haptics', v); if (v) playFx('ok'); }}
          hint={isIos() ? "Sur iPhone : une petite vibration, seulement si ta version d'iOS le permet." : undefined}
        />
      </section>

      <section class="panel">
        <h2><Icon name="calendar" /> Rappel quotidien</h2>
        <p class="muted">
          Sans serveur, Tora ne peut pas t'envoyer de notification. Ton iPhone peut le faire à sa place, avec un événement répété chaque jour.
        </p>
        <label class="row">
          <span class="row__label">Heure du rappel</span>
          <input class="time-input" type="time" value={st.reminderTime} onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (v) setSetting('reminderTime', v); }} />
        </label>
        <button class="btn btn--block" onClick={addReminder} disabled={busy}><Icon name="calendar" /> Créer le rappel (Calendrier)</button>
        <details class="help">
          <summary>Comment l'ajouter, et l'autre solution</summary>
          <ol>
            <li>Touche « Créer le rappel », puis choisis « Enregistrer dans Fichiers ».</li>
            <li>Ouvre le fichier depuis l'appli Fichiers et ajoute-le au Calendrier.</li>
            <li>Pour changer d'heure, supprime l'ancien événement avant d'en créer un nouveau.</li>
          </ol>
          <p>Autre solution : dans l'appli Raccourcis, onglet Automatisation, crée une automatisation « Heure de la journée » avec l'action « Afficher la notification ».</p>
        </details>
      </section>

      <section class="panel">
        <h2><Icon name="download" /> Sauvegarde</h2>
        <p class="muted">
          Toute ta progression reste sur cet appareil, rien n'est envoyé en ligne. iOS peut effacer les données d'une appli web :
          exporte régulièrement un fichier de sauvegarde.
        </p>
        <dl class="kv">
          <dt>Dernier export</dt><dd>{formatDate(save.lastExportAt)}</dd>
          <dt>Stockage</dt><dd>{persist}</dd>
          <dt>Appli installée</dt><dd>{isStandalone() ? 'oui' : 'non (ouverte dans le navigateur)'}</dd>
        </dl>
        <button class="btn btn--primary btn--block" onClick={doExport} disabled={busy}><Icon name="download" /> Exporter ma progression</button>
        <button class="btn btn--block" onClick={() => fileRef.current?.click()}><Icon name="upload" /> Importer une sauvegarde</button>
        <input ref={fileRef} type="file" accept=".json,application/json" class="sr-only" tabIndex={-1} aria-hidden="true" onChange={onFile} />
      </section>

      <section class="panel panel--danger">
        <h2><Icon name="trash" /> Réinitialiser</h2>
        <p class="muted">Efface toute ta progression sur cet appareil. Exporte d'abord une sauvegarde si tu veux pouvoir revenir en arrière.</p>
        <button class="btn btn--danger btn--block" onClick={() => setResetStep(1)}>Tout effacer…</button>
      </section>

      <section class="panel">
        <h2>À propos</h2>
        <p class="muted">
          Tora IA · version {__APP_VERSION__}. 100 % gratuite, 100 % locale : aucun compte, aucun traqueur, aucune publicité.
          Après l'installation, tout fonctionne hors ligne.
        </p>
      </section>

      {pending && (
        <Modal
          title="Importer cette sauvegarde ?"
          onClose={() => setPending(null)}
          actions={
            <>
              <button class="btn" onClick={() => setPending(null)}>Annuler</button>
              <button class="btn btn--primary" onClick={confirmImport}>Remplacer ma progression</button>
            </>
          }
        >
          <p>Ta progression actuelle sur cet appareil sera remplacée par celle du fichier :</p>
          <SaveSummary save={pending} />
        </Modal>
      )}
      {resetStep === 1 && (
        <Modal
          title="Tout effacer ?"
          onClose={() => setResetStep(0)}
          actions={
            <>
              <button class="btn" onClick={() => setResetStep(0)}>Annuler</button>
              <button class="btn btn--danger" onClick={() => setResetStep(2)}>Oui, continuer</button>
            </>
          }
        >
          <p>Ta progression actuelle sera supprimée :</p>
          <SaveSummary save={save} />
        </Modal>
      )}
      {resetStep === 2 && (
        <Modal
          title="Dernière confirmation"
          onClose={() => setResetStep(0)}
          actions={
            <>
              <button class="btn" onClick={() => setResetStep(0)}>Annuler</button>
              <button class="btn btn--danger" onClick={doReset}>Effacer définitivement</button>
            </>
          }
        >
          <p><strong>Cette action est irréversible</strong>, sauf si tu as un fichier de sauvegarde.</p>
        </Modal>
      )}
    </div>
  );
}

function SaveSummary({ save }: { save: Save }) {
  const levels = Object.values(save.levels).filter((l) => l.completed).length;
  const total = WORLDS.reduce((n, w) => n + w.levels.length, 0);
  return (
    <dl class="kv">
      <dt>XP</dt><dd>{save.player.xp}</dd>
      <dt>Niveaux terminés</dt><dd>{levels} / {total}</dd>
      <dt>Série record</dt><dd>{save.player.streak.best} {plural(save.player.streak.best, 'jour', 'jours')}</dd>
      <dt>Créée le</dt><dd>{formatDate(save.createdAt)}</dd>
    </dl>
  );
}
