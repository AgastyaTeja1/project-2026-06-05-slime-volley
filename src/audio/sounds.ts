let ctx: AudioContext | null = null;
let enabled = true;

function getCtx(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
  }
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => { /* ignore */ });
  }
  return ctx;
}

function tone(
  freq: number,
  type: OscillatorType,
  duration: number,
  gainPeak: number,
  freqEnd?: number
): void {
  if (!enabled) return;
  try {
    const ac = getCtx();
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, ac.currentTime + duration);
    }
    gain.gain.setValueAtTime(gainPeak, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
    osc.start(ac.currentTime);
    osc.stop(ac.currentTime + duration);
  } catch {
    // Web Audio not available — fail silently
  }
}

export function playHit(): void {
  tone(300, 'sine', 0.08, 0.3, 180);
}

export function playWallHit(): void {
  tone(180, 'square', 0.06, 0.15, 140);
}

export function playNetHit(): void {
  tone(220, 'triangle', 0.12, 0.2, 160);
}

export function playScore(winner: 1 | 2): void {
  const baseFreq = winner === 1 ? 440 : 350;
  tone(baseFreq, 'sine', 0.15, 0.4, baseFreq * 1.5);
  setTimeout(() => tone(baseFreq * 1.5, 'sine', 0.25, 0.35, baseFreq * 2), 130);
}

export function playJump(): void {
  tone(200, 'sine', 0.1, 0.12, 280);
}

export function playPowerUp(): void {
  tone(500, 'sine', 0.05, 0.25, 700);
  setTimeout(() => tone(700, 'sine', 0.05, 0.2, 900), 50);
  setTimeout(() => tone(900, 'sine', 0.1, 0.2, 1100), 100);
}

export function playGameWin(): void {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => {
    setTimeout(() => tone(n, 'sine', 0.3, 0.4, n * 1.05), i * 120);
  });
}

export function setAudioEnabled(val: boolean): void {
  enabled = val;
}

export function isAudioEnabled(): boolean {
  return enabled;
}
