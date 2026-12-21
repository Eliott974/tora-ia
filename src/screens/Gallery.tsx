// Galerie de la mascotte : visible uniquement en développement (#/galerie), pour vérifier le dessin.
import { Tiger, FURS, ACCESSORIES, type Mood } from '../components/Tiger';

const MOODS: Mood[] = ['neutre', 'content', 'triste', 'encourage', 'fete', 'reflexion'];

export function Gallery() {
  return (
    <div class="gallery">
      <h1>Humeurs</h1>
      <div class="gallery__row">{MOODS.map((m) => <figure key={m}><Tiger mood={m} size={120} animate={false} /><figcaption>{m}</figcaption></figure>)}</div>
      <h1>Tenues par monde</h1>
      <div class="gallery__row">{[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((o) => <figure key={o}><Tiger mood="content" outfit={o} size={120} animate={false} /><figcaption>monde {o}</figcaption></figure>)}</div>
      <h1>Pelages et accessoires</h1>
      <div class="gallery__row">
        {Object.keys(FURS).map((f) => <figure key={f}><Tiger mood="neutre" fur={f} size={120} animate={false} /><figcaption>{f}</figcaption></figure>)}
        {Object.keys(ACCESSORIES).map((a) => <figure key={a}><Tiger mood="content" accessory={a} size={120} animate={false} /><figcaption>{a}</figcaption></figure>)}
      </div>
    </div>
  );
}
