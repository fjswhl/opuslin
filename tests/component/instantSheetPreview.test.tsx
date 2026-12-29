import { gzipSync } from 'node:zlib';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Midi } from '@tonejs/midi';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setLocale } from '@/i18n';
import { readFollowScore, type FollowScore } from '@/engine/followScore';
import { expectNoA11yViolations } from '../helpers/a11y';

const performForListeningMock = vi.fn();
const preparePieceMock = vi.fn();
const getPresetMock = vi.fn();
const loadPresetSourceMock = vi.fn();

vi.mock('@/engine/performance/client', () => ({
  prewarmRubatoWorker: vi.fn(async () => {}),
}));

vi.mock('@/engine/performance/listening', async () => {
  const actual = await vi.importActual<typeof import('@/engine/performance/listening')>(
    '@/engine/performance/listening',
  );
  return {
    ...actual,
    performForListening: (...args: unknown[]) => performForListeningMock(...args),
  };
});

vi.mock('@/engine/piece', () => ({
  preparePiece: (...args: unknown[]) => preparePieceMock(...args),
}));

vi.mock('@/engine/presets', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/engine/presets')>();
  return {
    ...actual,
    getPreset: (...args: unknown[]) => getPresetMock(...args),
    useScores: () => ({ items: [], next: null, loading: false, error: false, more: vi.fn() }),
  };
});

vi.mock('@/components/TransportBar', () => ({
  PlayerBar: () => null,
  SoundFields: () => null,
}));

vi.mock('@/components/RubatoStylePicker', () => ({
  RubatoStylePicker: () => null,
}));

vi.mock('@/components/music/useAlbumTracks', () => ({
  useAlbumTracks: () => null,
}));

vi.mock('@/components/music/PlaybackKeyboard', () => ({
  PlaybackKeyboard: () => <div data-testid="mock-playback-keyboard" />,
}));

vi.mock('@/components/repertoire/albumLookup', () => ({
  albumArt: () => undefined,
  albumTitle: () => undefined,
  scoreTitle: () => '',
  useScoreAlbum: () => undefined,
  useScoreAlbums: () => new Map(),
  useScoreArtwork: () => undefined,
}));

import { ScoreSidebar } from '@/components/ScoreSidebar';
import { FollowScorePanel } from '@/components/FollowScorePanel';
import { InstantSheetPreview } from '@/components/music/InstantSheetPreview';
import {
  clearEarlySheetCache,
  extractCatalogFile,
  fetchPrecompiledSheetEarly,
  peekResolvedSheet,
  precompiledSheetUrl,
} from '@/components/music/earlySheet';
import { openBook } from '@/components/music/standBook';
import { useScoreStore } from '@/store/useScoreStore';
import { useStudioStore } from '@/store/useStudioStore';
import * as scoreStoreMod from '@/store/useScoreStore';

const HASH_XML = 'a'.repeat(64);
const HASH_LY = 'b'.repeat(64);
const HASH_404 = 'c'.repeat(64);
const HASH_STAND = 'd'.repeat(64);

function makeFollowScore(rowCount = 4): FollowScore {
  const rows = Array.from({ length: rowCount }, (_, i) => ({
    page: 0,
    moment: i,
    end: i + 1,
    left: 10,
    right: 190,
    top: 10 + i * 30,
    bottom: 32 + i * 30,
  }));
  const measures = Array.from({ length: rowCount }, (_, i) => ({
    row: i,
    moment: i,
    end: i + 1,
    number: i + 1,
    left: 10,
    right: 190,
    anchors: [{ moment: i, x: 24 }],
  }));
  return {
    rows,
    measures,
    repeats: '',
    pages: [{ box: [0, 0, 210, 297] }],
  };
}

function makeXmlSvgPage(): string {
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297"><g class="vf-stave"><path d="M10 10H190"/></g></svg>';
}

function makeLilySvgPage(): string {
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297">' +
    '<g data-row-ink="1">' +
    '<g data-system="0" data-end="1" data-top="-4" data-bottom="4">' +
    '<g transform="translate(10, 20)"><line x1="0" y1="0" x2="180" y2="0"/></g>' +
    '<g transform="translate(10, 24)"><line x1="0" y1="0" x2="180" y2="0"/></g>' +
    '</g>' +
    '<g data-onset="0" data-measure="1:0"><g transform="translate(20, 22)"><path d="M0 0"/></g></g>' +
    '</g>' +
    '</svg>'
  );
}

function gzippedJsonResponse(payload: unknown, status = 200): Response {
  const bytes = gzipSync(Buffer.from(JSON.stringify(payload), 'utf8'));
  return new Response(new Uint8Array(bytes), {
    status,
    headers: { 'Content-Type': 'application/octet-stream' },
  });
}

function xmlBrotliDecodedJsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function makePianoMidi(): Midi {
  const midi = new Midi();
  const track = midi.addTrack();
  track.instrument.number = 0;
  track.addNote({ midi: 60, time: 0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 64, time: 0.5, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 67, time: 1.0, duration: 0.5, velocity: 0.7 });
  track.addNote({ midi: 72, time: 1.5, duration: 0.5, velocity: 0.7 });
  return midi;
}

describe('Instant sheet rendering & precompiled early sheet loader', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.history.pushState({}, '', '/editor');
    setLocale('zh-CN');
    clearEarlySheetCache();
    localStorage.clear();
    performForListeningMock.mockReset();
    preparePieceMock.mockReset();
    getPresetMock.mockReset();
    loadPresetSourceMock.mockReset();
    vi.spyOn(URL, 'createObjectURL').mockImplementation(() => 'blob:mock-sheet-row');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    if (typeof SVGElement !== 'undefined' && !('getCTM' in SVGElement.prototype)) {
      Object.defineProperty(SVGElement.prototype, 'getCTM', {
        configurable: true,
        writable: true,
        value: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
      });
    }
    useScoreStore.setState({
      loading: false,
      error: '',
      selectedPresetId: '',
      selectedPreset: null,
      lyCode: '',
      importedScore: null,
      originalFile: null,
      transposition: undefined,
      requestedShift: undefined,
      playOnReady: false,
      albumPlayback: undefined,
    });
    useStudioStore.setState({
      busy: false,
      progressPct: 0,
      errorMsg: '',
      takes: [],
      activeTakeId: '',
      activeTrack: 'final_restored',
      pianoReady: true,
      pianoLoading: false,
      loadSheetPages: null,
      scoreMidi: null,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    window.history.pushState({}, '', '/');
    vi.restoreAllMocks();
  });

  it('validates catalog URLs, fetches & registers XML FollowScore, validates LY data-row-ink, and negative-caches 404s', async () => {
    expect(extractCatalogFile(`/api/catalog/files/${HASH_XML}.mxl`)).toEqual({
      hash: HASH_XML,
      ext: 'mxl',
      format: 'xml',
    });
    expect(extractCatalogFile(`/api/catalog/files/${HASH_LY}.ly`)).toEqual({
      hash: HASH_LY,
      ext: 'ly',
      format: 'ly',
    });
    expect(extractCatalogFile('/assets/short_etude.ly')).toBeNull();
    expect(precompiledSheetUrl(HASH_XML, false)).toBe(
      `/api/catalog/precompiled/s1/${HASH_XML}.wide.bin`,
    );
    expect(precompiledSheetUrl(HASH_XML, true)).toBe(
      `/api/catalog/precompiled/s1/${HASH_XML}.compact.bin`,
    );
    expect(precompiledSheetUrl(HASH_XML, false, 'xml')).toBe(
      `/api/catalog/precompiled/s2/${HASH_XML}.wide.br`,
    );
    expect(precompiledSheetUrl(HASH_XML, true, 'xml')).toBe(
      `/api/catalog/precompiled/s2/${HASH_XML}.compact.br`,
    );

    const xmlLayout = makeFollowScore(4);
    const xmlPages = [makeXmlSvgPage()];
    const lyPages = [makeLilySvgPage()];

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url === `/api/catalog/precompiled/s2/${HASH_XML}.wide.br`) {
        return xmlBrotliDecodedJsonResponse({
          v: 's2',
          hash: HASH_XML,
          kind: 'wide',
          format: 'xml',
          pages: xmlPages,
          layout: xmlLayout,
        });
      }
      if (url === `/api/catalog/precompiled/s1/${HASH_LY}.wide.bin`) {
        return gzippedJsonResponse({
          v: 's1',
          hash: HASH_LY,
          kind: 'wide',
          format: 'ly',
          pages: lyPages,
        });
      }
      if (url === `/api/catalog/precompiled/s2/${HASH_404}.wide.br`) {
        return new Response('Not found', { status: 404 });
      }
      return new Response('Unexpected', { status: 500 });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const fetchedXml = await fetchPrecompiledSheetEarly(
      `/api/catalog/files/${HASH_XML}.mxl`,
      false,
    );
    expect(fetchedXml).toEqual(xmlPages);
    // XML layout was registered via registerFollowScore so readFollowScore returns it directly.
    expect(readFollowScore(fetchedXml!)).toEqual(xmlLayout);

    // Second call hits in-memory LRU with zero network requests.
    const cachedXml = await fetchPrecompiledSheetEarly(`/api/catalog/files/${HASH_XML}.mxl`, false);
    expect(cachedXml).toBe(fetchedXml);

    const fetchedLy = await fetchPrecompiledSheetEarly(`/api/catalog/files/${HASH_LY}.ly`, false);
    expect(fetchedLy).toEqual(lyPages);

    // 404 is negative-cached for the session.
    expect(
      await fetchPrecompiledSheetEarly(`/api/catalog/files/${HASH_404}.mxl`, false),
    ).toBeUndefined();
    expect(
      await fetchPrecompiledSheetEarly(`/api/catalog/files/${HASH_404}.mxl`, false),
    ).toBeUndefined();

    expect(
      fetchMock.mock.calls.filter(([u]) => String(u).includes(HASH_404)),
    ).toHaveLength(1);
    expect(
      fetchMock.mock.calls.filter(([u]) => String(u).includes(HASH_XML)),
    ).toHaveLength(1);
  });

  it('renders InstantSheetPreview with accessible status pill, Pianora pager buttons, and zero axe violations', async () => {
    const user = userEvent.setup();
    const score = makeFollowScore(4);
    const pages = [makeXmlSvgPage()];

    const { container } = render(
      <main>
        <InstantSheetPreview
          score={score}
          pages={pages}
          compact={false}
          bookTitle="Ballade No. 1"
          statusText="乐谱已就绪 · 正在准备钢琴演奏…"
        />
      </main>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('乐谱已就绪 · 正在准备钢琴演奏…');
    expect(container.querySelectorAll('svg.follow-system')).toHaveLength(2);
    expect(container.querySelectorAll('button:not([data-slot="button"])')).toHaveLength(0);

    const prevBtn = screen.getByRole('button', { name: '上一页' });
    const nextBtn = screen.getByRole('button', { name: '下一页' });
    expect(prevBtn).toBeDisabled();
    expect(nextBtn).toBeEnabled();

    await user.click(nextBtn);
    expect(prevBtn).toBeEnabled();
    expect(nextBtn).toBeDisabled();
    expect(container.querySelector('svg.follow-system')?.getAttribute('data-row')).toBe('3');

    await expectNoA11yViolations(container);
  });

  it('renders precompiled catalog sheet IMMEDIATELY while loading === true and hands off to FollowScorePanel with zero re-fetch and zero flash', async () => {
    const xmlLayout = makeFollowScore(4);
    const xmlPages = [makeXmlSvgPage()];
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === `/api/catalog/precompiled/s2/${HASH_XML}.wide.br`) {
        return xmlBrotliDecodedJsonResponse({
          v: 's2',
          hash: HASH_XML,
          kind: 'wide',
          format: 'xml',
          pages: xmlPages,
          layout: xmlLayout,
        });
      }
      return new Response('Not found', { status: 404 });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const preset = {
      number: 1,
      id: 'chopin_ballade_test',
      file: `${HASH_XML}.mxl`,
      name: '第一叙事曲',
      title: 'Ballade No. 1',
      composer: 'Frédéric Chopin',
      url: `/api/catalog/files/${HASH_XML}.mxl`,
    };

    // Phase 1: Preset metadata known, raw .mxl download still in flight (loading === true).
    useScoreStore.setState({
      loading: true,
      selectedPresetId: preset.id,
      selectedPreset: preset,
      originalFile: null,
      importedScore: null,
      lyCode: '',
    });

    const { container } = render(<ScoreSidebar publishableKey={null} />);

    await waitFor(() => {
      expect(container.querySelector('[data-instant-preview="true"]')).toBeInTheDocument();
    });
    expect(container.querySelector('.piece-pending')).toHaveAttribute('data-sheet-ready', 'true');
    const previewStatus = container.querySelector('.instant-sheet-status');
    expect(previewStatus).toHaveAttribute('role', 'status');
    expect(previewStatus).toHaveTextContent('乐谱已就绪 · 正在准备钢琴演奏…');
    expect(container.querySelectorAll('svg.follow-system')).toHaveLength(2);
    expect(preparePieceMock).not.toHaveBeenCalled();
    expect(performForListeningMock).not.toHaveBeenCalled();

    // Phase 2: Raw source finishes loading -> preparePiece resolves -> OpuslinRubato inference starts and reports 45%.
    const midi = makePianoMidi();
    const pieceLoadPagesSpy = vi.fn(async () => xmlPages);
    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      performanceMarks: new Map(),
      rawAnnotations: [],
      ornaments: [],
      writtenChords: [],
      loadPages: pieceLoadPagesSpy,
    });

    let finishRubato!: (perf: {
      notes: { p: number; s: number; d: number; v: number; scoreTime: number }[];
      pedals: [];
    }) => void;
    performForListeningMock.mockImplementation(
      (
        _midi: unknown,
        _src: unknown,
        _imp: unknown,
        onProgress?: (done: number, total: number, loading?: boolean) => void,
      ) => {
        onProgress?.(45, 100, true);
        return new Promise((resolve) => {
          finishRubato = resolve;
        });
      },
    );

    const mockFile = new File(['mock'], `${HASH_XML}.mxl`);
    act(() => {
      useScoreStore.setState({
        loading: false,
        originalFile: mockFile,
        importedScore: {
          kind: 'musicxml',
          fileName: `${HASH_XML}.mxl`,
          title: '第一叙事曲',
          composer: 'Frédéric Chopin',
          midi,
          rawAnnotations: [],
          noteCount: 4,
          barCount: 4,
          durationSec: 2,
          tempoBpm: 120,
          timeSig: '4/4',
          musicXmlText: '<score-partwise/>',
        },
      });
    });

    await waitFor(() => {
      expect(container.querySelector('.instant-sheet-status')).toHaveTextContent(
        '乐谱已就绪 · 正在加载表现力演奏 · 45%',
      );
    });
    // Preview stayed mounted across loading=true -> loading=false (even with non-null catalog originalFile!).
    expect(container.querySelector('[data-instant-preview="true"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '先听原谱' })).toBeInTheDocument();

    // Phase 3: OpuslinRubato finishes -> seamless handoff to MusicDesk / FollowScorePanel.
    act(() => {
      finishRubato({
        notes: [
          { p: 60, s: 0, d: 0.5, v: 76, scoreTime: 0 },
          { p: 64, s: 0.5, d: 0.5, v: 78, scoreTime: 0.5 },
          { p: 67, s: 1.0, d: 0.5, v: 80, scoreTime: 1.0 },
          { p: 72, s: 1.5, d: 0.5, v: 82, scoreTime: 1.5 },
        ],
        pedals: [],
      });
    });

    await waitFor(() => {
      expect(container.querySelector('[data-instant-preview="true"]')).not.toBeInTheDocument();
      expect(container.querySelector('.music-desk:not(.piece-pending)')).toBeInTheDocument();
    });

    // Zero re-fetch / re-engraving of piece.loadPages; resolved pages were handed off synchronously!
    expect(pieceLoadPagesSpy).not.toHaveBeenCalled();
    const installedLoader = useStudioStore.getState().loadSheetPages;
    expect(installedLoader).toBeTruthy();
    const resolved = peekResolvedSheet(installedLoader, false);
    expect(resolved?.sources).toStrictEqual(xmlPages);
    expect(await installedLoader!(false)).toBe(resolved?.sources);
    expect(resolved?.previewed).toBe(true);

    // FollowScorePanel renders the sheet immediately with no loading spinner and suppressed blink animation.
    expect(screen.queryByText('正在准备随奏谱…')).not.toBeInTheDocument();
    const systemsEl = container.querySelector('.follow-systems') as HTMLElement | null;
    expect(systemsEl).not.toBeNull();
    expect(systemsEl?.style.animation).toBe('none');
  });

  it('shows piece.loadPages immediately while performForListening is still pending for non-precompiled scores', async () => {
    const midi = makePianoMidi();
    const lyPages = [makeLilySvgPage()];
    const loadPagesSpy = vi.fn(async () => lyPages);

    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      performanceMarks: new Map(),
      rawAnnotations: [],
      ornaments: [],
      writtenChords: [],
      loadPages: loadPagesSpy,
    });
    performForListeningMock.mockImplementation(() => new Promise(() => {}));

    useScoreStore.setState({
      loading: false,
      selectedPresetId: 'custom',
      selectedPreset: null,
      lyCode: '\\score { { c\'4 d\' e\' f\' } \\midi {} }',
      importedScore: null,
      originalFile: null,
    });

    const { container } = render(<ScoreSidebar publishableKey={null} />);

    await waitFor(() => {
      expect(container.querySelector('[data-instant-preview="true"]')).toBeInTheDocument();
    });
    expect(loadPagesSpy).toHaveBeenCalledTimes(1);
    const previewStatus = container.querySelector('.instant-sheet-status');
    expect(previewStatus).toHaveAttribute('role', 'status');
    expect(previewStatus).toHaveTextContent('乐谱已就绪');
    expect(screen.getByRole('button', { name: '先听原谱' })).toBeInTheDocument();
  });

  it('does NOT fetch or display un-transposed early sheet when requestedShift or rememberedShift is active', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      xmlBrotliDecodedJsonResponse({
        v: 's2',
        hash: HASH_XML,
        kind: 'wide',
        format: 'xml',
        pages: [makeXmlSvgPage()],
        layout: makeFollowScore(2),
      }),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const preset = {
      number: 1,
      id: 'transposed_piece',
      file: `${HASH_XML}.mxl`,
      name: '移调作品',
      composer: 'Chopin',
      url: `/api/catalog/files/${HASH_XML}.mxl`,
    };

    // Case A: explicit requestedShift
    useScoreStore.setState({
      loading: true,
      selectedPresetId: preset.id,
      selectedPreset: preset,
      requestedShift: { semitones: 2 },
    });

    const { container, unmount } = render(<ScoreSidebar publishableKey={null} />);
    await new Promise((r) => setTimeout(r, 40));
    expect(
      fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/catalog/precompiled/')),
    ).toHaveLength(0);
    expect(container.querySelector('[data-instant-preview="true"]')).not.toBeInTheDocument();
    unmount();

    // Case B: rememberedShift in localStorage
    localStorage.setItem('opuslin.key.catalog:remembered_piece', '-3');
    useScoreStore.setState({
      loading: true,
      selectedPresetId: 'remembered_piece',
      selectedPreset: { ...preset, id: 'remembered_piece' },
      requestedShift: undefined,
    });

    const second = render(<ScoreSidebar publishableKey={null} />);
    await new Promise((r) => setTimeout(r, 40));
    expect(
      fetchMock.mock.calls.filter(([u]) => String(u).includes('/api/catalog/precompiled/')),
    ).toHaveLength(0);
    expect(second.container.querySelector('[data-instant-preview="true"]')).not.toBeInTheDocument();
  });

  it('hydrates FollowScorePanel synchronously without loading state when pages are pre-registered', () => {
    const xmlLayout = makeFollowScore(2);
    const xmlPages = [makeXmlSvgPage()];
    const midi = makePianoMidi();
    const baseLoader = vi.fn(async () => xmlPages);
    const wrapped = vi.fn(async () => xmlPages);

    useStudioStore.setState({
      scoreMidi: midi,
      takes: [
        {
          id: 'take-sync',
          label: 'Take 1',
          subtitle: '',
          seed: 1,
          model: 'rubato',
          rawNotes: [{ p: 60, s: 0, d: 0.5, v: 70, scoreTime: 0 }],
          rawDuration: 2,
          restoredNotes: [{ p: 60, s: 0, d: 0.5, v: 70, scoreTime: 0 }],
          restoredDuration: 2,
          arpeggios: [],
        },
      ],
      activeTakeId: 'take-sync',
      activeTrack: 'final_restored',
      loadSheetPages: wrapped,
    });

    // Without pre-registration, FollowScorePanel shows loading first
    const first = render(<FollowScorePanel onTimeline={() => {}} />);
    expect(screen.getByText('正在准备随奏谱…')).toBeInTheDocument();
    first.unmount();

    // With pre-registration via wrapWithResolvedPages / rememberResolvedSheet, FollowScorePanel renders immediately
    const resolvedMap = new Map([
      [false, { sources: xmlPages, score: xmlLayout, previewed: true }],
    ]);
    return import('@/components/music/earlySheet').then(({ wrapWithResolvedPages }) => {
      const preloaded = wrapWithResolvedPages(baseLoader, resolvedMap);
      useStudioStore.setState({ loadSheetPages: preloaded });
      const second = render(<FollowScorePanel onTimeline={() => {}} />);
      expect(screen.queryByText('正在准备随奏谱…')).not.toBeInTheDocument();
      expect(second.container.querySelectorAll('svg.follow-system')).toHaveLength(2);
      expect(baseLoader).not.toHaveBeenCalled();
    });
  });

  it('starts precompiled sheet fetch in parallel with loadPresetSource inside standBook.openBook', async () => {
    const xmlLayout = makeFollowScore(2);
    const xmlPages = [makeXmlSvgPage()];
    const midi = makePianoMidi();
    const events: string[] = [];

    const preset = {
      number: 1,
      id: 'stand_catalog_piece',
      file: `${HASH_STAND}.mxl`,
      name: 'Stand Test',
      composer: 'Bach',
      url: `/api/catalog/files/${HASH_STAND}.mxl`,
    };
    getPresetMock.mockResolvedValue(preset);

    let resolveSource!: (val: { lyCode: string; importedScore: null; originalFile: null }) => void;
    vi.spyOn(scoreStoreMod, 'loadPresetSource').mockImplementation(
      () =>
        new Promise((resolve) => {
          events.push('loadPresetSource:start');
          resolveSource = resolve;
        }),
    );

    const pieceLoadPagesSpy = vi.fn(async () => xmlPages);
    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      performanceMarks: new Map(),
      rawAnnotations: [],
      ornaments: [],
      writtenChords: [],
      loadPages: pieceLoadPagesSpy,
    });

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === `/api/catalog/precompiled/s2/${HASH_STAND}.wide.br`) {
        events.push('precompiledSheet:fetch');
        return xmlBrotliDecodedJsonResponse({
          v: 's2',
          hash: HASH_STAND,
          kind: 'wide',
          format: 'xml',
          pages: xmlPages,
          layout: xmlLayout,
        });
      }
      return new Response('Not found', { status: 404 });
    }) as typeof fetch;

    const controller = new AbortController();
    const bookPromise = openBook(
      { mode: 'score', id: preset.id },
      true,
      false,
      controller.signal,
    );

    // Precompiled sheet fetch must start BEFORE loadPresetSource resolves!
    await waitFor(() => {
      expect(events).toContain('precompiledSheet:fetch');
      expect(events).toContain('loadPresetSource:start');
    });

    resolveSource({ lyCode: '', importedScore: null, originalFile: null });
    const book = await bookPromise;

    expect(book.pages).toEqual(xmlPages);
    expect(book.rows).toHaveLength(2);
    expect(pieceLoadPagesSpy).not.toHaveBeenCalled();
  });

  it('falls back to piece.loadPages cleanly in standBook.openBook when precompiled sheet returns 404', async () => {
    const xmlLayout = makeFollowScore(2);
    const fallbackPages = [makeLilySvgPage()];
    const midi = makePianoMidi();
    const preset = {
      number: 1,
      id: 'stand_404_piece',
      file: `${HASH_404}.ly`,
      name: 'Fallback Stand Test',
      composer: 'Bach',
      url: `/api/catalog/files/${HASH_404}.ly`,
    };
    getPresetMock.mockResolvedValue(preset);
    vi.spyOn(scoreStoreMod, 'loadPresetSource').mockResolvedValue({
      lyCode: '\\score { { c\'4 } \\midi {} }',
      importedScore: null,
      originalFile: null,
    });
    const pieceLoadPagesSpy = vi.fn(async () => fallbackPages);
    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      performanceMarks: new Map(),
      rawAnnotations: [],
      ornaments: [],
      writtenChords: [],
      loadPages: pieceLoadPagesSpy,
    });
    globalThis.fetch = vi.fn(async () => new Response('Not found', { status: 404 })) as typeof fetch;

    const controller = new AbortController();
    const book = await openBook({ mode: 'score', id: preset.id }, true, false, controller.signal);
    expect(pieceLoadPagesSpy).toHaveBeenCalledTimes(1);
    expect(book.pages).toEqual(fallbackPages);
    expect(book.rows.length).toBeGreaterThan(0);
    expect(xmlLayout.rows.length).toBe(2);
  });

  it('clears Piece A preview immediately when switching to Piece B and supports Play Original from preview', async () => {
    const user = userEvent.setup();
    const xmlLayout = makeFollowScore(2);
    const xmlPages = [makeXmlSvgPage()];
    const midi = makePianoMidi();

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === `/api/catalog/precompiled/s2/${HASH_XML}.wide.br`) {
        return xmlBrotliDecodedJsonResponse({
          v: 's2',
          hash: HASH_XML,
          kind: 'wide',
          format: 'xml',
          pages: xmlPages,
          layout: xmlLayout,
        });
      }
      return new Response('Not found', { status: 404 });
    }) as typeof fetch;

    const pieceLoadPagesSpy = vi.fn(async () => xmlPages);
    preparePieceMock.mockResolvedValue({
      scoreMidi: midi,
      performanceMarks: new Map(),
      rawAnnotations: [],
      ornaments: [],
      writtenChords: [],
      loadPages: pieceLoadPagesSpy,
    });
    performForListeningMock.mockImplementation(
      (_midi: unknown, _src: unknown, _imp: unknown, _prog: unknown, signal?: AbortSignal) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        }),
    );

    const presetA = {
      number: 1,
      id: 'piece_a',
      file: `${HASH_XML}.mxl`,
      name: 'Piece A',
      composer: 'Chopin',
      url: `/api/catalog/files/${HASH_XML}.mxl`,
    };
    useScoreStore.setState({
      loading: false,
      selectedPresetId: presetA.id,
      selectedPreset: presetA,
      originalFile: new File(['a'], `${HASH_XML}.mxl`),
      importedScore: {
        kind: 'musicxml',
        fileName: `${HASH_XML}.mxl`,
        title: 'Piece A',
        composer: 'Chopin',
        midi,
        rawAnnotations: [],
        noteCount: 4,
        barCount: 2,
        durationSec: 2,
        tempoBpm: 120,
        timeSig: '4/4',
        musicXmlText: '<score-partwise/>',
      },
    });

    const { container } = render(<ScoreSidebar publishableKey={null} />);

    await waitFor(() => {
      expect(container.querySelector('[data-instant-preview="true"]')).toBeInTheDocument();
    });

    // Clicking "先听原谱" aborts Rubato and immediately promotes the previewed sheet to live MusicDesk.
    await user.click(screen.getByRole('button', { name: '先听原谱' }));
    await waitFor(() => {
      expect(container.querySelector('.music-desk:not(.piece-pending)')).toBeInTheDocument();
    });
    expect(pieceLoadPagesSpy).not.toHaveBeenCalled();

    // Switching to Piece B clears Piece A immediately without showing stale Piece A preview.
    act(() => {
      useScoreStore.setState({
        loading: true,
        selectedPresetId: 'piece_b',
        selectedPreset: null,
        originalFile: null,
        importedScore: null,
        lyCode: '',
      });
    });

    await waitFor(() => {
      expect(container.querySelector('[data-instant-preview="true"]')).not.toBeInTheDocument();
      expect(container.querySelector('.preparing-score')).toBeInTheDocument();
    });
  });
});
