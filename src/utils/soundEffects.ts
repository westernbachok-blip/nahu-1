const SFX_STORAGE_KEY = "nahu_sfx_enabled_v1";

let audioCtx: AudioContext | null = null;
let sfxEnabled = true;

try {
  const saved = localStorage.getItem(SFX_STORAGE_KEY);
  if (saved === "false") sfxEnabled = false;
} catch {
  // Ignore storage restrictions
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSfxEnabled(): boolean {
  return sfxEnabled;
}

export function setSfxEnabled(enabled: boolean): void {
  sfxEnabled = enabled;
  try {
    localStorage.setItem(SFX_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors
  }
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFreq?: number
) {
  if (!sfxEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundEffects = {
  /** Subtle tactile tap when clicking a tab, hotspot, or card */
  tap() {
    playTone(520, 0.06, "sine", 0.045, 0, 620);
  },

  /** Soft crystalline chime when inspecting an Arabic word */
  inspectWord() {
    playTone(660, 0.09, "triangle", 0.055, 0, 880);
  },

  /** Gentle storybook page flip whoosh-chime */
  pageTurn() {
    playTone(340, 0.1, "sine", 0.035, 0, 480);
    playTone(510, 0.11, "sine", 0.03, 0.05, 640);
  },

  /** Bright ascending two-note chime for a correct answer */
  correct() {
    playTone(587.33, 0.14, "triangle", 0.09, 0); // D5
    playTone(880.0, 0.22, "triangle", 0.1, 0.09); // A5
  },

  /** Soft gentle wooden low tone for an incorrect answer */
  wrong() {
    playTone(230, 0.14, "sine", 0.07, 0, 175);
  },

  /** Warm celebratory arpeggio when completing a stage, star, or exercise */
  celebrate() {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
    notes.forEach((n, idx) => {
      playTone(n, 0.26, "triangle", 0.09, idx * 0.085);
    });
  },
};
