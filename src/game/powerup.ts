import type { PowerUpPickup, SlimeState, PowerUpKind } from '../types/index.js';
import { POWERUP_CONFIG } from '../types/index.js';
import {
  NET_X,
  GROUND_Y,
  POWERUP_SPAWN_INTERVAL,
  POWERUP_LIFETIME,
  SLIME_BASE_RADIUS,
} from '../constants.js';

let nextId = 0;
let lastSpawnTime = 0;

const ALL_KINDS: PowerUpKind[] = ['super-jump', 'giant', 'speed', 'tiny-ball'];

export function resetPowerUpSpawner(): void {
  lastSpawnTime = performance.now();
  nextId = 0;
}

export function trySpawnPowerUp(now: number, existing: PowerUpPickup[]): PowerUpPickup | null {
  if (now - lastSpawnTime < POWERUP_SPAWN_INTERVAL) return null;
  if (existing.filter(p => p.active).length >= 2) return null;
  lastSpawnTime = now;

  const side = Math.random() < 0.5 ? 'left' : 'right';
  const x =
    side === 'left'
      ? 80 + Math.random() * (NET_X - 160)
      : NET_X + 80 + Math.random() * (NET_X - 160);
  const kind = ALL_KINDS[Math.floor(Math.random() * ALL_KINDS.length)];

  return { id: nextId++, x, y: GROUND_Y - 25, kind, active: true, spawnTime: now };
}

export function expirePickups(pickups: PowerUpPickup[], currentTime: number): void {
  for (const p of pickups) {
    if (p.active && currentTime - p.spawnTime > POWERUP_LIFETIME) {
      p.active = false;
    }
  }
}

export function checkSlimePickup(
  slime: SlimeState,
  pickups: PowerUpPickup[],
  _now: number
): PowerUpPickup | null {
  for (const p of pickups) {
    if (!p.active) continue;
    const dx = slime.x - p.x;
    const dy = slime.y - p.y;
    if (Math.sqrt(dx * dx + dy * dy) < slime.radius + 20) {
      p.active = false;
      return p;
    }
  }
  return null;
}

export function applyPowerUp(slime: SlimeState, kind: PowerUpKind, now: number): void {
  slime.activePowerUp = kind;
  slime.powerUpExpiry = now + POWERUP_CONFIG[kind].duration;

  switch (kind) {
    case 'giant':
      slime.radius = SLIME_BASE_RADIUS * 1.5;
      break;
    case 'super-jump':
    case 'speed':
    case 'tiny-ball':
      slime.radius = SLIME_BASE_RADIUS;
      break;
  }
}

export function tickPowerUps(slime: SlimeState, now: number): void {
  if (slime.activePowerUp && now > slime.powerUpExpiry) {
    slime.activePowerUp = null;
    slime.radius = SLIME_BASE_RADIUS;
  }
}

export function getJumpMultiplier(slime: SlimeState): number {
  return slime.activePowerUp === 'super-jump' ? 1.45 : 1.0;
}

export function getSpeedMultiplier(slime: SlimeState): number {
  return slime.activePowerUp === 'speed' ? 1.5 : 1.0;
}

export function getBallRadiusMultiplier(slimes: SlimeState[]): number {
  return slimes.some(s => s.activePowerUp === 'tiny-ball') ? 0.55 : 1.0;
}
