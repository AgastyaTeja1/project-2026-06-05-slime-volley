import { describe, it, expect } from 'vitest';
import type { BallState, SlimeState } from '../src/types/index.js';
import {
  stepBall,
  resolveBallSlimeCollision,
  stepSlime,
  createServeBall,
  predictBallLandingX,
} from '../src/game/physics.js';
import {
  CANVAS_WIDTH,
  GROUND_Y,
  BALL_RADIUS,
  NET_X,
  NET_TOP_Y,
  SLIME_BASE_RADIUS,
  P1_START_X,
  SLIME_START_Y,
} from '../src/constants.js';

function makeBall(overrides: Partial<BallState> = {}): BallState {
  return { x: 200, y: 300, vx: 0, vy: 0, spin: 0, ...overrides };
}

function makeSlime(overrides: Partial<SlimeState> = {}): SlimeState {
  return {
    id: 1,
    x: P1_START_X,
    y: SLIME_START_Y,
    vx: 0,
    vy: 0,
    onGround: true,
    radius: SLIME_BASE_RADIUS,
    color: '#f97316',
    eyeStyle: 'normal',
    name: 'Test',
    activePowerUp: null,
    powerUpExpiry: 0,
    ...overrides,
  };
}

describe('stepBall', () => {
  it('applies gravity over time', () => {
    const ball = makeBall({ vy: 0 });
    stepBall(ball, 1 / 60);
    expect(ball.vy).toBeGreaterThan(0);
  });

  it('detects ground collision in p1 court', () => {
    const ball = makeBall({ x: 200, y: GROUND_Y - BALL_RADIUS, vy: 100 });
    const result = stepBall(ball, 0.1);
    expect(result).toBe('p1-court');
    expect(ball.y).toBeLessThanOrEqual(GROUND_Y);
  });

  it('detects ground collision in p2 court', () => {
    const ball = makeBall({ x: 600, y: GROUND_Y - BALL_RADIUS, vy: 100 });
    const result = stepBall(ball, 0.1);
    expect(result).toBe('p2-court');
  });

  it('bounces off left wall', () => {
    const ball = makeBall({ x: BALL_RADIUS + 1, vx: -200 });
    stepBall(ball, 1 / 60);
    expect(ball.vx).toBeGreaterThan(0);
  });

  it('bounces off right wall', () => {
    const ball = makeBall({ x: CANVAS_WIDTH - BALL_RADIUS - 1, vx: 200 });
    stepBall(ball, 1 / 60);
    expect(ball.vx).toBeLessThan(0);
  });

  it('bounces off net top', () => {
    const ball = makeBall({ x: NET_X, y: NET_TOP_Y + BALL_RADIUS + 1, vy: 200 });
    stepBall(ball, 1 / 60);
    // Ball should be reflected or repositioned
    expect(ball.y).toBeLessThanOrEqual(NET_TOP_Y + BALL_RADIUS + 5);
  });

  it('stays below ceiling', () => {
    const ball = makeBall({ y: BALL_RADIUS, vy: -500 });
    stepBall(ball, 0.05);
    expect(ball.y).toBeGreaterThanOrEqual(BALL_RADIUS);
  });

  it('returns none for mid-air ball', () => {
    const ball = makeBall({ x: 200, y: 200, vy: -100 });
    const result = stepBall(ball, 1 / 60);
    expect(result).toBe('none');
  });
});

describe('resolveBallSlimeCollision', () => {
  it('detects collision when ball overlaps slime', () => {
    const slime = makeSlime({ x: 200, y: SLIME_START_Y });
    const ball = makeBall({ x: 200, y: SLIME_START_Y - SLIME_BASE_RADIUS + 5, vx: 0, vy: 100 });
    const hit = resolveBallSlimeCollision(ball, slime);
    expect(hit).toBe(true);
  });

  it('does not collide when ball is far away', () => {
    const slime = makeSlime({ x: 200, y: SLIME_START_Y });
    const ball = makeBall({ x: 400, y: 200 });
    const hit = resolveBallSlimeCollision(ball, slime);
    expect(hit).toBe(false);
  });

  it('reflects ball velocity upward on top collision', () => {
    const slime = makeSlime({ x: 200, y: SLIME_START_Y });
    const ball = makeBall({
      x: 200,
      y: SLIME_START_Y - SLIME_BASE_RADIUS + 5,
      vx: 0,
      vy: 200,
    });
    resolveBallSlimeCollision(ball, slime);
    expect(ball.vy).toBeLessThan(0);
  });

  it('does not collide with bottom of slime', () => {
    const slime = makeSlime({ x: 200, y: SLIME_START_Y });
    // Ball directly below slime center
    const ball = makeBall({ x: 200, y: SLIME_START_Y + 10, vy: -100 });
    const hit = resolveBallSlimeCollision(ball, slime);
    expect(hit).toBe(false);
  });

  it('separates overlapping objects', () => {
    const slime = makeSlime({ x: 200, y: SLIME_START_Y });
    const ball = makeBall({
      x: 200,
      y: SLIME_START_Y - SLIME_BASE_RADIUS + 2,
      vy: 300,
    });
    resolveBallSlimeCollision(ball, slime);
    const dist = Math.sqrt(
      (ball.x - slime.x) ** 2 + (ball.y - slime.y) ** 2
    );
    expect(dist).toBeGreaterThanOrEqual(BALL_RADIUS + SLIME_BASE_RADIUS - 1);
  });
});

describe('stepSlime', () => {
  it('moves left when left input', () => {
    const slime = makeSlime({ x: 200, vx: 0 });
    stepSlime(slime, { left: true, right: false, jump: false }, 1 / 60);
    expect(slime.vx).toBeLessThan(0);
  });

  it('moves right when right input', () => {
    const slime = makeSlime({ x: 200, vx: 0 });
    stepSlime(slime, { left: false, right: true, jump: false }, 1 / 60);
    expect(slime.vx).toBeGreaterThan(0);
  });

  it('jumps when jump input and on ground', () => {
    const slime = makeSlime({ onGround: true });
    stepSlime(slime, { left: false, right: false, jump: true }, 1 / 60);
    expect(slime.vy).toBeLessThan(0);
    expect(slime.onGround).toBe(false);
  });

  it('does not jump when already airborne', () => {
    const slime = makeSlime({ onGround: false, vy: -300 });
    const origVy = slime.vy;
    stepSlime(slime, { left: false, right: false, jump: true }, 1 / 60);
    // vy should not be reset to jump value (may increase due to gravity)
    expect(slime.vy).toBeGreaterThan(origVy); // gravity applied
  });

  it('lands back on ground after jump', () => {
    const slime = makeSlime({ onGround: true });
    stepSlime(slime, { left: false, right: false, jump: true }, 1 / 60);
    // Simulate many frames
    for (let i = 0; i < 200; i++) {
      stepSlime(slime, { left: false, right: false, jump: false }, 1 / 60);
    }
    expect(slime.y).toBe(SLIME_START_Y);
    expect(slime.onGround).toBe(true);
  });

  it('respects jump multiplier', () => {
    const slime1 = makeSlime({ onGround: true });
    const slime2 = makeSlime({ onGround: true });
    stepSlime(slime1, { left: false, right: false, jump: true }, 1 / 60, { jumpMultiplier: 1 });
    stepSlime(slime2, { left: false, right: false, jump: true }, 1 / 60, { jumpMultiplier: 1.5 });
    expect(slime2.vy).toBeLessThan(slime1.vy); // more negative = higher jump
  });

  it('applies speed multiplier', () => {
    const slime1 = makeSlime({ x: 200 });
    const slime2 = makeSlime({ x: 200 });
    stepSlime(slime1, { left: false, right: true, jump: false }, 1 / 60, { speedMultiplier: 1 });
    stepSlime(slime2, { left: false, right: true, jump: false }, 1 / 60, { speedMultiplier: 1.5 });
    expect(Math.abs(slime2.vx)).toBeGreaterThan(Math.abs(slime1.vx));
  });
});

describe('createServeBall', () => {
  it('creates ball on p1 side for player 1 serve', () => {
    const ball = createServeBall(1);
    expect(ball.x).toBeLessThan(NET_X);
    expect(ball.vy).toBeLessThan(0); // going up
  });

  it('creates ball on p2 side for player 2 serve', () => {
    const ball = createServeBall(2);
    expect(ball.x).toBeGreaterThan(NET_X);
    expect(ball.vy).toBeLessThan(0);
  });

  it('ball starts above ground', () => {
    const ball = createServeBall(1);
    expect(ball.y).toBeLessThan(GROUND_Y);
  });
});

describe('predictBallLandingX', () => {
  it('returns a valid x coordinate', () => {
    const ball: BallState = { x: 200, y: 200, vx: 150, vy: -200, spin: 0 };
    const result = predictBallLandingX(ball, GROUND_Y - SLIME_BASE_RADIUS);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThanOrEqual(CANVAS_WIDTH);
  });

  it('predicts roughly correct landing spot for simple trajectory', () => {
    const ball: BallState = { x: 600, y: 300, vx: 0, vy: 0, spin: 0 };
    const result = predictBallLandingX(ball, GROUND_Y - SLIME_BASE_RADIUS);
    // Ball is falling straight down, should land near x=600
    expect(Math.abs(result - 600)).toBeLessThan(100);
  });
});
