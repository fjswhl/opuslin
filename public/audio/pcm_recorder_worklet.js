/**
 * AudioWorkletProcessor for Opuslin live microphone piano recording.
 * Captures raw mono PCM (with echoCancellation / noiseSuppression / AGC disabled
 * on getUserMedia) and streams blocks to the main thread for 16 kHz resampling and
 * live RMS metering.
 */
class PcmRecorderProcessor extends AudioWorkletProcessor {
  constructor(options) {
    super();
    const requested = options?.processorOptions?.blockSize;
    this._blockSize = Number.isInteger(requested) && requested >= 128 && requested <= 8192 ? requested : 2048;
    this._buf = new Float32Array(this._blockSize);
    this._offset = 0;
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0) return true;
    const ch0 = input[0];
    if (!ch0 || ch0.length === 0) return true;
    const ch1 = input.length >= 2 && input[1]?.length === ch0.length ? input[1] : null;

    let read = 0;
    while (read < ch0.length) {
      const space = this._buf.length - this._offset;
      const take = Math.min(space, ch0.length - read);
      if (ch1) {
        // Properly downmix stereo sources (e.g. desktop system audio / stereo mics) so right-channel
        // treble melody is never dropped!
        const dst = this._buf;
        const dstOff = this._offset;
        for (let i = 0; i < take; i++) {
          dst[dstOff + i] = 0.5 * (ch0[read + i] + ch1[read + i]);
        }
      } else {
        this._buf.set(ch0.subarray(read, read + take), this._offset);
      }
      this._offset += take;
      read += take;
      if (this._offset >= this._buf.length) {
        const out = this._buf;
        this._buf = new Float32Array(this._blockSize);
        this._offset = 0;
        this.port.postMessage(out, [out.buffer]);
      }
    }
    return true;
  }
}

registerProcessor('pianora-pcm-recorder', PcmRecorderProcessor);
