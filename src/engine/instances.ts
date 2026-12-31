/**
 * Singleton pure-TypeScript engine instances shared across Zustand actions
 * and 60fps Canvas render loops without triggering React re-renders.
 */
import type { BrowserLilyPondEngine } from './lilypond';
import type { SheetLoader } from './sheetLayout';
import { StudioGrandPianoPlayer } from './pianoAudio';

// A prepared edition can play and show its pages without the compiler.
// Keep the synchronous loader factory, deferring even the settings until use.
export const lilypondEngine = {
  async compile(...args: Parameters<BrowserLilyPondEngine['compile']>) {
    return (await import('./lilypond')).engine.compile(...args);
  },
  sheetLoader(source: string): SheetLoader {
    let load: SheetLoader | undefined;
    return async (compact) => {
      load ??= (await import('./lilypond')).engine.sheetLoader(source);
      return load(compact);
    };
  },
};
export const pianoPlayer = new StudioGrandPianoPlayer();
