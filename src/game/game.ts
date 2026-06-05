import type {
  BallState,
  SlimeState,
  PowerUpPickup,
  Particle,
  GameOptions,
  GameScreen,
} from '../types/index.js';
import {
  GROUND_Y,
  BALL_RADIUS,
  SLIME_BASE_RADIUS,
  P1_START_X,
  P2_START_X,
  SLIME_START_Y,
  SCORE_DELAY_MS,
  SERVE_DELAY_MS,
} from '../constants.js';
import {
  stepBall,
  stepSlime,
  resolveBallSlimeCollision,
  createServeBall,
} from './physics.js';
import { computeAIInput, resetAI } from './ai.js';
import { getP1Input, getP2Input } from './controls.js';
import {
  trySpawnPowerUp,
  expirePickups,
  checkSlimePickup,
  applyPowerUp,
  tickPowerUps,
  getJumpMultiplier,
  getSpeedMultiplier,
  getBallRadiusMultiplier,
  resetPowerUpSpawner,
} from './powerup.js';
import {
  updateParticles,
  spawnScoreExplosion,
  spawnHitSpark,
} from '../rendering/particles.js';
import { renderFrame } from '../rendering/renderer.js';
import {
  playHit,
  playWallHit,
  playScore,
  playJump,
  playPowerUp,
  playGameWin,
} from '../audio/sounds.js';

export interface ScoreState {
  p1: number;
  p2: number;
}

export interface GameEventHandlers {
  onScoreChange: (score: ScoreState) => void;
  onGameOver: (winner: 1 | 2, score: ScoreState) => void;
  onAnnounce: (msg: string) => void;
  onPowerUpChange: (slimes: [SlimeState, SlimeState]) => void;
}

export class SlimeVolleyGame {
  private ctx: CanvasRenderingContext2D;
  private options: GameOptions;
  private handlers: GameEventHandlers;

  private ball: BallState = createServeBall(1);
  private effectiveBallRadius = BALL_RADIUS;
  private slimes: [SlimeState, SlimeState];
  private pickups: PowerUpPickup[] = [];
  private particles: Particle[] = [];
  private score: ScoreState = { p1: 0, p2: 0 };
  private servingPlayer: 1 | 2 = 1;
  private _screen: GameScreen = 'playing';

  private lastTime = 0;
  private rafId = 0;
  private waitingToServe = false;
  private serveAt = 0;
  private gameOver = false;

  constructor(
    canvas: HTMLCanvasElement,
    options: GameOptions,
    handlers: GameEventHandlers
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;
    this.options = options;
    this.handlers = handlers;
    this.slimes = [this.createSlime(1), this.createSlime(2)];
  }

  private createSlime(id: 1 | 2): SlimeState {
    const custom = id === 1 ? this.options.p1 : this.options.p2;
    return {
      id,
      x: id === 1 ? P1_START_X : P2_START_X,
      y: SLIME_START_Y,
      vx: 0,
      vy: 0,
      onGround: true,
      radius: SLIME_BASE_RADIUS,
      color: custom.color,
      eyeStyle: custom.eyeStyle,
      name: custom.name,
      activePowerUp: null,
      powerUpExpiry: 0,
    };
  }

  start(): void {
    this.gameOver = false;
    this._screen = 'playing';
    resetPowerUpSpawner();
    resetAI(2);
    this.ball = createServeBall(this.servingPlayer);
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  stop(): void {
    cancelAnimationFrame(this.rafId);
  }

  pause(): void {
    this._screen = 'paused';
    cancelAnimationFrame(this.rafId);
  }

  resume(): void {
    this._screen = 'playing';
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  getScreen(): GameScreen {
    return this._screen;
  }

  private loop = (now: number): void => {
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(rawDt, 0.05);

    if (!this.gameOver) {
      this.update(dt, now);
    }

    renderFrame(
      this.ctx,
      this.ball,
      this.effectiveBallRadius,
      this.slimes,
      this.pickups,
      this.particles,
      now
    );

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number, now: number): void {
    updateParticles(this.particles, dt);

    if (this.waitingToServe) {
      if (now >= this.serveAt) {
        this.waitingToServe = false;
        this.ball = createServeBall(this.servingPlayer);
      }
      this.updateSlimes(dt, now);
      return;
    }

    this.updateSlimes(dt, now);
    this.updateBall(dt, now);

    if (this.options.powerUpsEnabled) {
      this.updatePowerUps(now);
    }
  }

  private updateSlimes(dt: number, now: number): void {
    for (const slime of this.slimes) {
      tickPowerUps(slime, now);
      const wasOnGround = slime.onGround;
      const rawInput = this.getRawInput(slime, now);
      stepSlime(slime, rawInput, dt, {
        speedMultiplier: getSpeedMultiplier(slime),
        jumpMultiplier: getJumpMultiplier(slime),
      });
      if (!wasOnGround && slime.onGround) {
        spawnHitSpark(this.particles, slime.x, slime.y);
      }
      if (!wasOnGround && rawInput.jump && slime.onGround) {
        playJump();
      }
    }
  }

  private getRawInput(slime: SlimeState, now: number) {
    if (slime.id === 1) {
      return getP1Input(this.options.mode === 'vs-player');
    }
    if (this.options.mode === 'vs-player') {
      return getP2Input();
    }
    return computeAIInput(slime, this.ball, this.options.difficulty, now);
  }

  private prevBallX = 0;

  private updateBall(dt: number, _now: number): void {
    this.effectiveBallRadius = BALL_RADIUS * getBallRadiusMultiplier([...this.slimes]);
    this.prevBallX = this.ball.x;

    const result = stepBall(this.ball, dt);

    const hitWall =
      (this.ball.x <= this.effectiveBallRadius && this.prevBallX > this.effectiveBallRadius) ||
      (this.ball.x >= 800 - this.effectiveBallRadius &&
        this.prevBallX < 800 - this.effectiveBallRadius);
    if (hitWall) playWallHit();

    for (const slime of this.slimes) {
      const hit = resolveBallSlimeCollision(this.ball, slime);
      if (hit) {
        playHit();
        spawnHitSpark(this.particles, this.ball.x, this.ball.y);
      }
    }

    if (result !== 'none') {
      this.handlePoint(result);
    }
  }

  private handlePoint(result: 'p1-court' | 'p2-court'): void {
    if (this.gameOver) return;
    const scorer: 1 | 2 = result === 'p1-court' ? 2 : 1;
    this.servingPlayer = scorer;

    spawnScoreExplosion(
      this.particles,
      this.ball.x,
      GROUND_Y,
      scorer === 1 ? this.slimes[0].color : this.slimes[1].color
    );
    playScore(scorer);

    if (scorer === 1) this.score.p1++;
    else this.score.p2++;

    this.handlers.onScoreChange({ ...this.score });
    const scorerName = scorer === 1 ? this.slimes[0].name : this.slimes[1].name;
    this.handlers.onAnnounce(`${scorerName} scores! 🎉`);

    const now = performance.now();
    this.ball = { ...this.ball, vx: 0, vy: 0 };
    this.waitingToServe = true;
    this.serveAt = now + SCORE_DELAY_MS + SERVE_DELAY_MS;

    if (
      this.score.p1 >= this.options.maxScore ||
      this.score.p2 >= this.options.maxScore
    ) {
      this.gameOver = true;
      const winner = this.score.p1 >= this.options.maxScore ? 1 : 2;
      playGameWin();
      setTimeout(() => {
        this._screen = 'gameover';
        this.handlers.onGameOver(winner, { ...this.score });
      }, 1400);
    }
  }

  private updatePowerUps(now: number): void {
    const newPickup = trySpawnPowerUp(now, this.pickups);
    if (newPickup) this.pickups.push(newPickup);
    expirePickups(this.pickups, now);

    for (const slime of this.slimes) {
      const pickup = checkSlimePickup(slime, this.pickups, now);
      if (pickup) {
        applyPowerUp(slime, pickup.kind, now);
        playPowerUp();
        this.handlers.onPowerUpChange([...this.slimes] as [SlimeState, SlimeState]);
        this.handlers.onAnnounce(`${slime.name} got ${pickup.kind}! ⚡`);
      }
    }
    this.handlers.onPowerUpChange([...this.slimes] as [SlimeState, SlimeState]);
  }

  getScore(): ScoreState {
    return { ...this.score };
  }

  getSlimes(): [SlimeState, SlimeState] {
    return this.slimes;
  }
}
