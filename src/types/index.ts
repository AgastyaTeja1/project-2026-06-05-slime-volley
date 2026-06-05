export interface Vec2 {
  x: number;
  y: number;
}

export interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
}

export type EyeStyle = 'normal' | 'happy' | 'sunglasses' | 'angry';
export type PowerUpKind = 'super-jump' | 'giant' | 'speed' | 'tiny-ball';
export type AIDifficulty = 'easy' | 'medium' | 'hard';
export type GameMode = 'vs-ai' | 'vs-player';
export type GameScreen = 'menu' | 'customize' | 'playing' | 'paused' | 'gameover';

export interface SlimeState {
  id: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  onGround: boolean;
  radius: number;
  color: string;
  eyeStyle: EyeStyle;
  name: string;
  activePowerUp: PowerUpKind | null;
  powerUpExpiry: number;
}

export interface PowerUpPickup {
  id: number;
  x: number;
  y: number;
  kind: PowerUpKind;
  active: boolean;
  spawnTime: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  radius: number;
  gravity: number;
}

export interface SlimeCustomization {
  color: string;
  eyeStyle: EyeStyle;
  name: string;
}

export interface GameOptions {
  mode: GameMode;
  difficulty: AIDifficulty;
  maxScore: number;
  powerUpsEnabled: boolean;
  p1: SlimeCustomization;
  p2: SlimeCustomization;
}

export const SLIME_COLORS: string[] = [
  '#f97316',
  '#3b82f6',
  '#22c55e',
  '#ec4899',
  '#a855f7',
  '#eab308',
  '#06b6d4',
  '#ef4444',
];

export const EYE_OPTIONS: { style: EyeStyle; label: string }[] = [
  { style: 'normal', label: '😐' },
  { style: 'happy', label: '😄' },
  { style: 'sunglasses', label: '😎' },
  { style: 'angry', label: '😠' },
];

export const POWERUP_CONFIG: Record<
  PowerUpKind,
  { label: string; color: string; emoji: string; duration: number }
> = {
  'super-jump': { label: 'Super Jump', color: '#22c55e', emoji: '🚀', duration: 7000 },
  giant: { label: 'Giant', color: '#f97316', emoji: '🔷', duration: 6000 },
  speed: { label: 'Speed', color: '#fbbf24', emoji: '⚡', duration: 5000 },
  'tiny-ball': { label: 'Tiny Ball', color: '#ec4899', emoji: '🔮', duration: 8000 },
};
