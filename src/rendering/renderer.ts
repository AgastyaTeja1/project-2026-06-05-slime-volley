import type { BallState, SlimeState, PowerUpPickup, Particle, EyeStyle } from '../types/index.js';
import { POWERUP_CONFIG } from '../types/index.js';
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  GROUND_Y,
  SKY_HORIZON,
  NET_X,
  NET_HEIGHT,
  NET_HALF_WIDTH,
  NET_TOP_Y,
} from '../constants.js';
import { drawParticles } from './particles.js';

// Pre-computed cloud positions (stable across frames)
const CLOUDS = [
  { x: 80, y: 60, r: 28, s: 0.6 },
  { x: 200, y: 40, r: 20, s: 0.9 },
  { x: 370, y: 55, r: 35, s: 0.7 },
  { x: 580, y: 35, r: 25, s: 0.8 },
  { x: 700, y: 65, r: 32, s: 0.65 },
  { x: 140, y: 100, r: 18, s: 0.5 },
  { x: 460, y: 90, r: 22, s: 0.75 },
];

let cloudOffset = 0;

export function renderFrame(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  ballRadius: number,
  slimes: [SlimeState, SlimeState],
  pickups: PowerUpPickup[],
  particles: Particle[],
  time: number
): void {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  drawSky(ctx, time);
  drawClouds(ctx, time);
  drawSea(ctx, time);
  drawGround(ctx);
  drawNet(ctx);

  for (const p of pickups) {
    if (p.active) drawPickup(ctx, p, time);
  }

  for (const slime of slimes) {
    drawSlime(ctx, slime, time);
  }

  drawBall(ctx, ball, ballRadius, time);
  drawParticles(ctx, particles);

  cloudOffset = (cloudOffset + 0.008) % 1;
}

function drawSky(ctx: CanvasRenderingContext2D, _time: number): void {
  const grad = ctx.createLinearGradient(0, 0, 0, SKY_HORIZON);
  grad.addColorStop(0, '#0f2c6e');
  grad.addColorStop(0.5, '#1a5fb4');
  grad.addColorStop(1, '#4fc3f7');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, SKY_HORIZON);
}

function drawClouds(ctx: CanvasRenderingContext2D, time: number): void {
  ctx.save();
  for (const c of CLOUDS) {
    const drift = ((time * 0.00003 * c.s + cloudOffset) % 1.2) - 0.1;
    const cx = (c.x + drift * CANVAS_WIDTH) % (CANVAS_WIDTH + 80) - 40;
    const cy = c.y;
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#e0f0ff';
    drawCloud(ctx, cx, cy, c.r);
  }
  ctx.restore();
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.8, y - r * 0.3, r * 0.75, 0, Math.PI * 2);
  ctx.arc(x - r * 0.7, y - r * 0.1, r * 0.65, 0, Math.PI * 2);
  ctx.arc(x + r * 1.5, y + r * 0.1, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawSea(ctx: CanvasRenderingContext2D, time: number): void {
  // Sea fills from horizon to ground
  const grad = ctx.createLinearGradient(0, SKY_HORIZON, 0, GROUND_Y);
  grad.addColorStop(0, '#1565c0');
  grad.addColorStop(0.4, '#1976d2');
  grad.addColorStop(1, '#42a5f5');
  ctx.fillStyle = grad;
  ctx.fillRect(0, SKY_HORIZON, CANVAS_WIDTH, GROUND_Y - SKY_HORIZON);

  // Wave shimmer
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  for (let i = 0; i < 6; i++) {
    const waveY = SKY_HORIZON + 20 + i * 30 + Math.sin(time * 0.001 + i) * 4;
    ctx.beginPath();
    for (let x = 0; x <= CANVAS_WIDTH; x += 8) {
      const y = waveY + Math.sin((x * 0.02) + time * 0.002 + i * 1.2) * 5;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawGround(ctx: CanvasRenderingContext2D): void {
  // Sand
  const grad = ctx.createLinearGradient(0, GROUND_Y, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, '#f4c44a');
  grad.addColorStop(0.3, '#e8a82b');
  grad.addColorStop(1, '#c07a10');
  ctx.fillStyle = grad;
  ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);

  // Sand texture dots
  ctx.save();
  ctx.globalAlpha = 0.15;
  ctx.fillStyle = '#a05010';
  for (let i = 0; i < 40; i++) {
    const x = (i * 37 + 20) % CANVAS_WIDTH;
    const y = GROUND_Y + 5 + (i * 13) % (CANVAS_HEIGHT - GROUND_Y - 10);
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNet(ctx: CanvasRenderingContext2D): void {
  const netLeft = NET_X - NET_HALF_WIDTH;
  const netRight = NET_X + NET_HALF_WIDTH;

  // Net post shadow
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(netLeft + 2, NET_TOP_Y + 2, NET_HALF_WIDTH * 2, NET_HEIGHT);

  // Net body gradient
  const grad = ctx.createLinearGradient(netLeft, 0, netRight, 0);
  grad.addColorStop(0, '#fafafa');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#e0e0e0');
  ctx.fillStyle = grad;
  ctx.fillRect(netLeft, NET_TOP_Y, NET_HALF_WIDTH * 2, NET_HEIGHT);

  // Net lines horizontal
  ctx.save();
  ctx.strokeStyle = 'rgba(100,100,100,0.4)';
  ctx.lineWidth = 1;
  for (let y = NET_TOP_Y + 10; y < GROUND_Y; y += 12) {
    ctx.beginPath();
    ctx.moveTo(netLeft, y);
    ctx.lineTo(netRight, y);
    ctx.stroke();
  }
  ctx.restore();

  // Net top cap
  ctx.fillStyle = '#ffcc02';
  ctx.fillRect(netLeft - 2, NET_TOP_Y - 3, NET_HALF_WIDTH * 2 + 4, 7);
  ctx.strokeStyle = '#e6a800';
  ctx.lineWidth = 1;
  ctx.strokeRect(netLeft - 2, NET_TOP_Y - 3, NET_HALF_WIDTH * 2 + 4, 7);
}

function drawSlime(ctx: CanvasRenderingContext2D, slime: SlimeState, time: number): void {
  const { x, y, radius, color, eyeStyle, activePowerUp } = slime;

  // Power-up glow
  if (activePowerUp) {
    const glow = POWERUP_CONFIG[activePowerUp].color;
    const pulse = 0.4 + 0.3 * Math.sin(time * 0.006);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 24;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius + 6, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Shadow
  ctx.save();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 2, radius * 0.85, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Body gradient
  const bodyGrad = ctx.createRadialGradient(x - radius * 0.2, y - radius * 0.4, 2, x, y, radius);
  bodyGrad.addColorStop(0, lightenColor(color, 60));
  bodyGrad.addColorStop(0.5, color);
  bodyGrad.addColorStop(1, darkenColor(color, 40));

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  // Outline
  ctx.strokeStyle = darkenColor(color, 60);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Sheen highlight
  ctx.save();
  ctx.globalAlpha = 0.35;
  const sheenGrad = ctx.createRadialGradient(
    x - radius * 0.25, y - radius * 0.5, 1,
    x - radius * 0.25, y - radius * 0.3, radius * 0.55
  );
  sheenGrad.addColorStop(0, 'rgba(255,255,255,0.9)');
  sheenGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheenGrad;
  ctx.beginPath();
  ctx.arc(x, y, radius, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Eyes
  drawEyes(ctx, x, y, radius, eyeStyle, time);
}

function drawEyes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  style: EyeStyle,
  time: number
): void {
  const eyeY = y - r * 0.38;
  const eyeSpacing = r * 0.38;
  const eyeR = r * 0.16;
  const pupilR = eyeR * 0.55;

  if (style === 'sunglasses') {
    // Cool shades
    ctx.save();
    ctx.fillStyle = '#1a1a2e';
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 1.5;
    [-eyeSpacing, eyeSpacing].forEach(ox => {
      ctx.beginPath();
      ctx.roundRect(x + ox - eyeR * 1.2, eyeY - eyeR * 0.6, eyeR * 2.4, eyeR * 1.4, eyeR * 0.4);
      ctx.fill();
      ctx.stroke();
    });
    // Bridge
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x - eyeSpacing + eyeR * 1.2, eyeY);
    ctx.lineTo(x + eyeSpacing - eyeR * 1.2, eyeY);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // Whites
  ctx.save();
  [-eyeSpacing, eyeSpacing].forEach(ox => {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + ox, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    const pupilOffX = style === 'angry' ? ox * 0.15 : 0;
    const blink = style === 'happy' && Math.floor(time / 2500) % 8 === 0 ? 0.2 : 1;
    ctx.fillStyle = '#1a1a2e';
    ctx.save();
    ctx.scale(1, blink);
    ctx.beginPath();
    ctx.arc(x + ox + pupilOffX, eyeY / blink, pupilR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Eye shine
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x + ox - eyeR * 0.25, eyeY - eyeR * 0.25, eyeR * 0.25, 0, Math.PI * 2);
    ctx.fill();

    if (style === 'angry') {
      // Angry brows
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const bx = x + ox;
      ctx.moveTo(bx - eyeR, eyeY - eyeR * 1.2);
      ctx.lineTo(bx + eyeR * (ox < 0 ? 0.7 : -0.3), eyeY - eyeR * 1.6);
      ctx.stroke();
    }
  });
  ctx.restore();

  // Happy mouth
  if (style === 'happy') {
    ctx.save();
    ctx.strokeStyle = darkenColor('#ffffff', 20);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y - r * 0.12, r * 0.22, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBall(
  ctx: CanvasRenderingContext2D,
  ball: BallState,
  ballRadius: number,
  time: number
): void {
  const { x, y, spin } = ball;

  // Shadow
  ctx.save();
  ctx.globalAlpha = 0.2;
  const shadowScale = Math.max(0.3, 1 - (GROUND_Y - y) / 400);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, GROUND_Y + 1, ballRadius * 1.2 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(spin * 0.5 + time * 0.002);

  // Ball gradient
  const grad = ctx.createRadialGradient(-ballRadius * 0.25, -ballRadius * 0.35, 1, 0, 0, ballRadius);
  grad.addColorStop(0, '#fff9c4');
  grad.addColorStop(0.35, '#ffeb3b');
  grad.addColorStop(0.7, '#ff9800');
  grad.addColorStop(1, '#e64a19');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, ballRadius, 0, Math.PI * 2);
  ctx.fill();

  // Ball seam
  ctx.strokeStyle = 'rgba(200,80,0,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, ballRadius * 0.85, 0.2, Math.PI + 0.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, ballRadius * 0.85, Math.PI + 0.2, Math.PI * 2 + 0.2);
  ctx.stroke();

  // Shine
  ctx.globalAlpha = 0.6;
  const shineGrad = ctx.createRadialGradient(-ballRadius * 0.3, -ballRadius * 0.3, 0, 0, 0, ballRadius * 0.7);
  shineGrad.addColorStop(0, 'rgba(255,255,255,0.9)');
  shineGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shineGrad;
  ctx.beginPath();
  ctx.arc(0, 0, ballRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, p: PowerUpPickup, time: number): void {
  const config = POWERUP_CONFIG[p.kind];
  const age = time - p.spawnTime;
  const bob = Math.sin(age * 0.004) * 5;
  const glow = 0.4 + 0.3 * Math.sin(age * 0.005);
  const px = p.x;
  const py = p.y - 15 + bob;

  ctx.save();
  ctx.shadowColor = config.color;
  ctx.shadowBlur = 16 * glow;

  // Orb background
  const grad = ctx.createRadialGradient(px, py, 2, px, py, 18);
  grad.addColorStop(0, lightenColor(config.color, 60));
  grad.addColorStop(0.6, config.color);
  grad.addColorStop(1, darkenColor(config.color, 30));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(px, py, 18, 0, Math.PI * 2);
  ctx.fill();

  // Emoji
  ctx.shadowBlur = 0;
  ctx.font = '16px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(config.emoji, px, py);

  // Ring
  ctx.globalAlpha = glow * 0.7;
  ctx.strokeStyle = config.color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

// Color helpers
function lightenColor(hex: string, amount: number): string {
  return shiftColor(hex, amount);
}
function darkenColor(hex: string, amount: number): string {
  return shiftColor(hex, -amount);
}
function shiftColor(hex: string, amount: number): string {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.min(255, Math.max(0, (num >> 16) + amount));
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xff) + amount));
  const b = Math.min(255, Math.max(0, (num & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}
