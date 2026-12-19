import { isCompactAudioDevice, playbackContext } from './playbackContext';
import { loadKeyBank, type KeyBank } from './keyBank';
import { finishStart } from '../store/playbackMetrics';
import { releaseCC, releaseChannel } from './performance/playback';
import { LocalizedError, t, message, type DisplayText } from '../i18n';
import type { WorkletSynthesizer } from 'spessasynth_lib';
import { Midi } from '@tonejs/midi';
import { releaseUrl, soundfonts } from './assetRelease';
import { assetLoadMessage, downloadBytes } from './download';
import type { AssetProgress } from './assetPacks';
import type { SimpleNote } from './arpeggio';
import { notesToMidiBytes } from './takeMidi';

// AudioWorklet requests are absent from Resource Timing. On a direct first
// visit, also pass the requested module through the worker once it takes over.
function addWorklet(ctx: BaseAudioContext, path: string) {
  if (import.meta.env.PROD && 'serviceWorker' in navigator && !navigator.serviceWorker.controller) {
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      void fetch(path, { priority: 'low' }).catch(() => {});
    }, { once: true });
  }
  return ctx.audioWorklet.addModule(path);
}

// SoundFont has no sample-offset control. Keep the softer attack of resumed
// piano voices separate from new attacks (and away from drum channel 9).
// Channels 0..4 = normal attacks, 10..14 = resumed attacks, 15 = silent SF3 pre-decode.
const resumeChannel = 10;
const warmupChannel = 15;

// Compact SF3 banks (such as the default 3.8 MB Abbey Steinway D) are decoded
// once to 16-bit PCM SF2 in a background Web Worker so the real-time AudioWorklet
// never blocks on synchronous Vorbis decoding. Larger 20-38 MB banks stay SF3
// with a bounded decodedSampleBudget to stay safe on iOS/iPadOS memory limits.
const SF3_WORKER_DECOMPRESS_MAX_BYTES = 8 * 1024 * 1024;
const SOFT_CLIP_DRIVE = 4.0;

let softClipCurveCache: Float32Array<ArrayBuffer> | undefined;

/**
 * Odd-length C1-continuous soft-peak transfer curve over input range
 * [-SOFT_CLIP_DRIVE, +SOFT_CLIP_DRIVE] (pre-scaled by 1 / SOFT_CLIP_DRIVE into
 * Web Audio's [-1, +1] WaveShaper domain).
 * - Linear (bit-transparent, zero harmonics) up to |x| <= 0.72 (-2.85 dBFS).
 * - Smooth tanh knee asymptotically approaching +/-0.94 above 0.72 so transient
 *   peaks up to +12 dBFS can never hard-clip at iOS CoreAudio / DAC output.
 */
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (softClipCurveCache) return softClipCurveCache;
  const size = 4097;
  const mid = (size - 1) / 2;
  const knee = 0.72;
  const ceiling = 0.94;
  const headroom = ceiling - knee;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i++) {
    const u = (i - mid) / mid;
    const x = u * SOFT_CLIP_DRIVE;
    const ax = Math.abs(x);
    const y = ax <= knee ? ax : knee + headroom * Math.tanh((ax - knee) / headroom);
    curve[i] = x < 0 ? -y : y;
  }
  curve[mid] = 0;
  softClipCurveCache = curve;
  return curve;
}

function decompressSf3ToPcm(sf3Buffer: ArrayBuffer): Promise<ArrayBuffer> {
  if (typeof Worker === 'undefined') {
    return Promise.reject(new Error('Web Worker unavailable'));
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const worker = new Worker(new URL('./sf3DecodeWorker.ts', import.meta.url), {
      type: 'module',
    });
    const cleanup = () => {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
    };
    worker.onmessage = (event: MessageEvent<{ id: number; buffer?: ArrayBuffer; error?: string }>) => {
      const data = event.data;
      cleanup();
      if (data?.buffer) resolve(data.buffer);
      else reject(new Error(data?.error || 'SF3 decompression failed'));
    };
    worker.onerror = (event) => {
      cleanup();
      reject(new Error(event.message || 'SF3 decoder worker error'));
    };
    const copy = sf3Buffer.slice(0);
    worker.postMessage({ id: 1, buffer: copy }, [copy]);
  });
}

export interface PianoPresetSpec {
  id: string;
  name: string;
  shortName: string;
  desc: string;
  engine: 'sf2' | 'preview';
  sf2Url?: string;
  sizeLabel?: string;
  multiChannel?: boolean;
}

interface PedalEvent {
  time: number;
  down: boolean;
}

/**
 * Derives damper-pedal down/up transitions from pedal-extended notes so
 * SympatheticResonanceProcessor opens its undamped string halo accurately
 * during both live playback and offline WAV rendering.
 */
function derivePedalEvents(notes: SimpleNote[]): PedalEvent[] {
  const spans: Array<[number, number]> = [];
  for (const n of notes) {
    if (n.ch === 9) continue;
    const extended = n.keyDuration !== undefined && n.d > n.keyDuration + 0.03;
    const partial = (n.pedalRelease ?? 0) > 0.05;
    if (!extended && !partial) continue;
    const start = Math.max(0, n.s + (n.keyDuration ?? 0.03));
    const end = n.s + Math.max(0.06, n.d);
    if (end > start + 0.02) spans.push([start, end]);
  }
  if (!spans.length) return [];
  spans.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [spans[0]];
  for (let i = 1; i < spans.length; i++) {
    const prev = merged[merged.length - 1];
    if (spans[i][0] <= prev[1] + 0.06) {
      if (spans[i][1] > prev[1]) prev[1] = spans[i][1];
    } else {
      merged.push(spans[i]);
    }
  }
  const events: PedalEvent[] = [];
  for (const [start, end] of merged) {
    events.push({ time: start, down: true }, { time: end, down: false });
  }
  return events;
}

export interface HallIrSpec {
  id: string;
  name: string;
  shortName: string;
  url: string;
}

export const HALL_IR_PRESETS: HallIrSpec[] = [
  {
    id: 'musikverein',
    get name() { return t("维也纳金色大厅 (Musikverein)"); },
    get shortName() { return t("维也纳金色大厅"); },
    url: '/irs/musikverein_hall.wav',
  },
  {
    id: 'french_salon',
    get name() { return t("18 世纪法式沙龙"); },
    get shortName() { return t("法式沙龙"); },
    url: '/irs/french_salon.wav',
  },
  {
    id: 'la_scala',
    get name() { return t("米兰斯卡拉歌剧院 (La Scala)"); },
    get shortName() { return t("斯卡拉歌剧院"); },
    url: '/irs/la_scala_opera.wav',
  },
  {
    id: 'st_nicolaes',
    get name() { return t("圣尼古拉大教堂（深邃长混响）"); },
    get shortName() { return t("圣尼古拉大教堂"); },
    url: '/irs/st_nicolaes_church.wav',
  },
];

export const PREVIEW_TIMBRE_ID = 'piano_preview';
export const PIANO_PRESETS: PianoPresetSpec[] = [
  {
    id: 'abbey_steinway_d',
    get name() { return t("Abbey Road 施坦威 Model D（3.8 MB）"); },
    shortName: 'Abbey Steinway D',
    get desc() { return t("Abbey Road 录音棚施坦威 Model D 音乐会大三角（SF3 轻量快开）"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.abbey),
    sizeLabel: '3.8 MB',
  },
  {
    id: 'nice_steinway_v38',
    get name() { return t("Nice Steinway v3.8 音乐会三角（21 MB）"); },
    shortName: 'Nice Steinway v3.8',
    get desc() { return t("多力度立体声音乐会施坦威采样（SF3），音色温润细腻"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.nice),
    sizeLabel: '21 MB',
  },
  {
    id: 'chateau_grand_v22',
    get name() { return t("Chateau Grand v2.2 欧式大三角（24 MB）"); },
    shortName: 'Chateau Grand v2.2',
    get desc() { return t("5 力度层欧式木质音乐会大三角（SF3），低频浑厚温润"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.chateau),
    sizeLabel: '24 MB',
  },
  {
    id: 'fazioli_f308',
    get name() { return t("Fazioli F308 旗舰大三角（28 MB）"); },
    get shortName() { return t("Fazioli F308 大三角"); },
    get desc() { return t("意大利 3.08 米 Fazioli F308 旗舰大三角（SF3），动态宽广通透"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.fazioli),
    sizeLabel: '28 MB',
  },
  {
    id: 'salamander_c5',
    get name() { return t("雅马哈 C5 三角（Salamander · 23 MB）"); },
    get shortName() { return t("Yamaha C5 三角"); },
    get desc() { return t("AKG C414 实录 8 力度层大三角（SF3），音准校准并搭配琴弦共鸣与音乐厅混响"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.salamander),
    sizeLabel: '23 MB',
  },
  {
    id: PREVIEW_TIMBRE_ID,
    get name() { return t("轻量试听钢琴"); },
    get shortName() { return t("轻量试听钢琴"); },
    get desc() { return t("使用同一架施坦威的轻量采样，长音会较早淡出。"); },
    engine: 'preview',
  },
  {
    id: 'musescore_general_gm',
    get name() { return t("MuseScore 全乐器 GM 合奏（38 MB）"); },
    get shortName() { return t("全乐器 GM 合奏"); },
    get desc() { return t("全套 128 种 GM 乐器与打击乐，适合多乐器扒谱原声回放"); },
    engine: 'sf2',
    sf2Url: releaseUrl(soundfonts.gm),
    sizeLabel: '38 MB',
    multiChannel: true,
  },
];

/** Multi-instrument General MIDI preset (128 instruments + drums). */
export const GM_TIMBRE_ID = 'musescore_general_gm';

/** Timbre preselected on first load: compact SF3 Abbey Road Steinway D (~3.8 MB). */
export const DEFAULT_TIMBRE_ID = 'abbey_steinway_d';
export const DEFAULT_TIMBRE =
  PIANO_PRESETS.find((preset) => preset.id === DEFAULT_TIMBRE_ID) ?? PIANO_PRESETS[0];

interface ActivePreviewVoice {
  src: AudioBufferSourceNode;
  gain: GainNode;
  midi: number;
  stopAt: number;
}

async function downloadSf2(
  spec: PianoPresetSpec,
  onProgress?: AssetProgress,
): Promise<ArrayBuffer> {
  const url = spec.sf2Url;
  if (!url) throw new LocalizedError("音色 {0} 缺少音源地址", spec.shortName);

  return (await downloadBytes(url, onProgress)).buffer;
}

export class StudioGrandPianoPlayer {
  // Unified Master Acoustic AudioContext & Chain
  // dryBus ──┬──► sympNode (AudioWorklet) ──► sympWetGain ──┐
  //          └──────────────────────────────────────────────┴──► sumBus ──┬──► directGain ──────────────┐
  //                                                                       └──► hallHp ──► convolver ──► hallWetGain ──┴──► monitor gain + limiter ──► destination
  private ctx: AudioContext | null = null;
  private dryBus: GainNode | null = null;
  private sympNode: AudioWorkletNode | null = null;
  private sympWetGain: GainNode | null = null;
  private sumBus: GainNode | null = null;
  private directGain: GainNode | null = null;
  private hallConvolver: ConvolverNode | null = null;
  private hallWetGain: GainNode | null = null;
  private masterInitPromise: Promise<void> | null = null;

  // Real Concert Hall IR cache (raw ArrayBuffer for both live & offline contexts)
  private irRawCache = new Map<string, ArrayBuffer>();
  public activeHallId = 'musikverein';

  // Engine A: Instant Lightweight Preview Key Bank (bundled stereo samples)
  private activeVoices: ActivePreviewVoice[] = [];

  // Engine B: SpessaSynth AudioWorklet SoundFont2/3 Engine (routed DRY into Master Acoustic Chain)
  private sfSynth: WorkletSynthesizer | null = null;
  // Retain just the active bank for offline WAV export. Released instruments
  // can be reconstructed from the verified, compressed parts on disk.
  private sf2Bank?: { id: string; buffer: ArrayBuffer };
  private activeBankIsPcm = false;
  private warmedKeys = new Set<string>();
  private loadGeneration = 0;
  private activeMultiChannel = false;
  private channelPrograms = new Int16Array(16).fill(-1);

  public activePresetId = DEFAULT_TIMBRE_ID;
  private preview?: KeyBank;
  public activeEngine: PianoPresetSpec['engine'] = 'sf2';
  public ready = false;
  public isPlaying = false;

  private reverbWet = 0.28;
  private resonanceAmount = 0.55;
  private offsetSec = 0;
  private startPerfMs = 0;
  private timer: number | null = null;
  private pendingTimers = new Set<number>();
  private nextIdx = 0;
  private nextPedalIdx = 0;
  private pedalEvents: PedalEvent[] = [];
  private lastScheduledSec = -1;
  private notes: SimpleNote[] = [];
  private duration = 0;
  private onEnd?: () => void;
  /** Natural end of a whole score. Manual stops never advance an album. */
  onScoreEnd?: () => void;
  private playRequest = 0;

  // =========================================================================
  // Master Acoustic Chain Initialization (Sympathetic Worklet + Real Hall IR)
  // =========================================================================
  // A manual note must unlock audio inside the gesture, even on the MP3
  // player where no SoundFont, effects or transport have been initialized.
  audioContext(): AudioContext {
    return this.ctx ??= playbackContext();
  }

  private async ensureMasterChain(): Promise<AudioContext> {
    if (this.ctx && this.dryBus && this.hallConvolver) {
      return this.ctx;
    }
    if (this.masterInitPromise) {
      await this.masterInitPromise;
      return this.ctx!;
    }

    this.masterInitPromise = (async () => {
      // Opening the system audio device for the first time can synchronously
      // stall a frame. Keep downloading the bank in parallel, but let a page
      // turn already on screen finish before creating the audio graph.
      const turn = typeof document !== 'undefined'
        ? (document as Document & { activeViewTransition?: ViewTransition }).activeViewTransition
        : undefined;
      if (turn) await turn.finished.catch(() => {});
      const ctx = this.audioContext();

      const dryBus = ctx.createGain();
      dryBus.gain.value = 1.0;

      const sumBus = ctx.createGain();
      sumBus.gain.value = 1.0;

      const sympWetGain = ctx.createGain();
      sympWetGain.gain.value = this.resonanceAmount;

      const compact = isCompactAudioDevice();

      // Load our custom AudioWorklet sympathetic string & soundboard resonance processor
      try {
        await addWorklet(ctx, '/audio/sympathetic_resonance.js');
        const sympNode = new AudioWorkletNode(ctx, 'sympathetic-resonance-processor', {
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [2],
          processorOptions: { maxSlots: compact ? 16 : 28 },
        });
        dryBus.connect(sympNode);
        sympNode.connect(sympWetGain);
        sympWetGain.connect(sumBus);
        this.sympNode = sympNode;
      } catch (err) {
        console.warn('Sympathetic resonance worklet unavailable, falling back to direct chain:', err);
      }

      // Direct dry path (zero latency, phase-clean)
      dryBus.connect(sumBus);

      // Real Concert Hall Convolution Reverb branch with 90 Hz mud-cut highpass
      const directGain = ctx.createGain();
      directGain.gain.value = 1.0;

      const hallHp = ctx.createBiquadFilter();
      hallHp.type = 'highpass';
      hallHp.frequency.value = 90;
      hallHp.Q.value = 0.707;

      const convolver = ctx.createConvolver();
      convolver.normalize = true;

      const hallWetGain = ctx.createGain();
      hallWetGain.gain.value = this.reverbWet;

      // Monitor gain + gentle musical compressor + zero-latency true-peak soft
      // clipper. Keeps speakers loud enough without letting fast hammer transients
      // or WebKit DynamicsCompressor makeup gain hard-clip at the OS DAC.
      const monitor = ctx.createGain();
      monitor.gain.value = 10 ** (2.5 / 20);
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 14;
      limiter.ratio.value = 3.0;
      limiter.attack.value = 0.005;
      limiter.release.value = 0.18;

      const clipPre = ctx.createGain();
      clipPre.gain.value = 1 / SOFT_CLIP_DRIVE;
      const softClipper = ctx.createWaveShaper();
      softClipper.curve = getSoftClipCurve();
      softClipper.oversample = compact ? 'none' : '2x';

      // Final true-peak ceiling (~ -0.9 dBFS max: 0.94 * 0.96 = 0.902).
      const output = ctx.createGain();
      output.gain.value = 0.96;

      sumBus.connect(directGain);
      directGain.connect(monitor);

      sumBus.connect(hallHp);
      hallHp.connect(convolver);
      convolver.connect(hallWetGain);
      hallWetGain.connect(monitor);

      monitor.connect(limiter);
      limiter.connect(clipPre);
      clipPre.connect(softClipper);
      softClipper.connect(output);
      output.connect(ctx.destination);

      this.dryBus = dryBus;
      this.sympWetGain = sympWetGain;
      this.sumBus = sumBus;
      this.directGain = directGain;
      this.hallConvolver = convolver;
      this.hallWetGain = hallWetGain;

      // Load default real concert hall IR
      await this.loadHallIr(this.activeHallId);
    })();

    await this.masterInitPromise;
    return this.ctx!;
  }

  private async fetchIrRaw(hallId: string): Promise<ArrayBuffer> {
    const cached = this.irRawCache.get(hallId);
    if (cached) return cached;
    const spec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
    const resp = await fetch(spec.url);
    if (!resp.ok) throw new LocalizedError("无法加载音乐厅脉冲响应 {0}", spec.url);
    const ab = await resp.arrayBuffer();
    this.irRawCache.set(spec.id, ab);
    return ab;
  }

  async loadHallIr(hallId: string): Promise<HallIrSpec> {
    const spec = HALL_IR_PRESETS.find((h) => h.id === hallId) ?? HALL_IR_PRESETS[0];
    this.activeHallId = spec.id;
    const ab = await this.fetchIrRaw(spec.id);
    if (this.ctx && this.hallConvolver) {
      const decoded = await this.ctx.decodeAudioData(ab.slice(0));
      this.hallConvolver.buffer = decoded;
    }
    return spec;
  }

  setReverbWet(v: number) {
    this.reverbWet = Math.max(0, Math.min(0.85, v));
    if (this.hallWetGain && this.ctx) {
      this.hallWetGain.gain.setTargetAtTime(this.reverbWet, this.ctx.currentTime, 0.02);
    }
  }

  setResonanceAmount(v: number) {
    this.resonanceAmount = Math.max(0, Math.min(1.2, v));
    if (this.sympWetGain && this.ctx) {
      this.sympWetGain.gain.setTargetAtTime(this.resonanceAmount, this.ctx.currentTime, 0.02);
    }
  }

  // =========================================================================
  // Engine A: Instant Lightweight Preview Key Bank (same default Yamaha C5)
  // =========================================================================
  private triggerPreviewNote(
    targetCtx: BaseAudioContext,
    dest: AudioNode,
    midi: number,
    vel: number,
    startTime: number,
    durSec: number,
    trackLive: boolean,
    pedalRelease = 0,
    elapsed = 0,
  ) {
    const sample = this.preview?.find(zone => midi >= zone.min && midi <= zone.max);
    if (!sample) return;
    const playbackRate = 2 ** ((midi - sample.root) / 12);
    const gain = 0.31 * (vel / 72) ** 1.5;
    const buf = sample.buffer;
    const offset = sample.offset + elapsed * playbackRate;
    if (offset >= buf.duration) return;

    const src = targetCtx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = playbackRate;

    const env = targetCtx.createGain();
    if (elapsed) {
      env.gain.setValueAtTime(0, startTime);
      env.gain.linearRampToValueAtTime(gain, startTime + Math.min(.012, durSec));
    } else env.gain.setValueAtTime(gain, startTime);

    // Realistic pitch-dependent felt damper release time (longer in bass, crisp in treble)
    const pitchNorm = Math.max(0, Math.min(1, (midi - 21) / 87));
    const releaseSec = (0.32 - 0.16 * pitchNorm) * (1 + 2.5 * pedalRelease);
    const relStart = startTime + (elapsed ? durSec : Math.max(0.05, durSec));
    const stopAt = relStart + releaseSec + 0.04;

    env.gain.setValueAtTime(gain, relStart);
    env.gain.exponentialRampToValueAtTime(0.0008, relStart + releaseSec);
    env.gain.linearRampToValueAtTime(0, stopAt);

    src.connect(env);
    env.connect(dest);

    src.start(startTime, offset);
    src.stop(stopAt + 0.01);

    if (trackLive) {
      const vObj: ActivePreviewVoice = { src, gain: env, midi, stopAt };
      this.activeVoices.push(vObj);
      src.onended = () => {
        const idx = this.activeVoices.indexOf(vObj);
        if (idx !== -1) this.activeVoices.splice(idx, 1);
      };
    }
  }

  // =========================================================================
  // Engine B: SpessaSynth AudioWorklet SoundFont2 (Dry -> Master Acoustic Chain)
  // =========================================================================
  private async ensureSf2Worklet(): Promise<WorkletSynthesizer> {
    const ctx = await this.ensureMasterChain();
    if (this.sfSynth) {
      if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
      return this.sfSynth;
    }
    const compact = isCompactAudioDevice();
    await addWorklet(ctx, '/spessa/spessasynth_processor.min.js');
    const { WorkletSynthesizer } = await import('spessasynth_lib');
    const synth = new WorkletSynthesizer(ctx, {
      eventsEnabled: false,
      convolverMode: false,
      decodedSampleBudget: compact ? 160 * 1024 * 1024 : 384 * 1024 * 1024,
    });
    // Route SpessaSynth DRY into our Master Acoustic Chain (Sympathetic Worklet + Real Concert Hall IR)
    synth.connect(this.dryBus!);
    await synth.isReady;
    // Our own Hall IR + Sympathetic Worklet handle space; disabling built-in
    // GS/XG reverb & chorus cuts AudioWorklet DSP load nearly in half.
    synth.setSystemParameter('effectsEnabled', false);
    synth.setSystemParameter('voiceCap', compact ? 96 : 160);
    this.sfSynth = synth;
    return synth;
  }

  /**
   * Silently pre-decode upcoming SF3 Vorbis zones BEFORE audio starts so the
   * real-time AudioWorklet never stalls mid-phrase. Awaits a snapshot round-trip
   * to guarantee every decode + stopAll(true) has finished before transport runs.
   */
  private async prewarmUpcomingNotes(startIdx: number): Promise<void> {
    if (this.activeBankIsPcm || this.activeMultiChannel || !this.sfSynth || !this.notes.length) {
      return;
    }
    const synth = this.sfSynth;
    const compact = isCompactAudioDevice();
    const maxPairs = compact ? 36 : 64;
    const maxHorizonSec = this.notes[Math.min(startIdx, this.notes.length - 1)]?.s + (compact ? 22 : 35);
    const toWarm: Array<[number, number, string]> = [];

    for (let i = Math.max(0, startIdx); i < this.notes.length && toWarm.length < maxPairs; i++) {
      const n = this.notes[i];
      if (n.s > maxHorizonSec) break;
      if (n.ch === 9) continue;
      const velBucket = n.v < 56 ? 40 : n.v < 92 ? 74 : 110;
      const key = `${n.p}:${velBucket}`;
      if (this.warmedKeys.has(key)) continue;
      this.warmedKeys.add(key);
      toWarm.push([n.p, velBucket, key]);
    }
    if (!toWarm.length) return;

    for (const [pitch, vel] of toWarm) {
      synth.noteOn(warmupChannel, pitch, vel);
      synth.noteOff(warmupChannel, pitch);
    }
    synth.stopAll(true);
    try {
      await synth.getSnapshot();
    } catch { /* ignore if synth torn down */ }
  }

  private async activateSf2Buffer(
    id: string,
    buf: ArrayBuffer,
    label: DisplayText,
    onStatus?: (loading: boolean, text: DisplayText) => void,
    multiChannel = false,
    gen = ++this.loadGeneration,
  ): Promise<void> {
    onStatus?.(true, message("初始化 AudioWorklet 并装载 {0}...", label));
    const synthPromise = this.ensureSf2Worklet();
    let bankToLoad: ArrayBuffer | null = null;
    let isPcm = false;
    if (!multiChannel && buf.byteLength <= SF3_WORKER_DECOMPRESS_MAX_BYTES) {
      try {
        bankToLoad = await decompressSf3ToPcm(buf);
        isPcm = true;
      } catch (err) {
        console.warn('Off-thread SF3 decompression failed, falling back to streaming SF3:', err);
      }
    }
    if (gen !== this.loadGeneration) return;
    const synth = await synthPromise;
    if (gen !== this.loadGeneration) return;
    await synth.soundBankManager.addSoundBank(bankToLoad ?? buf.slice(0), 'main', 0);
    if (gen !== this.loadGeneration) return;
    this.activeBankIsPcm = isPcm;
    this.warmedKeys.clear();
    this.channelPrograms.fill(-1);
    synth.programChange(0, 0);
    this.channelPrograms[0] = 0;
    // Disable SpessaSynth's built-in Schroeder reverb & chorus across all 16 channels so our real Concert Hall IR handles all space!
    for (let ch = 0; ch < 16; ch++) {
      synth.controllerChange(ch, 91, 0);
      synth.controllerChange(ch, 93, 0);
    }
    for (let ch = 1; ch < releaseCC.length; ch++) {
      synth.programChange(ch, 0);
      synth.controllerChange(ch, 72, multiChannel ? 64 : releaseCC[ch]);
    }
    for (let i = 0; i < releaseCC.length; i++) {
      const ch = resumeChannel + i;
      if (!multiChannel) synth.programChange(ch, 0);
      synth.controllerChange(ch, 72, multiChannel ? 64 : releaseCC[i]);
      synth.controllerChange(ch, 73, multiChannel ? 64 : 112);
    }
    if (!multiChannel && !isPcm) {
      synth.programChange(warmupChannel, 0);
      synth.controllerChange(warmupChannel, 7, 0);
      synth.controllerChange(warmupChannel, 11, 0);
    }
    this.sf2Bank = { id, buffer: buf };
    this.activeMultiChannel = multiChannel;
    this.activeEngine = 'sf2';
    this.activePresetId = id;
    if (!multiChannel && !isPcm && this.notes.length > 0) {
      await this.prewarmUpcomingNotes(0);
      if (gen !== this.loadGeneration) return;
    }
    this.ready = true;
    onStatus?.(false, message("{0} 就绪", label));
  }

  async loadPreset(
    presetId: string,
    onStatus?: (loading: boolean, text: DisplayText) => void,
  ): Promise<PianoPresetSpec> {
    const spec = PIANO_PRESETS.find((p) => p.id === presetId) ?? DEFAULT_TIMBRE;
    const gen = ++this.loadGeneration;
    this.activePresetId = spec.id;
    this.releaseAll();

    if (spec.engine === 'preview') {
      this.ready = false;
      onStatus?.(true, message("正在准备轻量钢琴…"));
      const [bank] = await Promise.all([loadKeyBank(), this.ensureMasterChain()]);
      if (gen === this.loadGeneration && this.activePresetId === spec.id) {
        this.preview = bank;
        this.activeEngine = 'preview';
        this.activeBankIsPcm = false;
        this.activeMultiChannel = false;
        this.ready = true;
        onStatus?.(false, message("{0} 就绪", () => spec.shortName));
      }
      return spec;
    }

    // SF2/SF3 preset via SpessaSynth AudioWorklet
    this.ready = false;
    const isMulti = Boolean(spec.multiChannel);
    const cached = this.sf2Bank?.id === spec.id ? this.sf2Bank.buffer : undefined;
    if (cached) {
      await this.activateSf2Buffer(spec.id, cached, () => spec.shortName, onStatus, isMulti, gen);
      return spec;
    }

    onStatus?.(true, message("加载 {0} ({1})...", () => spec.shortName, spec.sizeLabel || 'SF3'));
    let lastReport = 0;
    const ab = await downloadSf2(spec, (loaded, total, parts) => {
      const now = performance.now();
      if (now - lastReport < 120 && loaded < total) return;
      lastReport = now;
      onStatus?.(true, assetLoadMessage(() => spec.shortName, loaded, total, parts));
    });

    if (gen === this.loadGeneration && this.activePresetId === spec.id) {
      await this.activateSf2Buffer(spec.id, ab, () => spec.shortName, onStatus, isMulti, gen);
    }
    return spec;
  }

  async loadCustomSf2File(
    file: File,
    onStatus?: (loading: boolean, text: DisplayText) => void,
  ): Promise<string> {
    const gen = ++this.loadGeneration;
    this.releaseAll();
    this.ready = false;
    const shortName = file.name.replace(/\.(sf2|sf3|dls)$/i, '').slice(0, 24);
    onStatus?.(true, message("读取本地音色 {0}...", shortName));
    const ab = await file.arrayBuffer();
    const customId = `custom_${file.name}`;
    if (gen === this.loadGeneration) {
      await this.activateSf2Buffer(customId, ab, shortName, onStatus, true, gen);
    }
    return shortName;
  }

  // =========================================================================
  // Transport & Live Playback
  // =========================================================================
  setTrack(notes: SimpleNote[], duration: number) {
    this.notes = notes;
    this.pedalEvents = derivePedalEvents(notes);
    this.duration = duration;
    if (this.offsetSec > duration) this.offsetSec = 0;
  }

  /**
   * Mode 6 Live Streaming Hot-Update:
   * Replace future notes beyond the current playhead cleanly WITHOUT stopping playback!
   */
  hotReplaceNotes(notes: SimpleNote[], duration: number, warp?: (seconds: number) => number) {
    const sameLength = notes.length === this.notes.length;
    this.notes = notes;
    this.pedalEvents = derivePedalEvents(notes);
    this.duration = duration;
    if (warp) {
      // Keep the same musical position and scheduled attacks. Seeking would
      // silence held notes and retrigger chords on every pointer movement.
      this.offsetSec = Math.min(duration, warp(this.getCurrentTime()));
      this.lastScheduledSec = warp(this.lastScheduledSec);
      this.startPerfMs = performance.now();
      if (sameLength) return;
    }
    if (!this.isPlaying) return;
    const cutoff = Math.max(this.lastScheduledSec + 0.001, this.getCurrentTime() + 0.03);
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (notes[mid].s <= cutoff) lo = mid + 1;
      else hi = mid;
    }
    this.nextIdx = lo;
    let plo = 0;
    let phi = this.pedalEvents.length;
    while (plo < phi) {
      const mid = (plo + phi) >> 1;
      if (this.pedalEvents[mid].time <= cutoff) plo = mid + 1;
      else phi = mid;
    }
    this.nextPedalIdx = plo;
  }

  async startLiveStream(initialNotes: SimpleNote[], fromSec: number, onEnd: () => void, isCurrent: () => boolean) {
    this.notes = initialNotes;
    this.pedalEvents = derivePedalEvents(initialNotes);
    this.duration = 9999; // Open-ended until live session marks finished
    await this.play(fromSec, onEnd, isCurrent);
  }

  finishLiveStream(finalDuration: number) {
    this.duration = Math.max(this.getCurrentTime() + 0.2, finalDuration);
  }

  getCurrentTime(): number {
    if (!this.isPlaying) return this.offsetSec;
    return this.offsetSec + (performance.now() - this.startPerfMs) / 1000;
  }

  // The document animation timeline shares performance.now()'s time origin.
  // Seeking, resuming or changing tempo establishes a new playback origin.
  get playbackOriginMs(): number | null {
    return this.isPlaying ? this.startPerfMs - this.offsetSec * 1000 : null;
  }

  seek(sec: number) {
    const wasPlaying = this.isPlaying;
    this.offsetSec = Math.max(0, Math.min(sec, this.duration));
    if (wasPlaying) void this.play(this.offsetSec, this.onEnd);
  }

  private releaseAll() {
    for (const id of this.pendingTimers) window.clearTimeout(id);
    this.pendingTimers.clear();

    if (this.ctx) {
      const now = this.ctx.currentTime;
      for (const v of this.activeVoices) {
        try {
          v.gain.gain.cancelScheduledValues(now);
          v.gain.gain.setValueAtTime(v.gain.gain.value, now);
          v.gain.gain.linearRampToValueAtTime(0, now + 0.04);
          v.src.stop(now + 0.05);
        } catch {}
      }
      this.activeVoices = [];
    }

    this.sfSynth?.stopAll(false);
    this.sympNode?.port.postMessage({ type: 'reset' });
  }

  stop(resetZero = false) {
    this.playRequest++;
    this.isPlaying = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.releaseAll();
    if (resetZero) this.offsetSec = 0;
  }

  pause() {
    if (!this.isPlaying) return;
    this.offsetSec = this.getCurrentTime();
    this.stop(false);
  }

  async play(fromSec?: number, onEnd?: () => void, isCurrent?: () => boolean) {
    if (!this.notes.length || !this.ready) return;
    const request = ++this.playRequest;
    const ctx = await this.ensureMasterChain();
    if (ctx.state === 'suspended') await ctx.resume();

    if (request !== this.playRequest || (isCurrent && !isCurrent())) return;
    this.onEnd = onEnd;
    this.stop(false);
    const activePlayGen = this.playRequest;
    this.offsetSec = fromSec !== undefined ? Math.max(0, Math.min(fromSec, this.duration)) : this.offsetSec;
    if (this.offsetSec >= this.duration || this.offsetSec < 0) this.offsetSec = 0;

    let lo = 0;
    let hi = this.notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.notes[mid].s < this.offsetSec - 0.01) lo = mid + 1;
      else hi = mid;
    }
    this.nextIdx = lo;
    // Align sustain-pedal timeline with the current playhead and restore pedal state.
    let plo = 0;
    let phi = this.pedalEvents.length;
    while (plo < phi) {
      const mid = (plo + phi) >> 1;
      if (this.pedalEvents[mid].time < this.offsetSec) plo = mid + 1;
      else phi = mid;
    }
    this.nextPedalIdx = plo;
    if (plo > 0 && this.pedalEvents[plo - 1].down) {
      this.sympNode?.port.postMessage({ type: 'pedal', down: true });
    }
    // The normal cursor only finds future attacks. Recover sounding voices
    // once per transport start, not on every scheduler tick or hot edit.
    const held: SimpleNote[] = [];
    const seen = new Set<number>();
    for (let i = lo - 1; i >= 0; i--) {
      const note = this.notes[i];
      const key = note.p + (this.activeMultiChannel ? (note.ch ?? 0) * 128 : 0);
      if (note.ch === 9 || seen.has(key)) continue;
      seen.add(key);
      if (note.s + note.d > this.offsetSec) held.push(note);
    }
    // For large streaming SF3 banks (not pre-decompressed to PCM), decode any
    // uncached upcoming samples while silent BEFORE starting the transport clock.
    if (this.activeEngine === 'sf2' && !this.activeBankIsPcm && !this.activeMultiChannel && this.sfSynth) {
      await this.prewarmUpcomingNotes(lo);
      if (activePlayGen !== this.playRequest || (isCurrent && !isCurrent())) return;
    }
    this.lastScheduledSec = this.offsetSec - 0.02;
    this.startPerfMs = performance.now();
    this.isPlaying = true;

    const compact = isCompactAudioDevice();
    const LOOKAHEAD = this.activeEngine !== 'sf2' ? 0.12 : compact ? 0.08 : 0.055;
    const INTERVAL_MS = this.activeEngine !== 'sf2' ? 30 : compact ? 20 : 15;

    const later = (ms: number, fn: () => void) => {
      const timer = window.setTimeout(() => {
        this.pendingTimers.delete(timer);
        fn();
      }, ms);
      this.pendingTimers.add(timer);
    };
    const schedule = () => {
      if (!this.isPlaying || !this.ctx || !this.dryBus) return;
      const songSec = this.getCurrentTime();
      const nowAudio = this.ctx.currentTime;

      const horizon = songSec + LOOKAHEAD;
      // Forward damper-pedal transitions to the sympathetic resonance worklet.
      while (this.nextPedalIdx < this.pedalEvents.length && this.pedalEvents[this.nextPedalIdx].time <= horizon) {
        const pev = this.pedalEvents[this.nextPedalIdx++];
        const ms = Math.round(Math.max(0, pev.time - songSec) * 1000);
        const firePedal = () => {
          if (!this.isPlaying) return;
          this.sympNode?.port.postMessage({ type: 'pedal', down: pev.down });
        };
        if (ms <= 4) firePedal();
        else later(ms, firePedal);
      }
      while (held.length || (this.nextIdx < this.notes.length && this.notes[this.nextIdx].s <= horizon)) {
        const resumed = held.pop();
        const n = resumed ?? this.notes[this.nextIdx++];
        if (n.s > this.lastScheduledSec) this.lastScheduledSec = n.s;
        const isDrum = n.ch === 9;
        // Skip percussion when playing through a solo-piano soundbank
        if (isDrum && !this.activeMultiChannel) continue;

        const delta = Math.max(0, n.s - songSec);
        const elapsed = resumed ? songSec - n.s : 0;
        const dur = resumed ? n.d - elapsed : Math.max(0.06, n.d);
        if (dur <= .01) continue;
        const onMs = Math.round(delta * 1000);
        const offMs = Math.round((delta + dur) * 1000);
        const pitch = n.p;
        const soften = resumed && this.activeEngine === 'sf2' && !this.activeMultiChannel;
        const vel = Math.max(1, Math.min(127, soften ? Math.round(n.v / (1 + elapsed * .38)) : n.v));
        const ch = this.activeMultiChannel ? (n.ch ?? 0) : releaseChannel(n) + (soften ? resumeChannel : 0);
        const prog = this.activeMultiChannel && ch !== 9 ? (n.prog ?? 0) : 0;

        if (this.activeEngine !== 'sf2') {
          this.triggerPreviewNote(
            this.ctx,
            this.dryBus,
            pitch,
            vel,
            nowAudio + delta,
            dur,
            true,
            n.pedalRelease,
            elapsed,
          );
        }
        // Schedule a single attack/release pair for the synth and resonance
        // processor. Completed timers must not accumulate for the whole piece.
        const synth = this.activeEngine === 'sf2' ? this.sfSynth : null;
        const port = !isDrum && (!this.activeMultiChannel || prog < 8) ? this.sympNode?.port : null;
        if (!synth && !port) { finishStart('score'); continue; }
        const fireNoteOn = () => {
          if (!this.isPlaying) return;
          if (synth && this.activeMultiChannel && ch !== 9 && this.channelPrograms[ch] !== prog) {
            synth.programChange(ch, prog);
            this.channelPrograms[ch] = prog;
          }
          synth?.noteOn(ch, pitch, vel);
          finishStart('score');
          port?.postMessage({ type: 'noteOn', midi: pitch, vel });
        };
        if (onMs <= 4) fireNoteOn();
        else later(onMs, fireNoteOn);
        later(offMs, () => {
          synth?.noteOff(ch, pitch);
          port?.postMessage({ type: 'noteOff', midi: pitch });
        });
      }

      if (songSec >= this.duration + 1.5) {
        this.stop(true);
        this.onEnd?.();
        this.onScoreEnd?.();
      }
    };
    this.timer = window.setInterval(schedule, INTERVAL_MS);
    schedule();
  }

  // =========================================================================
  // Offline Studio WAV Rendering (Dry + Sympathetic + Hall IR, separate export headroom)
  // =========================================================================
  async renderOfflineWav(
    notes: SimpleNote[],
    duration: number,
    reverbWet: number,
    resonanceAmount = this.resonanceAmount,
  ): Promise<Blob> {
    const { audioBufferToWav } = await import('spessasynth_lib');
    return audioBufferToWav(await this.renderOfflineAudio(notes, duration, reverbWet, resonanceAmount));
  }

  async renderOfflineAudio(notes: SimpleNote[], duration: number, reverbWet: number, resonanceAmount: number, hall = this.activeHallId): Promise<AudioBuffer> {
    const sfBuf = this.activeEngine === 'sf2' ? this.sf2Bank?.buffer : null;
    const { WorkletSynthesizer } = await import('spessasynth_lib');
    const sr = 44100;
    const leadIn = 0.05;
    const totalSamples = Math.ceil((duration + 3.8) * sr);
    const offCtx = new OfflineAudioContext(2, totalSamples, sr);

    // Recreate the acoustic mix. Speaker monitor gain is local to live playback.
    const offDry = offCtx.createGain();
    offDry.gain.value = 1.0;

    const offSum = offCtx.createGain();
    offSum.gain.value = 1.0;

    offDry.connect(offSum);

    // 1. Sample-accurate Sympathetic String Resonance Worklet
    if (resonanceAmount > 0.001) {
      await addWorklet(offCtx, '/audio/sympathetic_resonance.js');
      const offSymp = new AudioWorkletNode(offCtx, 'sympathetic-resonance-processor', {
        numberOfInputs: 1,
        numberOfOutputs: 1,
        outputChannelCount: [2],
      });
      const events: Array<{ frame: number; type: 'noteOn' | 'noteOff' | 'pedal'; midi?: number; vel?: number; down?: boolean }> = [];
      for (const n of notes) {
        if (n.ch === 9) continue;
        const tOn = n.s + leadIn;
        const tOff = tOn + Math.max(0.06, n.d);
        events.push({ frame: Math.round(tOn * sr), type: 'noteOn', midi: n.p, vel: n.v });
        events.push({ frame: Math.round(tOff * sr), type: 'noteOff', midi: n.p, vel: 0 });
      }
      for (const pev of derivePedalEvents(notes)) {
        events.push({ frame: Math.round((pev.time + leadIn) * sr), type: 'pedal', down: pev.down });
      }
      events.sort((a, b) => a.frame - b.frame);
      offSymp.port.postMessage({ type: 'scheduleEvents', events });

      const offSympGain = offCtx.createGain();
      offSympGain.gain.value = resonanceAmount;
      offDry.connect(offSymp);
      offSymp.connect(offSympGain);
      offSympGain.connect(offSum);
    }

    // 2. Real Concert Hall Convolution Reverb + Safety Limiter
    const offLimiter = offCtx.createDynamicsCompressor();
    offLimiter.threshold.value = -4.0;
    offLimiter.knee.value = 10.0;
    offLimiter.ratio.value = 3.5;
    offLimiter.attack.value = 0.004;
    offLimiter.release.value = 0.14;
    offLimiter.connect(offCtx.destination);

    offSum.connect(offLimiter);

    if (reverbWet > 0.001) {
      const irRaw = await this.fetchIrRaw(hall);
      const irBuf = await offCtx.decodeAudioData(irRaw.slice(0));
      const hp = offCtx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 90;
      const conv = offCtx.createConvolver();
      conv.normalize = true;
      conv.buffer = irBuf;
      const wet = offCtx.createGain();
      wet.gain.value = reverbWet;
      offSum.connect(hp);
      hp.connect(conv);
      conv.connect(wet);
      wet.connect(offLimiter);
    }

    // 3. Feed active piano or multi-instrument GM source into offDry
    if (sfBuf) {
      await addWorklet(offCtx, '/spessa/spessasynth_processor.min.js');
      const offSynth = new WorkletSynthesizer(offCtx, {
        eventsEnabled: false,
        convolverMode: false,
      });
      offSynth.connect(offDry);
      await offSynth.isReady;
      offSynth.setSystemParameter('effectsEnabled', false);
      // Disable built-in reverb across all 16 channels so our real Concert Hall IR handles all reverb
      for (let ch = 0; ch < 16; ch++) {
        offSynth.controllerChange(ch, 91, 0);
        offSynth.controllerChange(ch, 93, 0);
        offSynth.midiChannels[ch]?.lockController(91 as never, true);
      }

      const isMultiRender = this.activeMultiChannel && notes.some((n) => (n.ch ?? 0) !== 0 || (n.prog ?? 0) !== 0);
      let midiBytes: Uint8Array;
      const partialPedal = !this.activeMultiChannel && notes.some(n => releaseChannel(n) > 0);
      if (isMultiRender || partialPedal) {
        const midi = new Midi();
        midi.header.setTempo(120);
        const byChan = new Map<string, SimpleNote[]>();
        for (const n of notes) {
          if (partialPedal && n.ch === 9) continue;
          const key = partialPedal ? releaseChannel(n) + ':0' : `${n.ch ?? 0}:${n.prog ?? 0}`;
          let arr = byChan.get(key);
          if (!arr) { arr = []; byChan.set(key, arr); }
          arr.push(n);
        }
        for (const [key, list] of byChan.entries()) {
          const [chStr, progStr] = key.split(':');
          const tr = midi.addTrack();
          tr.channel = Number(chStr);
          if (tr.channel !== 9) tr.instrument.number = Number(progStr);
          if (partialPedal && tr.channel)
            tr.addCC({ number: 72, ticks: 0, value: releaseCC[tr.channel] / 127 });
          for (const n of list) {
            tr.addNote({
              midi: Math.max(0, Math.min(127, Math.round(n.p))),
              time: Math.max(0, n.s + leadIn),
              duration: Math.max(0.03, n.d),
              velocity: Math.max(1, Math.min(127, n.v)) / 127,
            });
          }
        }
        midiBytes = midi.toArray();
      } else {
        const shiftedNotes = notes
          .filter((n) => n.ch !== 9)
          .map((n) => ({ ...n, s: n.s + leadIn }));
        midiBytes = notesToMidiBytes(shiftedNotes, 'PianoFlow');
      }
      const { BasicMIDI } = await import('spessasynth_core');
      const basicMidi = BasicMIDI.fromArrayBuffer(midiBytes.slice().buffer);
      await offSynth.startOfflineRender({
        midiSequence: basicMidi,
        loopCount: 0,
        soundBankList: [{ bankOffset: 0, soundBankBuffer: sfBuf.slice(0) }],
      });
      return offCtx.startRendering();
    }

    if (this.preview) {
      for (const n of notes) {
        this.triggerPreviewNote(offCtx, offDry, n.p, n.v, n.s + leadIn, Math.max(.06, n.d), false, n.pedalRelease);
      }
    }
    return offCtx.startRendering();
  }
}
