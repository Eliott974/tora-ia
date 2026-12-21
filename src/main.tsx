import { render } from 'preact';
import './styles.css';
import { App } from './app';
import { loadSave } from './lib/store';
import { registerServiceWorker, requestPersistence } from './lib/platform';

const root = document.getElementById('app')!;
let updateReady: (() => Promise<void>) | null = null;
const draw = () => render(<App updateReady={updateReady} />, root);

registerServiceWorker((apply) => {
  updateReady = apply;
  draw();
});

draw();
void loadSave().then(draw);
void requestPersistence();
