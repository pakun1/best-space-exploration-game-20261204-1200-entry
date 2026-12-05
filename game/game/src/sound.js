// VELA DRIFT — tiny synthesized sound effects (WebAudio, no files).
// One clear job: blips and chimes for scan, survey, hit and dock.
export function createSound() {
  return { ctx: null, muted: false };
}

function ensureContext(sound) {
  if (sound.ctx) return sound.ctx;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    sound.ctx = new AudioContext();
  } catch {
    return null;
  }
  return sound.ctx;
}

export function unlockSound(sound) {
  const ctx = ensureContext(sound);
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

function blip(sound, freqStart, freqEnd, seconds, type, gain) {
  if (sound.muted) return;
  const ctx = ensureContext(sound);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), ctx.currentTime + seconds);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure never stops the game.
  }
}

export function playScan(sound) {
  blip(sound, 880, 220, 0.35, 'sine', 0.12);
}

export function playSurvey(sound) {
  blip(sound, 523, 523, 0.12, 'triangle', 0.14);
  setTimeout(() => blip(sound, 659, 659, 0.12, 'triangle', 0.14), 110);
  setTimeout(() => blip(sound, 784, 784, 0.22, 'triangle', 0.14), 220);
}

export function playHit(sound) {
  blip(sound, 160, 50, 0.25, 'square', 0.16);
}

export function playDock(sound) {
  blip(sound, 392, 587, 0.18, 'sine', 0.12);
}

export function playReveal(sound) {
  blip(sound, 1046, 1568, 0.4, 'sine', 0.1);
}

export function toggleMute(sound) {
  sound.muted = !sound.muted;
  return sound.muted;
}
