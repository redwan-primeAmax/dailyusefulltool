import type { StimulusLetter } from './dualNBackModel';

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) sharedCtx = new Ctor();
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

const LETTER_PITCH: Record<StimulusLetter, number> = {
  C: 261.6,
  H: 293.7,
  K: 329.6,
  L: 349.2,
  Q: 392.0,
  R: 440.0,
  S: 493.9,
  T: 523.3,
};

/** Speaks the stimulus letter via Web Speech API, falling back to a distinct pitch cue if unavailable. */
export function speakStimulusLetter(letter: StimulusLetter, enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  const synth = window.speechSynthesis;
  if (synth && typeof SpeechSynthesisUtterance !== 'undefined') {
    try {
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(letter.toLowerCase());
      utterance.lang = 'en-US';
      utterance.rate = 1.08;
      utterance.pitch = 1.0;
      synth.speak(utterance);
      return;
    } catch {
      // Fallback to oscillator tone below.
    }
  }
  playTone(LETTER_PITCH[letter], 0.14, 'sine', 0.12);
}

/** Synthesizes gentle hit/error/complete UI chimes via Web Audio API. */
export function playFeedbackTone(kind: 'hit' | 'miss' | 'complete', enabled: boolean): void {
  if (!enabled) return;
  if (kind === 'hit') {
    playTone(660, 0.08, 'triangle', 0.1);
  } else if (kind === 'miss') {
    playTone(190, 0.12, 'sawtooth', 0.08);
  } else {
    playTone(523.25, 0.09, 'sine', 0.1);
    window.setTimeout(() => playTone(659.25, 0.11, 'sine', 0.1), 95);
    window.setTimeout(() => playTone(783.99, 0.16, 'sine', 0.1), 190);
  }
}

export function stopDualNBackAudio(): void {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function playTone(freq: number, durationSec: number, type: OscillatorType, gainPeak: number): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec + 0.02);
  } catch {
    // Audio playback blocked or unavailable in headless env.
  }
}
