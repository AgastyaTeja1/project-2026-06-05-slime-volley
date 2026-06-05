export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 500;
export const GROUND_Y = 440;
export const SKY_HORIZON = 260;

export const NET_X = CANVAS_WIDTH / 2;
export const NET_HEIGHT = 80;
export const NET_HALF_WIDTH = 7;
export const NET_TOP_Y = GROUND_Y - NET_HEIGHT;

export const BALL_RADIUS = 15;
export const SLIME_BASE_RADIUS = 48;

export const GRAVITY = 1800;
export const SLIME_JUMP_VY = -750;
export const SLIME_MOVE_SPEED = 360;
export const BALL_BOUNCE = 0.80;
export const BALL_FRICTION = 0.98;
export const MIN_BALL_SPEED = 200;
export const MAX_BALL_SPEED = 950;

export const SCORE_DELAY_MS = 1800;
export const SERVE_DELAY_MS = 800;

export const POWERUP_SPAWN_INTERVAL = 12000;
export const POWERUP_LIFETIME = 10000;

// Slime bounds by player
export const P1_MIN_X = SLIME_BASE_RADIUS;
export const P1_MAX_X = NET_X - NET_HALF_WIDTH - SLIME_BASE_RADIUS - 2;
export const P2_MIN_X = NET_X + NET_HALF_WIDTH + SLIME_BASE_RADIUS + 2;
export const P2_MAX_X = CANVAS_WIDTH - SLIME_BASE_RADIUS;

export const P1_START_X = 180;
export const P2_START_X = 620;
export const SLIME_START_Y = GROUND_Y;

// AI tuning
export const AI_REACTION: Record<string, number> = {
  easy: 0.45,
  medium: 0.72,
  hard: 0.95,
};
export const AI_SPEED_FACTOR: Record<string, number> = {
  easy: 0.65,
  medium: 0.85,
  hard: 1.0,
};
export const AI_ERROR_RANGE: Record<string, number> = {
  easy: 60,
  medium: 25,
  hard: 6,
};
