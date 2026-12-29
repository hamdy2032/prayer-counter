import { getSettings } from './storage.js';

let audioCtx = null;

function ensureAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone({ freqStart, freqEnd = null, duration = 0.08, type = 'sine', gain = 0.08, startDelay = 0 }) {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + startDelay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== null) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }

  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.linearRampToValueAtTime(gain, now + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap() {
  if (!getSettings().soundEnabled) return;
  playTone({ freqStart: 540, freqEnd: 290, duration: 0.045, type: 'triangle', gain: 0.055 });
}

export function playStepComplete() {
  if (!getSettings().soundEnabled) return;
  playTone({ freqStart: 523.25, duration: 0.16, type: 'sine', gain: 0.085, startDelay: 0 });
  playTone({ freqStart: 659.25, duration: 0.24, type: 'sine', gain: 0.09, startDelay: 0.11 });
}

export function playSequenceComplete() {
  if (!getSettings().soundEnabled) return;
  playTone({ freqStart: 523.25, duration: 0.18, type: 'sine', gain: 0.085, startDelay: 0 });
  playTone({ freqStart: 659.25, duration: 0.18, type: 'sine', gain: 0.09, startDelay: 0.12 });
  playTone({ freqStart: 783.99, duration: 0.36, type: 'sine', gain: 0.095, startDelay: 0.24 });
}

export function playPrayerAlert() {
  if (!getSettings().soundEnabled) return;
  playTone({ freqStart: 440, duration: 0.32, type: 'sine', gain: 0.09, startDelay: 0 });
  playTone({ freqStart: 587.33, duration: 0.42, type: 'sine', gain: 0.085, startDelay: 0.22 });
}

export function vibrateTap() {
  if (!getSettings().hapticsEnabled) return;
  try {
    navigator.vibrate?.(12);
  } catch {
    // ignore unsupported vibration errors
  }
}

export function vibrateComplete() {
  if (!getSettings().hapticsEnabled) return;
  try {
    navigator.vibrate?.([35, 45, 35]);
  } catch {
    // ignore unsupported vibration errors
  }
}

/**
 * Short takbir tone — a single rising chime used for quick prayer alerts.
 * Plays regardless of soundEnabled (caller decides when to invoke).
 */
export function playTakbir() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  playTone({ freqStart: 392, freqEnd: 523.25, duration: 0.28, type: 'sine', gain: 0.1 });
  playTone({ freqStart: 523.25, duration: 0.38, type: 'sine', gain: 0.095, startDelay: 0.22 });
}

/**
 * Synthetic Adhan intro — four ascending melodic phrases that evoke the
 * opening of the Adhan, generated entirely via Web Audio (no audio files).
 */
export function playAdhanSimple() {
  const ctx = ensureAudioContext();
  if (!ctx) return;
  // Phrase 1 — Allahu Akbar (rise)
  playTone({ freqStart: 293.66, freqEnd: 392, duration: 0.55, type: 'sine', gain: 0.1,  startDelay: 0 });
  playTone({ freqStart: 392,    freqEnd: 440, duration: 0.45, type: 'sine', gain: 0.095, startDelay: 0.5 });
  // Phrase 2 — hold / sustain
  playTone({ freqStart: 440,    duration: 0.6,  type: 'sine', gain: 0.09, startDelay: 0.95 });
  playTone({ freqStart: 392,    freqEnd: 349.23, duration: 0.5, type: 'sine', gain: 0.085, startDelay: 1.5 });
  // Phrase 3 — second rise
  playTone({ freqStart: 349.23, freqEnd: 440, duration: 0.5, type: 'sine', gain: 0.09, startDelay: 2.0 });
  playTone({ freqStart: 440,    freqEnd: 523.25, duration: 0.65, type: 'sine', gain: 0.1, startDelay: 2.45 });
  // Phrase 4 — resolution
  playTone({ freqStart: 523.25, freqEnd: 392, duration: 0.7, type: 'sine', gain: 0.095, startDelay: 3.1 });
  playTone({ freqStart: 392,    duration: 0.9,  type: 'sine', gain: 0.085, startDelay: 3.75 });
}

/**
 * Unlock the AudioContext on first user gesture and optionally play
 * a short confirmation tone so the user can verify audio is working.
 * Returns true if the context was successfully resumed/created.
 */
export function testAudioUnlock() {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  // Play a gentle confirmation chime
  playTone({ freqStart: 659.25, freqEnd: 783.99, duration: 0.22, type: 'sine', gain: 0.07 });
  playTone({ freqStart: 783.99, duration: 0.32, type: 'sine', gain: 0.065, startDelay: 0.18 });
  return true;
}
