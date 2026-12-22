// Affiche du texte du contenu en toute sécurité : jamais d'HTML interprété.
// Mise en forme minimale reconnue : **gras**, `code`, et paragraphes séparés par une ligne vide.
import { Fragment, type JSX } from 'preact';
import { typo } from '../lib/typo';

function inline(text: string): (string | JSX.Element)[] {
  const out: (string | JSX.Element)[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(typo(text.slice(last, m.index)));
    const t = m[0];
    out.push(t.startsWith('**') ? <strong key={k++}>{typo(t.slice(2, -2))}</strong> : <code key={k++}>{t.slice(1, -1)}</code>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(typo(text.slice(last)));
  return out;
}

export function RichText({ text, as = 'div', class: cls = '' }: { text: string; as?: 'div' | 'span'; class?: string }) {
  if (as === 'span') return <span class={cls}>{inline(text)}</span>;
  const paras = text.split(/\n\s*\n/);
  return (
    <div class={`rich ${cls}`}>
      {paras.map((p, i) => (
        <p key={i}>
          {p.split('\n').map((line, j) => (
            <Fragment key={j}>
              {j > 0 && <br />}
              {inline(line)}
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );
}
