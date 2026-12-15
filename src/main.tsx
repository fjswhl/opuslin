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

enterRecordPage();
startPwa();
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
