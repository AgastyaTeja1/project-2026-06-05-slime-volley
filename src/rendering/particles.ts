import type { Particle } from '../types/index.js';

export function spawnParticles(
  particles: Particle[],
  x: number,
  y: number,
  count: number,
  color: string,
  speedScale = 1
): void {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.8;
    const speed = (120 + Math.random() * 200) * speedScale;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 80,
      life: 1,
      maxLife: 0.6 + Math.random() * 0.6,
      color,
      radius: 3 + Math.random() * 5,
      gravity: 600,
    });
  }
}

export function spawnScoreExplosion(
  particles: Particle[],
  x: number,
  y: number,
  color: string
): void {
  spawnParticles(particles, x, y, 24, color, 1.6);
  // Star-burst secondary ring
  for (let i = 0; i < 12; i++) {
    const angle = (Math.PI * 2 * i) / 12;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * 60,
      vy: Math.sin(angle) * 60,
      life: 1,
      maxLife: 1.0,
      color: '#ffffff',
      radius: 2,
      gravity: 0,
    });
  }
}

export function spawnHitSpark(particles: Particle[], x: number, y: number): void {
  spawnParticles(particles, x, y, 8, '#ffffff', 0.7);
}

export function updateParticles(particles: Particle[], dt: number): void {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt / p.maxLife;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life) * 0.9;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
