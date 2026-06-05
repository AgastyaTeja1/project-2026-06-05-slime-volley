import { describe, it, expect } from 'vitest';
import type { SlimeState, PowerUpPickup } from '../src/types/index.js';
import { createServeBall } from '../src/game/physics.js';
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
} from '../src/game/powerup.js';
import { SLIME_BASE_RADIUS, P1_START_X, SLIME_START_Y, GROUND_Y } from '../src/constants.js';
import { spawnParticles, updateParticles } from '../src/rendering/particles.js';
import type { Particle } from '../src/types/index.js';

function makeSlime(id: 1 | 2, overrides: Partial<SlimeState> = {}): SlimeState {
  return {
    id,
    x: id === 1 ? P1_START_X : 620,
    y: SLIME_START_Y,
    vx: 0, vy: 0,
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

describe('createServeBall', () => {
  it('produces valid ball state', () => {
    const ball = createServeBall(1);
    expect(ball.x).toBeGreaterThan(0);
    expect(ball.y).toBeLessThan(GROUND_Y);
    expect(typeof ball.vx).toBe('number');
    expect(typeof ball.vy).toBe('number');
  });

  it('p1 serve ball moves toward p2', () => {
    const ball = createServeBall(1);
    expect(ball.vx).toBeGreaterThan(0);
  });

  it('p2 serve ball moves toward p1', () => {
    const ball = createServeBall(2);
    expect(ball.vx).toBeLessThan(0);
  });
});

describe('powerup system', () => {
  it('trySpawnPowerUp returns null when too soon', () => {
    resetPowerUpSpawner();
    const result = trySpawnPowerUp(performance.now(), []);
    // Just after reset, should return null (spawn interval hasn't elapsed)
    // Actually resetPowerUpSpawner sets lastSpawnTime = now so we need to advance
    expect(result).toBeNull();
  });

  it('trySpawnPowerUp creates pickup after interval', () => {
    resetPowerUpSpawner();
    const result = trySpawnPowerUp(performance.now() + 15000, []);
    expect(result).not.toBeNull();
    expect(result?.active).toBe(true);
    expect(result?.x).toBeGreaterThan(0);
  });

  it('expirePickups deactivates old pickups', () => {
    const pickups: PowerUpPickup[] = [
      { id: 1, x: 200, y: GROUND_Y - 25, kind: 'speed', active: true, spawnTime: 0 },
    ];
    expirePickups(pickups, 15000); // 15s later → expired (lifetime is 10s)
    expect(pickups[0].active).toBe(false);
  });

  it('checkSlimePickup returns pickup when slime is close', () => {
    const slime = makeSlime(1, { x: 200, y: GROUND_Y });
    const pickups: PowerUpPickup[] = [
      { id: 1, x: 200, y: GROUND_Y - 20, kind: 'speed', active: true, spawnTime: 0 },
    ];
    const result = checkSlimePickup(slime, pickups, performance.now());
    expect(result).not.toBeNull();
    expect(pickups[0].active).toBe(false);
  });

  it('checkSlimePickup returns null when slime is far', () => {
    const slime = makeSlime(1, { x: 400, y: GROUND_Y });
    const pickups: PowerUpPickup[] = [
      { id: 1, x: 100, y: GROUND_Y - 20, kind: 'speed', active: true, spawnTime: 0 },
    ];
    const result = checkSlimePickup(slime, pickups, performance.now());
    expect(result).toBeNull();
  });

  it('applyPowerUp sets active power-up', () => {
    const slime = makeSlime(1);
    applyPowerUp(slime, 'super-jump', performance.now());
    expect(slime.activePowerUp).toBe('super-jump');
    expect(slime.powerUpExpiry).toBeGreaterThan(performance.now());
  });

  it('applyPowerUp giant increases slime radius', () => {
    const slime = makeSlime(1);
    applyPowerUp(slime, 'giant', performance.now());
    expect(slime.radius).toBeGreaterThan(SLIME_BASE_RADIUS);
  });

  it('tickPowerUps removes expired power-up', () => {
    const slime = makeSlime(1);
    slime.activePowerUp = 'speed';
    slime.powerUpExpiry = performance.now() - 1000; // already expired
    tickPowerUps(slime, performance.now());
    expect(slime.activePowerUp).toBeNull();
  });

  it('getJumpMultiplier returns > 1 for super-jump', () => {
    const slime = makeSlime(1, { activePowerUp: 'super-jump' });
    expect(getJumpMultiplier(slime)).toBeGreaterThan(1);
  });

  it('getJumpMultiplier returns 1 normally', () => {
    const slime = makeSlime(1);
    expect(getJumpMultiplier(slime)).toBe(1);
  });

  it('getSpeedMultiplier returns > 1 for speed power-up', () => {
    const slime = makeSlime(1, { activePowerUp: 'speed' });
    expect(getSpeedMultiplier(slime)).toBeGreaterThan(1);
  });

  it('getBallRadiusMultiplier returns < 1 for tiny-ball', () => {
    const slimes: SlimeState[] = [
      makeSlime(1, { activePowerUp: 'tiny-ball' }),
      makeSlime(2),
    ];
    expect(getBallRadiusMultiplier(slimes)).toBeLessThan(1);
  });

  it('getBallRadiusMultiplier returns 1 normally', () => {
    const slimes: SlimeState[] = [makeSlime(1), makeSlime(2)];
    expect(getBallRadiusMultiplier(slimes)).toBe(1);
  });
});

describe('particles', () => {
  it('spawnParticles adds correct number of particles', () => {
    const particles: Particle[] = [];
    spawnParticles(particles, 100, 200, 10, '#ff0000');
    expect(particles.length).toBe(10);
  });

  it('particles have valid initial state', () => {
    const particles: Particle[] = [];
    spawnParticles(particles, 100, 200, 5, '#ff0000');
    for (const p of particles) {
      expect(p.life).toBeGreaterThan(0);
      expect(p.life).toBeLessThanOrEqual(1);
      expect(p.radius).toBeGreaterThan(0);
      expect(p.color).toBe('#ff0000');
    }
  });

  it('updateParticles decreases particle life', () => {
    const particles: Particle[] = [];
    spawnParticles(particles, 100, 200, 3, '#00ff00');
    const initialLives = particles.map(p => p.life);
    updateParticles(particles, 0.1);
    particles.forEach((p, i) => {
      expect(p.life).toBeLessThan(initialLives[i]);
    });
  });

  it('updateParticles removes dead particles', () => {
    const particles: Particle[] = [
      {
        x: 0, y: 0, vx: 0, vy: 0,
        life: 0.001,
        maxLife: 0.5,
        color: '#fff',
        radius: 3,
        gravity: 0,
      },
    ];
    updateParticles(particles, 1.0); // big dt to kill the particle
    expect(particles.length).toBe(0);
  });

  it('updateParticles moves particles', () => {
    const particles: Particle[] = [
      { x: 100, y: 100, vx: 200, vy: -100, life: 1, maxLife: 1, color: '#fff', radius: 3, gravity: 0 },
    ];
    updateParticles(particles, 0.1);
    expect(particles[0].x).toBeCloseTo(120, 0);
    expect(particles[0].y).toBeCloseTo(90, 0);
  });
});
