import type { SlimeState, BallState, AIDifficulty } from '../types/index.js';
import type { PhysicsInput } from './physics.js';
import { predictBallLandingX } from './physics.js';
import {
  NET_X,
  GROUND_Y,
  SLIME_BASE_RADIUS,
  AI_REACTION,
  AI_SPEED_FACTOR,
  AI_ERROR_RANGE,
  P2_MIN_X,
  P2_MAX_X,
} from '../constants.js';

interface AIState {
  targetX: number;
  lastUpdateTime: number;
  errorOffset: number;
  reactionTimer: number;
}

const aiStates = new Map<number, AIState>();

function getAIState(slimeId: number): AIState {
  if (!aiStates.has(slimeId)) {
    aiStates.set(slimeId, {
      targetX: NET_X + (P2_MAX_X - NET_X) / 2,
      lastUpdateTime: 0,
      errorOffset: 0,
      reactionTimer: 0,
    });
  }
  return aiStates.get(slimeId)!;
}

export function resetAI(slimeId: number): void {
  aiStates.delete(slimeId);
}

/** Compute AI input for the given slime based on ball state. */
export function computeAIInput(
  slime: SlimeState,
  ball: BallState,
  difficulty: AIDifficulty,
  now: number
): PhysicsInput {
  const state = getAIState(slime.id);
  const reaction = AI_REACTION[difficulty];
  const speedFactor = AI_SPEED_FACTOR[difficulty];
  const errorRange = AI_ERROR_RANGE[difficulty];

  const ballOnMySide = ball.x > NET_X;
  const ballComingTowardMe = ball.vx > 0;
  const shouldTrack = ballOnMySide || (ballComingTowardMe && ball.x > NET_X - 150);

  // Update target periodically based on reaction speed
  const updateInterval = 60 + (1 - reaction) * 300; // ms
  if (now - state.lastUpdateTime > updateInterval) {
    state.lastUpdateTime = now;
    state.errorOffset = (Math.random() - 0.5) * errorRange * 2;

    if (shouldTrack) {
      const targetGroundY = GROUND_Y - slime.radius;
      const predictedX = predictBallLandingX(ball, targetGroundY);
      state.targetX = Math.max(P2_MIN_X, Math.min(P2_MAX_X, predictedX + state.errorOffset));
    } else {
      // Rest near center of own court
      state.targetX = NET_X + (P2_MAX_X - NET_X) / 2 + state.errorOffset * 0.5;
    }
  }

  const dx = state.targetX - slime.x;
  const threshold = 12 * (1 / speedFactor);

  const left = dx < -threshold;
  const right = dx > threshold;

  // Jump decision
  let jump = false;
  if (slime.onGround && ballOnMySide) {
    const nearBallX = Math.abs(slime.x - ball.x) < slime.radius * 3;
    const ballFalling = ball.vy > -100;
    const ballReachable = ball.y < GROUND_Y - slime.radius * 2.5;

    if (nearBallX && ballFalling && ballReachable) {
      // Hard AI always jumps when needed; easier AIs sometimes skip
      const jumpChance = reaction;
      jump = Math.random() < jumpChance;
    }

    // Pro-active jump when ball is coming high
    if (ball.vy < -300 && ball.x > NET_X + SLIME_BASE_RADIUS && Math.abs(slime.x - ball.x) < 80) {
      jump = Math.random() < reaction * 0.6;
    }
  }

  return { left, right, jump };
}
