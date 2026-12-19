/**
 * Dedicated background Web Worker that decompresses compact SF3 (Vorbis) piano
 * soundbanks into uncompressed 16-bit PCM SF2 buffers completely off both the
 * UI thread and the real-time AudioWorklet thread.
 *
 * For compact banks like the default Abbey Steinway D (3.8 MB SF3 -> ~40 MB PCM),
 * this eliminates all synchronous in-Worklet Vorbis decode stalls during playback.
 */
import { SoundBankLoader, SpessaSynthProcessor } from 'spessasynth_core';

type DecodeRequest = {
  id: number;
  buffer: ArrayBuffer;
};

type DecodeResponse =
  | { id: number; buffer: ArrayBuffer }
  | { id: number; error: string };

let decoderReady: Promise<unknown> | undefined;

function ensureVorbisReady() {
  if (!decoderReady) {
    const proc = new SpessaSynthProcessor(48000, {
      effectsEnabled: false,
      eventsEnabled: false,
    });
    decoderReady = proc.ready;
  }
  return decoderReady;
}

function post(msg: DecodeResponse, transfer?: Transferable[]) {
  (
    self as unknown as {
      postMessage(message: DecodeResponse, transfer?: Transferable[]): void;
    }
  ).postMessage(msg, transfer);
}

self.onmessage = async (event: MessageEvent<DecodeRequest>) => {
  const { id, buffer } = event.data;
  try {
    await ensureVorbisReady();
    const bank = SoundBankLoader.fromArrayBuffer(buffer);
    let hadCompressed = false;
    for (const sample of bank.samples) {
      if (sample.isCompressed) {
        hadCompressed = true;
        sample.setAudioData(sample.getAudioData(), sample.sampleRate);
      }
    }
    const pcm = hadCompressed ? await bank.writeSF2() : buffer;
    post({ id, buffer: pcm }, [pcm]);
  } catch (error) {
    post({ id, error: error instanceof Error ? error.message : String(error) });
  }
};
