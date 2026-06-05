import { initControls, setCallbacks } from './game/controls.js';
import { SlimeVolleyGame } from './game/game.js';
import type { GameOptions, SlimeState } from './types/index.js';
import { SLIME_COLORS, EYE_OPTIONS, POWERUP_CONFIG } from './types/index.js';

// ── DOM refs ──────────────────────────────────────────────────────────────────
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const hud = document.getElementById('hud') as HTMLElement;
const pauseBtn = document.getElementById('pause-btn') as HTMLButtonElement;
const announce = document.getElementById('announce') as HTMLElement;
const powerupIndicators = document.getElementById('powerup-indicators') as HTMLElement;

const overlayMenu = document.getElementById('overlay-menu') as HTMLElement;
const overlayCustomize = document.getElementById('overlay-customize') as HTMLElement;
const overlayPause = document.getElementById('overlay-pause') as HTMLElement;
const overlayGameover = document.getElementById('overlay-gameover') as HTMLElement;

const scoreP1El = document.getElementById('score-display-p1') as HTMLElement;
const scoreP2El = document.getElementById('score-display-p2') as HTMLElement;
const p1LabelEl = document.getElementById('p1-label') as HTMLElement;
const p2LabelEl = document.getElementById('p2-label') as HTMLElement;
const pipsP1El = document.getElementById('pips-p1') as HTMLElement;
const pipsP2El = document.getElementById('pips-p2') as HTMLElement;

const winnerEmoji = document.getElementById('winner-emoji') as HTMLElement;
const winnerText = document.getElementById('winner-text') as HTMLElement;
const finalScore = document.getElementById('final-score') as HTMLElement;

// ── Game state ────────────────────────────────────────────────────────────────
let gameInstance: SlimeVolleyGame | null = null;
let announceTimer = 0;

const options: GameOptions = {
  mode: 'vs-ai',
  difficulty: 'medium',
  maxScore: 7,
  powerUpsEnabled: false,
  p1: { color: SLIME_COLORS[0], eyeStyle: 'happy', name: 'Sunny' },
  p2: { color: SLIME_COLORS[1], eyeStyle: 'normal', name: 'Storm' },
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function showOverlay(el: HTMLElement): void {
  el.classList.remove('hidden');
}
function hideOverlay(el: HTMLElement): void {
  el.classList.add('hidden');
}
function setActiveToggle(group: HTMLElement, attr: string, value: string): void {
  group.querySelectorAll<HTMLElement>('[' + attr + ']').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute(attr) === value);
  });
}
function triggerAnnounce(msg: string): void {
  announce.textContent = msg;
  announce.classList.add('show');
  clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => announce.classList.remove('show'), 1600);
}

// ── Score UI ──────────────────────────────────────────────────────────────────
function buildPips(el: HTMLElement, count: number, max: number, side: 1 | 2): void {
  el.innerHTML = '';
  for (let i = 0; i < max; i++) {
    const pip = document.createElement('div');
    pip.className = 'pip' + (i < count ? (side === 1 ? ' filled-p1' : ' filled-p2') : '');
    el.appendChild(pip);
  }
}

function updateHUD(score: { p1: number; p2: number }): void {
  scoreP1El.textContent = String(score.p1);
  scoreP2El.textContent = String(score.p2);
  buildPips(pipsP1El, score.p1, options.maxScore, 1);
  buildPips(pipsP2El, score.p2, options.maxScore, 2);
}

// ── Customizer ────────────────────────────────────────────────────────────────
function buildCustomizer(): void {
  (['p1', 'p2'] as const).forEach((pid, idx) => {
    const colorRow = document.getElementById(`${pid}-colors`) as HTMLElement;
    colorRow.innerHTML = '';
    SLIME_COLORS.forEach(c => {
      const dot = document.createElement('button');
      dot.className = 'color-dot' + (c === options[pid].color ? ' selected' : '');
      dot.style.background = c;
      dot.setAttribute('aria-label', `Color ${c}`);
      dot.addEventListener('click', () => {
        options[pid].color = c;
        colorRow.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected'));
        dot.classList.add('selected');
      });
      colorRow.appendChild(dot);
    });

    const eyeGroup = document.getElementById(`${pid}-eyes`) as HTMLElement;
    eyeGroup.innerHTML = '';
    EYE_OPTIONS.forEach(({ style, label }) => {
      const btn = document.createElement('button');
      btn.className = 'toggle-btn' + (style === options[pid].eyeStyle ? ' active' : '');
      btn.textContent = label;
      btn.addEventListener('click', () => {
        options[pid].eyeStyle = style;
        eyeGroup.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
      });
      eyeGroup.appendChild(btn);
    });

    const nameInput = document.getElementById(`${pid}-name`) as HTMLInputElement;
    nameInput.value = options[pid].name;
    nameInput.addEventListener('input', () => {
      options[pid].name = nameInput.value.trim() || (idx === 0 ? 'Sunny' : 'Storm');
    });
  });
}

// ── Power-up HUD ──────────────────────────────────────────────────────────────
function updatePowerUpIndicators(slimes: [SlimeState, SlimeState]): void {
  powerupIndicators.innerHTML = '';
  for (const slime of slimes) {
    if (!slime.activePowerUp) continue;
    const kind = slime.activePowerUp;
    const config = POWERUP_CONFIG[kind];
    const timeLeft = Math.max(0, Math.ceil((slime.powerUpExpiry - performance.now()) / 1000));
    const div = document.createElement('div');
    div.className = 'pu-indicator';
    div.style.borderColor = config.color;
    div.innerHTML = `<span>${config.emoji}</span><span style="color:${config.color}">${slime.name}</span><span style="color:#94a3b8">${timeLeft}s</span>`;
    powerupIndicators.appendChild(div);
  }
}

// ── Start game ────────────────────────────────────────────────────────────────
function startGame(): void {
  gameInstance?.stop();
  gameInstance = null;

  hideOverlay(overlayMenu);
  hideOverlay(overlayPause);
  hideOverlay(overlayGameover);

  hud.classList.remove('hidden');
  pauseBtn.classList.remove('hidden');
  pauseBtn.textContent = '⏸';

  p1LabelEl.textContent = options.p1.name;
  p2LabelEl.textContent =
    options.mode === 'vs-ai' ? `AI (${options.difficulty})` : options.p2.name;
  updateHUD({ p1: 0, p2: 0 });

  gameInstance = new SlimeVolleyGame(canvas, { ...options }, {
    onScoreChange: score => updateHUD(score),
    onGameOver: (winner, score) => {
      hud.classList.add('hidden');
      pauseBtn.classList.add('hidden');
      winnerEmoji.textContent = winner === 1 ? '🌟' : '⚡';
      winnerText.textContent = `${winner === 1 ? options.p1.name : options.p2.name} Wins!`;
      winnerText.style.color = winner === 1 ? 'var(--p1-color)' : 'var(--p2-color)';
      finalScore.textContent = `${score.p1} – ${score.p2}`;
      showOverlay(overlayGameover);
    },
    onAnnounce: msg => triggerAnnounce(msg),
    onPowerUpChange: slimes => updatePowerUpIndicators(slimes),
  });

  setCallbacks({
    onPause: () => {
      if (gameInstance?.getScreen() === 'playing') {
        gameInstance.pause();
        showOverlay(overlayPause);
        pauseBtn.textContent = '▶';
      }
    },
    onRestart: () => {
      if (gameInstance?.getScreen() === 'gameover') {
        hideOverlay(overlayGameover);
        startGame();
      }
    },
  });

  gameInstance.start();
}

// ── Menu wiring ───────────────────────────────────────────────────────────────
(document.getElementById('btn-vs-ai') as HTMLButtonElement).addEventListener('click', () => {
  options.mode = 'vs-ai';
  startGame();
});

(document.getElementById('btn-vs-player') as HTMLButtonElement).addEventListener('click', () => {
  options.mode = 'vs-player';
  startGame();
});

(document.getElementById('btn-customize') as HTMLButtonElement).addEventListener('click', () => {
  buildCustomizer();
  hideOverlay(overlayMenu);
  showOverlay(overlayCustomize);
});

(document.getElementById('btn-save-customize') as HTMLButtonElement).addEventListener('click', () => {
  hideOverlay(overlayCustomize);
  showOverlay(overlayMenu);
});

// Difficulty
(document.getElementById('difficulty-group') as HTMLElement)
  .querySelectorAll<HTMLButtonElement>('[data-diff]')
  .forEach(btn => {
    btn.addEventListener('click', () => {
      options.difficulty = btn.dataset.diff as GameOptions['difficulty'];
      setActiveToggle(
        document.getElementById('difficulty-group') as HTMLElement,
        'data-diff',
        options.difficulty
      );
    });
  });

// Win score
(document.getElementById('winscore-group') as HTMLElement)
  .querySelectorAll<HTMLButtonElement>('[data-score]')
  .forEach(btn => {
    btn.addEventListener('click', () => {
      options.maxScore = parseInt(btn.dataset.score ?? '7', 10);
      setActiveToggle(
        document.getElementById('winscore-group') as HTMLElement,
        'data-score',
        String(options.maxScore)
      );
    });
  });

// Power-ups
(document.getElementById('powerups-toggle') as HTMLInputElement).addEventListener('change', e => {
  options.powerUpsEnabled = (e.target as HTMLInputElement).checked;
});

// Pause overlay
(document.getElementById('btn-resume') as HTMLButtonElement).addEventListener('click', () => {
  gameInstance?.resume();
  hideOverlay(overlayPause);
  pauseBtn.textContent = '⏸';
});
(document.getElementById('btn-restart-pause') as HTMLButtonElement).addEventListener('click', () => {
  hideOverlay(overlayPause);
  startGame();
});
(document.getElementById('btn-quit-pause') as HTMLButtonElement).addEventListener('click', () => {
  gameInstance?.stop();
  gameInstance = null;
  hideOverlay(overlayPause);
  hud.classList.add('hidden');
  pauseBtn.classList.add('hidden');
  showOverlay(overlayMenu);
  pauseBtn.textContent = '⏸';
});

// Pause button
pauseBtn.addEventListener('click', () => {
  if (gameInstance?.getScreen() === 'playing') {
    gameInstance.pause();
    showOverlay(overlayPause);
    pauseBtn.textContent = '▶';
  } else if (gameInstance?.getScreen() === 'paused') {
    gameInstance.resume();
    hideOverlay(overlayPause);
    pauseBtn.textContent = '⏸';
  }
});

// Game over
(document.getElementById('btn-rematch') as HTMLButtonElement).addEventListener('click', () => {
  hideOverlay(overlayGameover);
  startGame();
});
(document.getElementById('btn-menu-gameover') as HTMLButtonElement).addEventListener('click', () => {
  gameInstance?.stop();
  gameInstance = null;
  hideOverlay(overlayGameover);
  showOverlay(overlayMenu);
});

// ── Init ──────────────────────────────────────────────────────────────────────
initControls();

// Draw idle beach scene on canvas
(function () {
  const ctx2d = canvas.getContext('2d');
  if (!ctx2d) return;
  const sky = ctx2d.createLinearGradient(0, 0, 0, canvas.height);
  sky.addColorStop(0, '#0f2c6e');
  sky.addColorStop(0.52, '#4fc3f7');
  sky.addColorStop(0.52, '#1565c0');
  sky.addColorStop(0.88, '#42a5f5');
  sky.addColorStop(0.88, '#f4c44a');
  sky.addColorStop(1, '#c07a10');
  ctx2d.fillStyle = sky;
  ctx2d.fillRect(0, 0, canvas.width, canvas.height);
  // Net
  ctx2d.fillStyle = '#ffffff';
  ctx2d.fillRect(396, 360, 14, 80);
  ctx2d.fillStyle = '#ffcc02';
  ctx2d.fillRect(394, 357, 18, 7);
})();
