import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './records.css';
import './music.css';
import './mobile.css';
import './scoreBook.css';
import { App } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { startPwa } from './components/AppAvailability';
import { installReleaseRecovery } from './lib/releaseRecovery';
import { initLocale } from './i18n';
import {
  NAVIGATE_EVENT,
  currentPage,
  editorHref,
  editorStartTime,
  navigate,
  normalizeInitialUrl,
} from './navigation';
import { recordHref } from './store/listeningHistory';
import { useRecords } from './store/recordPlayer';
import { sharedKey } from './store/scoreKeys';
import { followEditorLink, useScoreStore } from './store/useScoreStore';

normalizeInitialUrl(() => recordHref(useRecords.getState().index));

function openKeyLink(notify: boolean) {
  const key = sharedKey(location.pathname) ?? sharedKey(location.hash);
  if (!key) return;
  const time = editorStartTime(location.search);
  const target = editorHref(key.id);
  if (notify) navigate(target, { replace: true });
  else history.replaceState(history.state, '', target);
  void useScoreStore.getState().selectPreset(key.id, false, undefined, undefined, key.choice, time);
}
openKeyLink(false);
if (currentPage() === 'editor') followEditorLink();
const handleKeyLink = () => openKeyLink(true);
window.addEventListener('popstate', handleKeyLink);
window.addEventListener('hashchange', handleKeyLink);
window.addEventListener(NAVIGATE_EVENT, handleKeyLink);

installReleaseRecovery();
startPwa();
void initLocale().finally(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <ErrorBoundary level="root">
        <App />
      </ErrorBoundary>
    </StrictMode>,
  );
});
