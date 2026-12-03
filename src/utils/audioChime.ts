// Gentle Web Audio API chime synthesizer for Android TV Mosque Displays
// Zero external MP3 dependencies so it works 100% offline.

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playGentleChime(kind: 'pre_adzan' | 'adzan' | 'iqamah'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  const playNote = (freq: number, startTime: number, duration: number, peakGain: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  };

  if (kind === 'pre_adzan') {
    // Single soft warm chime
    playNote(523.25, now, 1.4, 0.14);
    playNote(783.99, now + 0.02, 1.2, 0.06);
  } else if (kind === 'adzan') {
    // Ascending harmonious two-chime
    playNote(440, now, 1.4, 0.16);
    playNote(554.37, now + 0.35, 1.6, 0.16);
    playNote(659.25, now + 0.72, 2.2, 0.18);
  } else {
    // Firm clear 3-pulse alert for Iqamah
    playNote(587.33, now, 0.7, 0.18);
    playNote(587.33, now + 0.55, 0.7, 0.18);
    playNote(880, now + 1.1, 1.8, 0.2);
  }
}
