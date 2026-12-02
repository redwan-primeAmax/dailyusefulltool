let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function beep(freq: number, sec: number, type: OscillatorType, gainPeak: number): void {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + sec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + sec + 0.02);
  } catch {
    // Headless or blocked audio context.
  }
}

export function playMathTone(kind: 'correct' | 'wrong' | 'complete', enabled: boolean): void {
  if (!enabled) return;
  if (kind === 'correct') {
    beep(587.33, 0.07, 'triangle', 0.09);
    window.setTimeout(() => beep(880, 0.09, 'triangle', 0.08), 55);
  } else if (kind === 'wrong') {
    beep(185, 0.14, 'sawtooth', 0.07);
  } else {
    beep(523.25, 0.08, 'sine', 0.09);
    window.setTimeout(() => beep(659.25, 0.1, 'sine', 0.09), 90);
    window.setTimeout(() => beep(783.99, 0.14, 'sine', 0.09), 180);
  }
}
