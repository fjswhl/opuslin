import { sheetLayouts, type SheetLoader } from './sheetLayout';
import { readFollowScore, performanceOrder } from './followScore';
import { readLilyChords, type WrittenChord } from './harmony';
import { display, message, type DisplayText } from '../i18n';
import { createReusableCompiler } from '@sightread/lilypond-wasm';
import { Midi } from '@tonejs/midi';
import type { RawArpeggioAnnotation } from './arpeggio';
import { injectSchemeHook } from './lilyAnnotations';
import { mergeGraceOrnaments, readLilyOrnaments, type ScoreOrnament } from './ornaments';
import midiOnly from './midiOnly.ily?raw';
import { lilyLayout } from './lilyLayout';
import { readScoreFiles } from './scoreFiles';

import { lilyExpression } from './performance/lilyExpression';
import type { PerformanceMarks } from './performance/types';

interface ScoreData {
  expressionText: string;
  performanceMarks: PerformanceMarks;
  ornaments: ScoreOrnament[];
  ornamentEvents: number;
  scoreMidi: Midi;
  midiBytes: Uint8Array;
  writtenChords: WrittenChord[];
  loadPages: SheetLoader;
  rawAnnotations: RawArpeggioAnnotation[];
}

type Progress = (msg: DisplayText, pct?: number) => void;
type Compiler = ReturnType<typeof createReusableCompiler>;

export class BrowserLilyPondEngine {
  private ready?: Promise<Compiler>;
  private jobs = 0;
  private idle?: ReturnType<typeof setTimeout>;
  private progress?: Progress;
  private lastSheet?: { source: string; load: SheetLoader };
  private last?: { source: string; data: ScoreData };

  // Share initialization between editing and generation, including the first download.
  private prepare(): Promise<Compiler> {
    if (!this.ready) {
      this.ready = this.initialize().catch((error) => {
        this.ready = undefined;
        throw error;
      });
    }
    return this.ready;
  }

  private async initialize() {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      const compiler = createReusableCompiler();
      try {
        const start = performance.now();
        await compiler.preload({
          onProgress: ({ loadedBytes, totalBytes }) => {
            if (totalBytes)
              this.progress?.(
                message('加载 LilyPond：{0}%', Math.round((100 * loadedBytes) / totalBytes)),
                5 + (15 * loadedBytes) / totalBytes,
              );
          },
        });
        performance.measure('pianora:lilypond-preload', { start });
        return compiler;
      } catch (error) {
        compiler.dispose();
        lastError = error;
        const msg = error instanceof Error ? error.message : String(error ?? '');
        // Do not retry permanent 404s from stale deployments; let the UI prompt a reload immediately.
        if (/\b404\b|not found/i.test(msg) || attempt === 2) throw error;
        await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
      }
    }
    throw lastError;
  }

  private async run(source: string, format: 'midi' | 'svg', compact = false) {
    clearTimeout(this.idle);
    this.jobs++;
    const ready = this.prepare();
    try {
      const compiler = await ready;
      const start = performance.now();
      const settings = `pianora-${format}.ily`;
      const { files } = await compiler.compile(injectSchemeHook(source), {
        format,
        includeSettings: settings,
        files: {
          [settings]: new TextEncoder().encode(format === 'svg' ? lilyLayout(compact) : midiOnly),
        },
      });
      performance.measure('pianora:lilypond-' + format, { start });
      return readScoreFiles(files);
    } catch (error) {
      if (this.ready === ready && /unreachable|RuntimeError|abort/i.test(String(error))) {
        this.ready = undefined;
        void ready.then(
          (compiler) => compiler.dispose(),
          () => {},
        );
      }
      throw error;
    } finally {
      // Keep the worker across adjacent MIDI, layout, rotation, and album-track switches,
      // then release its WASM heap after 2 minutes idle. Never terminate a queued compilation.
      if (--this.jobs === 0 && this.ready && typeof window !== 'undefined') {
        this.idle = setTimeout(() => {
          void this.ready?.then(
            (compiler) => compiler.dispose(),
            () => {},
          );
          this.ready = undefined;
        }, 120_000);
      }
    }
  }

  sheetLoader(source: string) {
    if (this.lastSheet?.source === source) return this.lastSheet.load;
    const load = sheetLayouts(async (compact) => (await this.run(source, 'svg', compact)).svgPages);
    this.lastSheet = { source, load };
    return load;
  }

  async compile(source: string, onProgress?: Progress) {
    const start = performance.now();
    const result = (data: ScoreData, method: DisplayText) => {
      const duration = performance.now() - start;
      performance.measure('pianora:score-ready', { start, detail: { method: display(method) } });
      return {
        ...data,
        compileSec: Number((duration / 1000).toFixed(2)),
        method,
      };
    };
    if (this.last?.source === source) return result(this.last.data, message('复用上次结果'));

    onProgress?.(message('正在准备浏览器 LilyPond 编译器…'), 5);
    this.progress = onProgress;
    try {
      await this.prepare();
      onProgress?.(message('正在提取演奏 MIDI 和琶音标记…'), 22);
      const { midi, rawAnnotations, chordText, ornamentText, expressionText } = await this.run(
        source,
        'midi',
      );
      const scoreMidi = new Midi(midi);
      const composer = source.match(/\bcomposer\s*=\s*"([^"]+)"/)?.[1] ?? '';
      const ornaments = readLilyOrnaments(scoreMidi, ornamentText, composer);
      const loadPages = this.sheetLoader(source);
      let writtenChords = readLilyChords(chordText, scoreMidi.header.ppq);
      // ChordNames follows printed order; playback MIDI may unfold voltas.
      if (writtenChords.length && source.includes('\\repeat')) {
        const score = readFollowScore(await loadPages());
        const order = performanceOrder(score, scoreMidi);
        if (order !== score.measures) {
          const marks = writtenChords;
          writtenChords = [];
          const whole = 4 * scoreMidi.header.ppq;
          let tick = 0;
          for (const bar of order) {
            const start = Math.round(bar.moment * whole);
            const end = Math.round(bar.end * whole);
            for (const mark of marks) {
              const stop = Math.min(mark.endTick ?? end, end);
              if (stop <= start || mark.tick >= end) continue;
              writtenChords.push({
                ...mark,
                tick: tick + Math.max(0, mark.tick - start),
                endTick: tick + stop - start,
              });
            }
            tick += end - start;
          }
        }
      }
      const ornamentEvents = ornamentText.trim().split('\n').filter(Boolean).length;
      const performanceMarks = lilyExpression(scoreMidi, source, expressionText);
      const mergedOrnaments = mergeGraceOrnaments(scoreMidi, performanceMarks, ornaments, composer);
      const data = {
        scoreMidi,
        expressionText,
        performanceMarks,
        midiBytes: midi,
        ornaments: mergedOrnaments,
        ornamentEvents,
        writtenChords,
        loadPages,
        rawAnnotations,
      };
      this.last = { source, data };
      return result(data, message('浏览器编译'));
    } finally {
      this.progress = undefined;
    }
  }
}

export const engine = new BrowserLilyPondEngine();
