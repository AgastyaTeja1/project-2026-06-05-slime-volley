import type { BallState, SlimeState } from '../types/index.js';
import {
  CANVAS_WIDTH,
  GROUND_Y,
  BALL_RADIUS,
  NET_X,
  NET_HALF_WIDTH,
  NET_TOP_Y,
  BALL_BOUNCE,
  BALL_FRICTION,
  MIN_BALL_SPEED,
  MAX_BALL_SPEED,
  GRAVITY,
  SLIME_MOVE_SPEED,
  SLIME_JUMP_VY,
  P1_MIN_X,
  P1_MAX_X,
  P2_MIN_X,
  P2_MAX_X,
  SLIME_START_Y,
  SLIME_BASE_RADIUS,
} from '../constants.js';

export interface PhysicsInput {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export interface StepSlimeOpts {
  speedMultiplier?: number;
  jumpMultiplier?: number;
}

/** Integrate ball position and velocity one step. Returns whether ball hit ground. */
export function stepBall(ball: BallState, dt: number): 'none' | 'p1-court' | 'p2-court' {
  ball.vy += GRAVITY * dt;
  ball.vx *= Math.pow(BALL_FRICTION, dt * 60);
  ball.spin *= Math.pow(0.97, dt * 60);

  const speed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (speed > MAX_BALL_SPEED) {
    const s = MAX_BALL_SPEED / speed;
    ball.vx *= s;
    ball.vy *= s;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  if (ball.y - BALL_RADIUS < 0) {
    ball.y = BALL_RADIUS;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.x - BALL_RADIUS < 0) {
    ball.x = BALL_RADIUS;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x + BALL_RADIUS > CANVAS_WIDTH) {
    ball.x = CANVAS_WIDTH - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx);
  }

  resolveNetCollision(ball);

  if (ball.y + BALL_RADIUS >= GROUND_Y) {
    ball.y = GROUND_Y - BALL_RADIUS;
    return ball.x < NET_X ? 'p1-court' : 'p2-court';
  }

  return 'none';
}

function resolveNetCollision(ball: BallState): void {
  const netLeft = NET_X - NET_HALF_WIDTH;
  const netRight = NET_X + NET_HALF_WIDTH;

  if (
    ball.x + BALL_RADIUS <= netLeft ||
    ball.x - BALL_RADIUS >= netRight ||
    ball.y + BALL_RADIUS <= NET_TOP_Y ||
    ball.y - BALL_RADIUS >= GROUND_Y
  ) {
    return;
  }

  const overlapLeft = ball.x + BALL_RADIUS - netLeft;
  const overlapRight = netRight - (ball.x - BALL_RADIUS);
  const overlapTop = ball.y + BALL_RADIUS - NET_TOP_Y;

  const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop);

  if (minOverlap === overlapTop) {
    ball.y = NET_TOP_Y - BALL_RADIUS;
    ball.vy = -Math.abs(ball.vy) * BALL_BOUNCE;
  } else if (overlapLeft <= overlapRight) {
    ball.x = netLeft - BALL_RADIUS;
    ball.vx = -Math.abs(ball.vx);
  } else {
    ball.x = netRight + BALL_RADIUS;
    ball.vx = Math.abs(ball.vx);
  }
}

/** Check and resolve ball-slime collision. Returns true if collision occurred. */
export function resolveBallSlimeCollision(ball: BallState, slime: SlimeState): boolean {
  const dx = ball.x - slime.x;
  const dy = ball.y - slime.y;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const minDist = BALL_RADIUS + slime.radius;

  if (dist >= minDist || dist === 0) return false;
  // Only collide with top half of slime (ball must be at or above slime center)
  if (dy > 0) return false;

  const nx = dx / dist;
  const ny = dy / dist;

  const overlap = minDist - dist;
  ball.x += nx * overlap;
  ball.y += ny * overlap;

  const relVx = ball.vx - slime.vx;
  const relVy = ball.vy - slime.vy;
  const dot = relVx * nx + relVy * ny;

  if (dot >= 0) return true;

  const restitution = 0.9;
  const impulse = -(1 + restitution) * dot;
  ball.vx += impulse * nx;
  ball.vy += impulse * ny;

  ball.vx += slime.vx * 0.35;
  ball.vy += slime.vy * 0.2;
  ball.spin += (dx / slime.radius) * 2;

  const newSpeed = Math.sqrt(ball.vx * ball.vx + ball.vy * ball.vy);
  if (newSpeed < MIN_BALL_SPEED) {
    const boost = MIN_BALL_SPEED / newSpeed;
    ball.vx *= boost;
    ball.vy *= boost;
  }

  return true;
}

/** Move and apply physics to a slime. */
export function stepSlime(
  slime: SlimeState,
  input: PhysicsInput,
  dt: number,
  opts: StepSlimeOpts = {}
): void {
  const speedMult = opts.speedMultiplier ?? 1;
  const jumpMult = opts.jumpMultiplier ?? 1;

  if (input.left) {
    slime.vx = -SLIME_MOVE_SPEED * speedMult;
  } else if (input.right) {
    slime.vx = SLIME_MOVE_SPEED * speedMult;
  } else {
    slime.vx *= Math.pow(0.75, dt * 60);
    if (Math.abs(slime.vx) < 5) slime.vx = 0;
  }

  if (input.jump && slime.onGround) {
    slime.vy = SLIME_JUMP_VY * jumpMult;
    slime.onGround = false;
  }

  if (!slime.onGround) {
    slime.vy += GRAVITY * dt;
  }

  slime.x += slime.vx * dt;
  slime.y += slime.vy * dt;

  if (slime.y >= SLIME_START_Y) {
    slime.y = SLIME_START_Y;
    slime.vy = 0;
    slime.onGround = true;
  }

  const effectiveR = slime.radius - SLIME_BASE_RADIUS;
  const [minX, maxX] =
    slime.id === 1
      ? [P1_MIN_X + effectiveR, P1_MAX_X - effectiveR]
      : [P2_MIN_X + effectiveR, P2_MAX_X - effectiveR];

  if (slime.x < minX) { slime.x = minX; slime.vx = 0; }
  if (slime.x > maxX) { slime.x = maxX; slime.vx = 0; }
}

/** Create a fresh ball state for serving. */
export function createServeBall(servingPlayer: 1 | 2): BallState {
  const x = servingPlayer === 1 ? 160 : CANVAS_WIDTH - 160;
  const vxBase = (servingPlayer === 1 ? 1 : -1) * (220 + Math.random() * 80);
  return { x, y: GROUND_Y - 200, vx: vxBase, vy: -480, spin: 0 };
}

/** Predict the x position where ball will be when its y reaches targetY. */
export function predictBallLandingX(ball: BallState, targetY: number, maxSteps = 300): number {
  let bx = ball.x;
  let by = ball.y;
  let bvx = ball.vx;
  let bvy = ball.vy;
  const dt = 1 / 60;

  for (let i = 0; i < maxSteps; i++) {
    bvy += GRAVITY * dt;
    bvx *= BALL_FRICTION;
    bx += bvx * dt;
    by += bvy * dt;

    if (bx - BALL_RADIUS < 0) { bx = BALL_RADIUS; bvx = Math.abs(bvx); }
    if (bx + BALL_RADIUS > CANVAS_WIDTH) { bx = CANVAS_WIDTH - BALL_RADIUS; bvx = -Math.abs(bvx); }

    const nL = NET_X - NET_HALF_WIDTH;
    const nR = NET_X + NET_HALF_WIDTH;
    if (bx + BALL_RADIUS > nL && bx - BALL_RADIUS < nR && by + BALL_RADIUS > NET_TOP_Y) {
      if (bx < NET_X) { bx = nL - BALL_RADIUS; bvx = -Math.abs(bvx); }
      else { bx = nR + BALL_RADIUS; bvx = Math.abs(bvx); }
    }

    if (by >= targetY) return bx;
  }
  return bx;
}
