# 🏐 Slime Volley

![TypeScript](https://img.shields.io/badge/TypeScript-5.4-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.2-646CFF?logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Tests-51%20passing-22c55e?logo=vitest&logoColor=white)
![Canvas API](https://img.shields.io/badge/Canvas-API-orange)
![Web Audio](https://img.shields.io/badge/Web%20Audio-API-8B5CF6)
![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-blue)

> **Bouncy browser arcade madness — play classic Slime Volleyball against AI or a friend, with customizable slimes, power-ups, and beach vibes. Zero dependencies, pure canvas fun.**

---

## The Problem It Solves

You're at work, on a lunch break, waiting for a CI pipeline. You want to play a quick, fun game — but you don't want to download anything, create an account, or sit through an ad. You just want to bounce a ball.

Slime Volley brings back the pure joy of the classic 2000s Flash game era, rebuilt for the modern web. Two jelly blobs, one ball, a net between them — first to 7 wins. That's it. The rules are so simple a 5-year-old understands them, yet the physics make every match feel completely different.

Beyond being a nostalgia trip, this project is a complete example of how to build a performant, well-structured browser game using nothing but the Canvas 2D API, Web Audio API, and modern TypeScript. No game engine, no heavy dependencies — just physics math and requestAnimationFrame.

---

## Features

- 🤖 **AI Opponent (3 difficulties)** — Easy lets you win, Medium is a fair fight, Hard will destroy you. The AI uses physics simulation to predict ball landing positions, adding realistic errors based on difficulty level
- 👥 **2-Player Local Mode** — Share a keyboard (WASD vs Arrow Keys) for couch co-op / versus mode
- 🎨 **Slime Customizer** — Pick body color (8 options), eye style (normal, happy, sunglasses, angry), and name your slime
- ⚡ **Power-Up System** — Enable optional power-ups: Super Jump 🚀, Giant Mode 🔷, Speed Boost ⚡, Tiny Ball 🔮 — items appear on the court and can be grabbed by running over them
- 🏖️ **Beautiful Beach Scene** — Procedurally animated sky, drifting clouds, shimmering sea waves, and sand ground — all rendered on canvas every frame
- 🎶 **Web Audio Sounds** — Satisfying synthesized sound effects for hits, wall bounces, net collisions, scoring, and match wins — using only the Web Audio API, no audio files needed
- 🏆 **Match System** — Score pips track progress toward 5/7/10-point matches, with animated celebration effects and a proper game-over screen
- ⏸ **Pause & Resume** — ESC to pause, full pause overlay with resume/restart/quit options
- 📦 **Zero Runtime Dependencies** — Pure TypeScript, Canvas API, and Web Audio API. Ships as a 23KB gzipped bundle

---

## Tech Stack

| Technology | Purpose | Why Chosen |
|---|---|---|
| **TypeScript 5.4 (strict)** | Language | Full type safety, great DX, catches bugs at compile time |
| **Vite 5** | Build tool & dev server | Instant HMR, ES module native, tiny output |
| **Canvas 2D API** | Game rendering | Low-level control, no framework overhead, 60fps |
| **Web Audio API** | Sound effects | Zero file dependencies, synthesized sounds in <10 lines each |
| **Vitest** | Test framework | Vite-native, fast, zero config |
| **Nginx (Alpine)** | Production server | Minimal Docker image, gzip, cache headers |

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  Browser                                                       │
│  ┌─────────────┐    ┌──────────────────────────────────────┐ │
│  │   index.html │    │  src/main.ts (UI orchestrator)       │ │
│  │  ┌─────────┐ │    │  ┌──────────────────────────────┐   │ │
│  │  │ Canvas  │◄├────┤  │  SlimeVolleyGame (game.ts)    │   │ │
│  │  │  800×500│ │    │  │  ┌─────────┐ ┌────────────┐  │   │ │
│  │  └─────────┘ │    │  │  │ physics │ │ ai.ts       │  │   │ │
│  │  ┌─────────┐ │    │  │  │  .ts    │ │ (predict+  │  │   │ │
│  │  │ HTML    │ │    │  │  └─────────┘ │  react)     │  │   │ │
│  │  │ Overlays│ │    │  │  ┌─────────┐ └────────────┘  │   │ │
│  │  │ (glass- │ │    │  │  │controls │ ┌────────────┐  │   │ │
│  │  │  morph) │ │    │  │  │  .ts    │ │ powerup.ts │  │   │ │
│  │  └─────────┘ │    │  │  └─────────┘ └────────────┘  │   │ │
│  └─────────────┘ │    │  └──────────────────────────────┘   │ │
│                   │    │  ┌────────────┐ ┌──────────────┐   │ │
│                   │    │  │renderer.ts │ │ sounds.ts    │   │ │
│                   │    │  │(canvas 2D) │ │(Web Audio)   │   │ │
│                   │    │  └────────────┘ └──────────────┘   │ │
│                   │    └──────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────┘

Game Loop (requestAnimationFrame):
  update(dt) → stepSlimes → stepBall → checkCollisions → spawnPowerUps
  render()   → sky → sea → ground → net → pickups → slimes → ball → particles
```

---

## Project Structure

```
slime-volley/
├── index.html                  # Single HTML page with menus, HUD, overlays
├── src/
│   ├── main.ts                 # Entry point: UI wiring, menu logic, game start/stop
│   ├── constants.ts            # All game constants (physics, dimensions, AI tuning)
│   ├── types/
│   │   └── index.ts            # TypeScript interfaces, enums, config maps
│   ├── game/
│   │   ├── physics.ts          # Pure physics functions (stepBall, stepSlime, collisions)
│   │   ├── ai.ts               # AI controller with ball prediction and difficulty levels
│   │   ├── controls.ts         # Keyboard input handler (P1: WASD, P2: Arrows)
│   │   ├── powerup.ts          # Power-up spawning, pickup, application, expiry
│   │   └── game.ts             # SlimeVolleyGame class: main game loop, state management
│   ├── rendering/
│   │   ├── renderer.ts         # All Canvas 2D drawing (background, slimes, ball, pickups)
│   │   └── particles.ts        # Particle system for score explosions and hit sparks
│   └── audio/
│       └── sounds.ts           # Web Audio API synth: hit, bounce, score, win sounds
├── tests/
│   ├── physics.test.ts         # 25 tests: ball physics, slime physics, collision detection
│   ├── ai.test.ts              # 5 tests: AI input correctness, difficulty differences
│   └── game.test.ts            # 21 tests: power-ups, serve, particles
├── Dockerfile                  # Multi-stage: Node builder → nginx:alpine runner
├── Dockerfile.dev              # Dev container with hot-reload
├── docker-compose.yml          # Production: single service on port 3000
├── docker-compose.dev.yml      # Dev: volume mounts for hot-reload
├── nginx.conf                  # nginx with gzip, cache headers, SPA routing
├── vite.config.ts              # Vite + Vitest config
├── tsconfig.json               # TypeScript strict config
├── eslint.config.js            # ESLint with TypeScript rules
└── .prettierrc                 # Prettier formatting config
```

---

## Quick Start (Docker)

```bash
# 1. Clone
git clone https://github.com/AgastyaTeja1/project-2026-06-05-slime-volley.git
cd project-2026-06-05-slime-volley

# 2. Configure (optional — no env vars required)
cp .env.example .env

# 3. Build & launch
docker-compose up -d

# 4. Play!
open http://localhost:3000
```

---

## Local Dev Setup

### Prerequisites
- Node.js 20+
- npm 9+

### Install

```bash
npm install
```

### Run Dev Server (with HMR)

```bash
npm run dev
# → http://localhost:3000
```

### Build for Production

```bash
npm run build
npm run preview  # preview production build locally
```

### Run Tests

```bash
npm test                # run once
npm run test:watch      # watch mode
```

### Type Check

```bash
npm run typecheck
```

### Lint

```bash
npm run lint
npm run lint:fix
```

---

## Environment Variables

| Variable | Required | Default | Description | Example |
|---|---|---|---|---|
| *(none)* | — | — | This is a fully client-side app with no server-side variables | — |

---

## Game Controls

| Action | Player 1 | Player 2 (2P mode) |
|---|---|---|
| Move Left | `A` | `←` |
| Move Right | `D` | `→` |
| Jump | `W` | `↑` |
| Pause | `ESC` | `ESC` |
| Restart (game over) | `R` | `R` |

In **vs-AI mode**, Player 1 can also use `←` `→` `↑` arrow keys.

---

## Physics System

The physics engine in `src/game/physics.ts` implements:

### Ball Physics
- **Gravity**: 1800 px/s² (feels snappy and responsive)
- **Friction**: 2% per 60fps frame (slight air resistance)
- **Spin**: accumulated from slime hit offset, fades over time (visual-only, affects rendering rotation)
- **Max speed**: 950 px/s (prevents tunneling)
- **Bounce**: 0.8 restitution on ground, slight energy loss
- **Net collision**: AABB overlap detection with minimum-penetration-axis resolution

### Slime-Ball Collision
- Circle-circle collision between ball (15px radius) and slime (48px radius, full circle for physics)
- Only collides with **top half** of slime (dy ≤ 0 relative to slime center)
- Impulse-based resolution with 0.9 restitution
- Slime velocity transferred to ball (0.35× horizontal, 0.20× vertical) — enables spiking
- Minimum post-collision speed enforced (200 px/s) to keep gameplay dynamic

### AI Prediction
The AI simulates `predictBallLandingX()` — a forward integration of the ball's trajectory (300 steps at 60fps) to estimate where the ball will land on the AI's side. Difficulty affects:
- Reaction interval (how often target is updated)
- Error offset (Gaussian-like random offset added to predicted X)
- Jump trigger probability

---

## Power-Up System

Power-ups spawn every 12 seconds (when enabled). Up to 2 active pickups at a time. Each pickup expires after 10 seconds if not collected.

| Power-Up | Effect | Duration |
|---|---|---|
| 🚀 Super Jump | 1.45× jump height | 7 seconds |
| 🔷 Giant | 1.5× slime radius (bigger hit area) | 6 seconds |
| ⚡ Speed | 1.5× movement speed | 5 seconds |
| 🔮 Tiny Ball | 0.55× ball radius (harder to see and hit) | 8 seconds |

---

## Design System

### Color Palette
- **Background**: `#0f172a` (deep navy)
- **Player 1 accent**: `#f97316` (orange)
- **Player 2 accent**: `#3b82f6` (blue)
- **Gold accent**: `#fbbf24` (highlights, buttons)
- **Glass**: `rgba(255,255,255,0.08)` with `border: rgba(255,255,255,0.18)`

### UI Trends Implemented

1. **Glassmorphism** — All overlays use `backdrop-filter: blur(8-20px)` with `bg-white/8`, `border-white/18`, and layered shadows
2. **Gradient text & buttons** — The title uses a 3-stop CSS gradient; primary buttons use an animated shimmer gradient
3. **Micro-interactions** — `active:scale-95` on all buttons; hover: `translateY(-2px)`, brightness shifts, shadow intensification
4. **Shimmer animation** — The "vs AI" button has a looping `background-position` shimmer effect (200% → -200%)
5. **Float animation** — The game title bobs up and down with a smooth sine-wave CSS animation
6. **Pulse glow** — Primary CTA button has a breathing box-shadow glow pulse
7. **Score pips** — GitHub-contribution-style dots fill as score increases, with color-coded transitions

### Canvas Rendering Layers
1. Procedural sky gradient (deep blue → sky blue)
2. Drifting clouds (8 pre-computed positions, slow parallax offset)
3. Sea with shimmering wave lines (sine-wave overlay at 6 depths)
4. Sand ground (gradient + subtle dot texture)
5. Net (gradient fill + horizontal grid lines + gold cap)
6. Power-up orbs (radial gradient + emoji + pulsing ring)
7. Slimes (radial gradient body + speculer sheen + eyes, expression-dependent)
8. Ball (radial gradient + seam lines + rotating shine)
9. Particles (alpha-faded circles with gravity)

---

## Performance

- **60 FPS target** — requestAnimationFrame loop with capped `dt` (max 50ms) to prevent spiral-of-death
- **No DOM manipulation during gameplay** — only canvas draw calls and a few HUD text updates
- **Particle pool** — particles are spliced out in-place as they die (no per-frame allocation)
- **AI prediction cached** — target X is only recalculated every 60–360ms (difficulty-dependent), not every frame
- **Build size** — 22.8KB JS (8.2KB gzipped), no runtime dependencies
- **Image-rendering: crisp-edges** — prevents sub-pixel blurring on canvas scaling

---

## Security

- **No user data collected** — fully offline, no tracking, no cookies
- **No eval / innerHTML** — all DOM manipulation uses textContent and createElement
- **Content Security** — nginx adds `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`
- **Input sanitization** — player name is capped at 12 characters via `maxlength` attribute and trim() on read
- **No server** — no attack surface beyond static file serving

---

## Deployment

### Railway

```bash
# Connect GitHub repo → Railway auto-detects Dockerfile
railway up
```

### Fly.io

```bash
fly launch --dockerfile Dockerfile
fly deploy
```

### DigitalOcean App Platform

1. Create new App → GitHub repo
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Deploy

### VPS / Self-Hosted

```bash
git clone https://github.com/AgastyaTeja1/project-2026-06-05-slime-volley.git
cd project-2026-06-05-slime-volley
docker-compose up -d
# Accessible on port 3000
```

---

## Known Limitations

- **No mobile touch controls** — the game requires a keyboard; a future version could add on-screen D-pad + jump buttons
- **No network multiplayer** — 2-player mode is local only (share keyboard); WebSocket-based real-time multiplayer would require a backend
- **No save states** — scores are in memory only; refreshing resets everything
- **AI difficulty gap** — Hard AI is notably better than Medium; an intermediate "Medium-Hard" level could smooth the curve
- **Single audio context** — rapid successive sounds may overlap or clip; a proper audio mixer would queue/layer sounds better
- **Canvas scaling** — the game renders at a fixed 800×500 internal resolution; very small viewports (< 400px wide) may crop the canvas

---

## Contributing

1. Fork the repo and create a feature branch: `git checkout -b feat/your-feature`
2. All new code must pass `npm run typecheck` and `npm test`
3. Follow the existing code style (Prettier + ESLint will enforce it)
4. Physics changes must come with updated tests in `tests/physics.test.ts`
5. PR descriptions should explain *why* the change is needed, not just what it does
6. Keep PRs focused — one feature/fix per PR

**Coding standards:**
- Strict TypeScript — no `any` without justification
- Pure functions preferred for game logic (easier to test)
- Keep rendering code in `renderer.ts`, physics in `physics.ts`
- No magic numbers — add new constants to `constants.ts`

---

## License

MIT © 2026 — do whatever you want with it, just don't blame me when the Hard AI destroys you.
