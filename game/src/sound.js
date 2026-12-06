// Tiny WebAudio bleeps, generated in code — no sound files. M toggles mute.
let context = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (context === null) {
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
  }
  if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
  return context;
}

/** One short tone: frequency in Hz, length in seconds, sine or square wave. */
function beep(freq, seconds, type = 'sine', when = 0) {
  if (muted) return;
  const ctx = ensureContext();
  if (ctx === null) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.12, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** Rising two-note chime for an accepted word; a higher third note when the spark changes. */
export function playAccept(sparkChanged) {
  beep(523.25, 0.12);
  beep(783.99, 0.16, 'sine', 0.09);
  if (sparkChanged) beep(1046.5, 0.2, 'sine', 0.18);
}

/** Low buzz for a rejected word. */
export function playReject() {
  beep(160, 0.22, 'square');
}

/** Soft tick when the clock drops under 15 seconds. */
export function playTick() {
  beep(880, 0.05, 'sine');
}

/** Three-note fanfare at game over. */
export function playEnd() {
  beep(392, 0.18);
  beep(523.25, 0.18, 'sine', 0.16);
  beep(659.25, 0.3, 'sine', 0.32);
}

/** Single click for buttons. */
export function playClick() {
  beep(660, 0.06, 'sine');
}
