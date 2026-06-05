import { describe, it, expect, beforeEach } from 'vitest';
import type { SlimeState, BallState } from '../src/types/index.js';
import { computeAIInput, resetAI } from '../src/game/ai.js';
import { CANVAS_WIDTH, NET_X, SLIME_BASE_RADIUS, P2_START_X, SLIME_START_Y } from '../src/constants.js';

function makeAISlime(overrides: Partial<SlimeState> = {}): SlimeState {
  return {
    id: 2,
    x: P2_START_X,
    y: SLIME_START_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    radius: SLIME_BASE_RADIUS,
    color: '#3b82f6',
    eyeStyle: 'normal',
    name: 'AI',
    activePowerUp: null,
    powerUpExpiry: 0,
    ...overrides,
  };
}

function makeBall(overrides: Partial<BallState> = {}): BallState {
  return { x: NET_X + 100, y: 300, vx: 50, vy: 200, spin: 0, ...overrides };
}

describe('computeAIInput', () => {
  beforeEach(() => {
    resetAI(2);
  });

  it('returns an input object with left/right/jump booleans', () => {
    const slime = makeAISlime();
    const ball = makeBall();
    const input = computeAIInput(slime, ball, 'medium', performance.now());
    expect(typeof input.left).toBe('boolean');
    expect(typeof input.right).toBe('boolean');
    expect(typeof input.jump).toBe('boolean');
  });

  it('does not move both left and right simultaneously', () => {
    const slime = makeAISlime();
    const ball = makeBall();
    const input = computeAIInput(slime, ball, 'hard', performance.now());
    expect(input.left && input.right).toBe(false);
  });

  it('attempts to track ball on its side', () => {
    const slime = makeAISlime({ x: P2_START_X });
    // Ball on AI's side but far from slime
    const ball = makeBall({ x: CANVAS_WIDTH - 80, y: 300, vx: -100, vy: 200 });
    const inputs: ReturnType<typeof computeAIInput>[] = [];
    // Advance time to trigger reaction
    const startTime = performance.now();
    for (let i = 0; i < 10; i++) {
      inputs.push(computeAIInput(slime, ball, 'hard', startTime + i * 100));
    }
    const movedLeft = inputs.some(inp => inp.left);
    const movedRight = inputs.some(inp => inp.right);
    // AI should at least want to move in some direction
    expect(movedLeft || movedRight).toBe(true);
  });

  it('easy AI is less reactive than hard AI — may stand still more', () => {
    resetAI(2);
    // Run many frames and count how many have movement for each difficulty
    const slime = makeAISlime();
    const ball = makeBall({ x: CANVAS_WIDTH - 100, y: 200, vx: -50, vy: 100 });
    let hardMoves = 0;
    let easyMoves = 0;
    const now = performance.now();
    for (let i = 0; i < 50; i++) {
      resetAI(2);
      const hardInput = computeAIInput({ ...slime }, ball, 'hard', now + i * 100);
      if (hardInput.left || hardInput.right) hardMoves++;
      resetAI(2);
      const easyInput = computeAIInput({ ...slime }, ball, 'easy', now + i * 100);
      if (easyInput.left || easyInput.right) easyMoves++;
    }
    // Hard AI should move at least as often as easy AI on average
    expect(hardMoves).toBeGreaterThanOrEqual(easyMoves);
  });

  it('AI does not jump when ball is on opposite side', () => {
    const slime = makeAISlime({ x: P2_START_X, onGround: true });
    const ball = makeBall({ x: 100, y: 300, vx: -50, vy: 200 }); // ball on P1 side
    let jumpCount = 0;
    const now = performance.now();
    for (let i = 0; i < 20; i++) {
      const input = computeAIInput(slime, ball, 'hard', now + i * 50);
      if (input.jump) jumpCount++;
    }
    // Should rarely/never jump when ball is on opponent's side
    expect(jumpCount).toBeLessThan(5);
  });
});
