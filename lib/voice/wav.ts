// Pure audio helpers: WAV encoding for the speech model and silence detection.

const RATE = 16_000;

export function encodeWav(samples: Float32Array, inputRate: number): Uint8Array {
  const length = Math.floor((samples.length * RATE) / inputRate);
  const bytes = new Uint8Array(44 + length * 2);
  const view = new DataView(bytes.buffer);
  const tag = (offset: number, value: string) => [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));

  tag(0, "RIFF");
  view.setUint32(4, 36 + length * 2, true);
  tag(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, "data");
  view.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    const sample = Math.max(-1, Math.min(1, samples[Math.floor((i * inputRate) / RATE)]));
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }
  return bytes;
}

export function toBase64(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

export function silenceDetector({ threshold = 0.025, pauseMs = 4500, maxMs = 30_000 } = {}) {
  let lastVoice = -1;
  return (frame: Float32Array, elapsedMs: number) => {
    const rms = Math.sqrt(frame.reduce((sum, value) => sum + value * value, 0) / frame.length);
    if (rms > threshold) lastVoice = elapsedMs;
    return elapsedMs >= maxMs || (lastVoice >= 0 && elapsedMs - lastVoice >= pauseMs);
  };
}
