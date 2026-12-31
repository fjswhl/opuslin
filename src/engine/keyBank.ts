import bankUrl from '../assets/piano-keys.bin?url';

// Both banks are rendered by scripts/render-keyboard.mjs from the default Abbey Steinway D SF3.
export async function decodeBank(bytes: ArrayBuffer) {
  const decoder = new OfflineAudioContext(2, 1, 32000);
  const view = new DataView(bytes);
  const zones = [];
  for (let pos = 0; pos < bytes.byteLength; ) {
    const min = view.getUint8(pos),
      max = view.getUint8(pos + 1),
      root = view.getUint8(pos + 2);
    const size = view.getUint32(pos + 3, true);
    pos += 7;
    zones.push(
      decoder.decodeAudioData(bytes.slice(pos, pos + size)).then((buffer) => {
        // Skip any priming silence left by the browser's MP3 decoder.
        const onset = buffer.getChannelData(0).findIndex((value) => Math.abs(value) > 0.004);
        return { min, max, root, buffer, offset: Math.max(0, onset / buffer.sampleRate - 0.002) };
      }),
    );
    pos += size;
  }
  return Promise.all(zones);
}

export type KeyBank = Awaited<ReturnType<typeof decodeBank>>;
let decoded: Promise<KeyBank> | undefined;

// Listening and the on-screen keyboard share the same decoded stereo samples.
// A network or decoding failure must not poison the next attempt.
export function loadKeyBank() {
  if (!decoded) {
    decoded = fetch(bankUrl)
      .then(async (response) => {
        if (!response.ok) throw new Error('Piano samples unavailable');
        const bank = await decodeBank(await response.arrayBuffer());
        if (!bank.length) throw new Error('Empty piano bank');
        return bank;
      })
      .catch((error) => {
        decoded = undefined;
        throw error;
      });
  }
  return decoded;
}
