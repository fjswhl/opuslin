import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './records.css';
import './music.css';
import './mobile.css';
import './scoreBook.css';
import { App } from './App';
import { startPwa } from './components/AppAvailability';
import { enterRecordPage } from './store/listeningHistory';

import { sharedKey } from './store/scoreKeys';
import { useScoreStore } from './store/useScoreStore';

function openKeyLink() {
  const key = sharedKey(location.hash);
  if (!key) return;
  history.replaceState(history.state, '', '#editor');
  void useScoreStore.getState().selectPreset(key.id, false, undefined, undefined, key.choice);
}
openKeyLink();
window.addEventListener('hashchange', openKeyLink);
enterRecordPage();
startPwa();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
