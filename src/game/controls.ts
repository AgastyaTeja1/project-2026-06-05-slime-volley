import type { PhysicsInput } from './physics.js';

interface KeyMap {
  left: string[];
  right: string[];
  jump: string[];
}

const P1_KEYS: KeyMap = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['KeyW', 'ArrowUp', 'Space'],
};

// In 2-player mode, these are distinct:
const P1_2P_KEYS: KeyMap = {
  left: ['KeyA'],
  right: ['KeyD'],
  jump: ['KeyW'],
};

const P2_2P_KEYS: KeyMap = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
};

const pressedKeys = new Set<string>();

let pauseCallback: (() => void) | null = null;
let restartCallback: (() => void) | null = null;

export function initControls(): void {
  window.addEventListener('keydown', e => {
    pressedKeys.add(e.code);
    if (e.code === 'Escape' && pauseCallback) pauseCallback();
    if (e.code === 'KeyR' && restartCallback) restartCallback();
    // Prevent arrow keys scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', e => {
    pressedKeys.delete(e.code);
  });
  window.addEventListener('blur', () => pressedKeys.clear());
}

export function setCallbacks(opts: {
  onPause?: () => void;
  onRestart?: () => void;
}): void {
  if (opts.onPause) pauseCallback = opts.onPause;
  if (opts.onRestart) restartCallback = opts.onRestart;
}

function isPressed(codes: string[]): boolean {
  return codes.some(c => pressedKeys.has(c));
}

export function getP1Input(twoPlayer: boolean): PhysicsInput {
  const keys = twoPlayer ? P1_2P_KEYS : P1_KEYS;
  return {
    left: isPressed(keys.left),
    right: isPressed(keys.right),
    jump: isPressed(keys.jump),
  };
}

export function getP2Input(): PhysicsInput {
  return {
    left: isPressed(P2_2P_KEYS.left),
    right: isPressed(P2_2P_KEYS.right),
    jump: isPressed(P2_2P_KEYS.jump),
  };
}

/** Override input for when confusion power-up is active. */
export function applyConfusion(input: PhysicsInput): PhysicsInput {
  return { left: input.right, right: input.left, jump: input.jump };
}
