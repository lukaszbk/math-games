import { escapeHtml, launchConfetti } from '../../shared/dom.js';
import { SFX, isSoundEnabled } from '../../shared/audio.js';
import { formatDurationClock } from '../../shared/progression.js';
import {
  ABILITIES,
  AUTHOR_CREDIT,
  CAT_PROFILES,
  FIRST_GRADE_CHEER,
  GAME_TITLE,
  REALISTIC_GALLERY,
  TEST_RULES,
  WAR_RULES,
  getAbilityById,
  getCatProfileById
} from './config.js';
import {
  createGrade1AddSubTestDeck,
  createGrade1AdditionDeck,
  createGrade3MultiplicationDeck,
  evaluateGrade1TestResult,
  evaluateGrade3TestResult
} from './math-engine.js';
import {
  applyWarDamage,
  createTapGestureClassifier,
  createWarHealth,
  getActiveCatProgress,
  loadSuperMeowSave,
  saveSuperMeowSave
} from './state.js';
import {
  BARN_WORLD,
  WAR_WORLD,
  checkPlayerObstacleHit,
  clampBarnPlayerPosition,
  clampWarPlayerPosition,
  createHallObstacles,
  createInitialWarMonsters,
  enforceMonsterBarnBuffer,
  findMonsterAtPoint,
  getHallProgressMeters,
  isPointOnQueenMonster,
  updateHallObstacles
} from './world-map.js';
import {
  drawAbilityCinematicOverlay,
  renderBarnScene,
  renderWarScene
} from './canvas-renderer.js';

function buildJumpingCatLoaderSVG(cat) {
  return `
    <div class="sm-loader-stage" aria-hidden="true">
      <div class="sm-loader-cat-bounce">
        <svg viewBox="0 0 180 150" width="170" height="142" class="sm-loader-cat-svg">
          <!-- Swishing tail -->
          <path d="M 48 92 Q 16 74 26 44" fill="none" stroke="${cat.coatDark}" stroke-width="14" stroke-linecap="round"/>
          <path d="M 48 92 Q 16 74 26 44" fill="none" stroke="${cat.coatHex}" stroke-width="9" stroke-linecap="round"/>
          <!-- Back stretched jumping legs -->
          <ellipse cx="52" cy="112" rx="14" ry="8" transform="rotate(28 52 112)" fill="${cat.coatDark}"/>
          <ellipse cx="128" cy="100" rx="14" ry="8" transform="rotate(-26 128 100)" fill="${cat.coatLight}" stroke="${cat.coatDark}" stroke-width="2.5"/>
          <!-- Body -->
          <ellipse cx="90" cy="86" rx="42" ry="26" transform="rotate(-10 90 86)" fill="${cat.coatHex}" stroke="${cat.coatDark}" stroke-width="3.5"/>
          <ellipse cx="104" cy="88" rx="18" ry="14" fill="${cat.coatLight}"/>
          <!-- Ears -->
          <polygon points="104,48 112,20 128,44" fill="${cat.coatHex}" stroke="${cat.coatDark}" stroke-width="3"/>
          <polygon points="109,44 114,28 123,43" fill="${cat.earInnerHex}"/>
          <polygon points="130,44 146,20 150,48" fill="${cat.coatHex}" stroke="${cat.coatDark}" stroke-width="3"/>
          <polygon points="134,43 144,29 146,45" fill="${cat.earInnerHex}"/>
          <!-- Head -->
          <circle cx="128" cy="56" r="24" fill="${cat.coatHex}" stroke="${cat.coatDark}" stroke-width="3.5"/>
          <!-- Eyes -->
          <ellipse cx="121" cy="54" rx="4.8" ry="5.4" fill="${cat.eyeHex}"/>
          <ellipse cx="137" cy="54" rx="4.8" ry="5.4" fill="${cat.eyeHex}"/>
          <circle cx="122" cy="54" r="2.3" fill="#0F172A"/>
          <circle cx="138" cy="54" r="2.3" fill="#0F172A"/>
          <circle cx="120" cy="52" r="1.4" fill="#FFFFFF"/>
          <circle cx="136" cy="52" r="1.4" fill="#FFFFFF"/>
          <!-- Nose & happy open meow -->
          <polygon points="127,60 133,60 130,64" fill="#F472B6"/>
          <path d="M 123 65 Q 127 70 130 65 Q 133 70 137 65" fill="none" stroke="#334155" stroke-width="2" stroke-linecap="round"/>
          <!-- Sparkles -->
          <text x="18" y="34" font-size="18">✨</text>
          <text x="150" y="26" font-size="16">⭐</text>
        </svg>
      </div>
      <div class="sm-loader-shadow"></div>
    </div>
  `;
}

export function createSuperMeowController({
  mountEl,
  confettiLayerEl,
  onExitToArcade,
  onToggleSound
}) {
  let active = false;
  let save = loadSuperMeowSave();

  // Screens: 'loading' | 'profile' | 'barn' | 'war'
  let screen = 'profile';
  let loadingTimer = null;
  let rafId = null;
  let lastFrameMs = 0;
  let worldTimeSec = 0;

  // Interactive Canvas & Transform State
  let canvasEl = null;
  let ctx = null;
  let barnTransform = { scale: 1, offsetX: 0, offsetY: 0 };
  let warCamera = { camX: 0, camY: 0 };

  // Tap Gesture & World Entities
  const tapClassifier = createTapGestureClassifier({ windowMs: 360, maxDistPx: 85 });
  let player = createPlayerAt(BARN_WORLD.spawn.x, BARN_WORLD.spawn.y);
  let ripples = [];
  let blasts = [];
  let warMonsters = [];
  let hallObstacles = [];
  let warHealth = createWarHealth();
  let abilityCooldowns = { silk_song: 0, scare_of_the_wind: 0, mirror_force: 0 };
  let activeAbilityFx = null;
  let obstaclesSuppressedUntil = 0;
  let pendingBarnZoneTrigger = null;
  let queenPromptArmed = true;

  // Overlays / Modals inside the game
  // activeModal: null | { type: 'stage-test' | 'test-result' | 'prizes' | 'photo-zoom' | 'monster-battle' | 'queen-choose' | 'queen-quiz' | 'queen-victory' | 'war-gameover' | 'ability-demo' }
  let activeModal = null;
  let testTimerId = null;
  let modalAnswerBuffer = '';
  let modalFeedbackTimer = null;

  // Demo animation RAF for watching abilities inside the Barn
  let demoRafId = null;

  function createPlayerAt(x, y) {
    return {
      x,
      y,
      z: 0,
      vz: 0,
      targetX: x,
      targetY: y,
      moving: false,
      speedMode: 'walk', // 'walk' | 'run'
      facing: 1,
      invulnUntil: 0
    };
  }

  function persist() {
    saveSuperMeowSave(save);
  }

  function getSelectedCat() {
    return getCatProfileById(save.selectedCatId);
  }

  function getProgress() {
    return getActiveCatProgress(save);
  }

  function stopLoops() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (demoRafId) {
      cancelAnimationFrame(demoRafId);
      demoRafId = null;
    }
    if (loadingTimer) {
      clearTimeout(loadingTimer);
      loadingTimer = null;
    }
    if (testTimerId) {
      clearInterval(testTimerId);
      testTimerId = null;
    }
    if (modalFeedbackTimer) {
      clearTimeout(modalFeedbackTimer);
      modalFeedbackTimer = null;
    }
  }

  function showLoadingThen(message, durationMs, nextFn) {
    if (loadingTimer) clearTimeout(loadingTimer);
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    screen = 'loading';
    const cat = getSelectedCat();
    mountEl.innerHTML = `
      <div class="sm-loading-screen">
        <div class="sm-loading-card">
          <div class="sm-title-badge">✨ ${escapeHtml(AUTHOR_CREDIT)}</div>
          <h1 class="sm-loading-title">${escapeHtml(GAME_TITLE)}</h1>
          ${buildJumpingCatLoaderSVG(cat)}
          <div class="sm-loading-msg">${escapeHtml(message)}</div>
          <div class="sm-loading-bar"><div class="sm-loading-bar-fill"></div></div>
        </div>
      </div>
    `;
    loadingTimer = setTimeout(() => {
      loadingTimer = null;
      if (!active) return;
      nextFn();
    }, durationMs);
  }

  function open() {
    save = loadSuperMeowSave();
    active = true;
    activeModal = null;
    tapClassifier.reset();
    mountEl.classList.remove('hidden');
    showLoadingThen('Warming up paws in the Barn...', 1150, () => {
      renderProfilePicker();
    });
  }

  function close() {
    active = false;
    stopLoops();
    activeModal = null;
    mountEl.classList.add('hidden');
    mountEl.innerHTML = '';
  }

  function renderProfilePicker() {
    stopLoops();
    screen = 'profile';
    activeModal = null;

    const cardsHTML = CAT_PROFILES.map(cat => {
      const prog = save.cats[cat.id];
      const isSelected = save.selectedCatId === cat.id;
      const queenWins = prog.queenVictoriesGrade1 + prog.queenVictoriesGrade3;
      return `
        <button
          type="button"
          class="sm-cat-card ${isSelected ? 'selected' : ''}"
          data-sm-action="pick-cat"
          data-cat-id="${escapeHtml(cat.id)}"
          style="background:${cat.accentBg};"
        >
          <div class="sm-cat-avatar-frame" style="border-color:${cat.badgeColor};">
            <img src="${escapeHtml(cat.avatar)}" alt="${escapeHtml(cat.name)}" />
          </div>
          <div class="sm-cat-name-row">
            <h2>${escapeHtml(cat.name)}</h2>
            <span class="sm-color-pill" style="background:${cat.badgeColor};">${escapeHtml(cat.colorLabel)}</span>
          </div>
          <p class="sm-cat-tagline">${escapeHtml(cat.tagline)}</p>
          <div class="sm-cat-mini-stats">
            <span>⚡ ${prog.unlockedAbilities.length}/3 Abilities</span>
            <span>📸 ${prog.realisticPicturesUnlocked ? 'Real Photos ✓' : 'Real Photos 🔒'}</span>
            <span>👑 ${queenWins} Queen ${queenWins === 1 ? 'Win' : 'Wins'}</span>
          </div>
          <div class="sm-cat-play-cta">Play as ${escapeHtml(cat.name)} →</div>
        </button>
      `;
    }).join('');

    mountEl.innerHTML = `
      <div class="sm-picker-screen">
        <div class="sm-picker-topbar">
          <button type="button" class="sm-pill-btn" data-sm-action="exit-arcade">← Back to Arcade</button>
          <button type="button" class="sm-pill-btn" data-sm-action="toggle-sound">${isSoundEnabled() ? '🔊 Sound On' : '🔇 Muted'}</button>
        </div>
        <div class="sm-picker-hero">
          <span class="sm-title-badge">✨ Super Special • ${escapeHtml(AUTHOR_CREDIT)}</span>
          <h1>${escapeHtml(GAME_TITLE)}</h1>
          <p>Choose your hero cat profile to enter the Barn Stage &amp; Join War!</p>
        </div>
        <div class="sm-cat-grid">
          ${cardsHTML}
        </div>
      </div>
    `;
  }

  function enterBarn(withLoader = false) {
    const startBarnNow = () => {
      stopLoops();
      screen = 'barn';
      activeModal = null;
      tapClassifier.reset();
      player = createPlayerAt(BARN_WORLD.spawn.x, BARN_WORLD.spawn.y);
      ripples = [];
      blasts = [];
      activeAbilityFx = null;
      pendingBarnZoneTrigger = null;
      renderWorldShell('barn');
      startWorldLoop();
    };

    if (withLoader) {
      showLoadingThen(`Entering the Barn as ${getSelectedCat().name}...`, 780, startBarnNow);
    } else {
      startBarnNow();
    }
  }

  function enterWar(freshReset = false) {
    const startWarNow = () => {
      stopLoops();
      screen = 'war';
      activeModal = null;
      tapClassifier.reset();
      player = createPlayerAt(WAR_WORLD.spawn.x, WAR_WORLD.spawn.y);
      ripples = [];
      blasts = [];
      activeAbilityFx = null;
      obstaclesSuppressedUntil = 0;
      warMonsters = createInitialWarMonsters();
      hallObstacles = createHallObstacles();
      if (freshReset || warHealth.gameOver) {
        warHealth = createWarHealth();
      } else {
        warHealth = createWarHealth();
      }
      abilityCooldowns = { silk_song: 0, scare_of_the_wind: 0, mirror_force: 0 };
      renderWorldShell('war');
      startWorldLoop();
    };

    showLoadingThen('Heading out to JOIN WAR! Watch out for monsters!', 850, startWarNow);
  }

  function renderWorldShell(mode) {
    const cat = getSelectedCat();
    const prog = getProgress();

    const topLeftHTML = mode === 'barn'
      ? `
        <button type="button" class="sm-hud-btn" data-sm-action="exit-arcade">← Arcade</button>
        <button type="button" class="sm-hud-btn" data-sm-action="open-profile-picker">
          <img src="${escapeHtml(cat.avatar)}" alt="${escapeHtml(cat.name)}" class="sm-hud-mini-avatar" />
          ${escapeHtml(cat.name)} ▾
        </button>
      `
      : `
        <button type="button" class="sm-hud-btn" data-sm-action="return-barn">🏠 Barn</button>
        <div id="sm-war-health-hud" class="sm-health-hud"></div>
      `;

    const topRightHTML = mode === 'barn'
      ? `
        <button type="button" class="sm-hud-btn accent-blood" data-sm-action="open-stage-test" data-grade="1">🩸 1st Grade Test</button>
        <button type="button" class="sm-hud-btn accent-fire" data-sm-action="open-stage-test" data-grade="3">🔥 3rd Grade Test</button>
        <button type="button" class="sm-hud-btn accent-prize" data-sm-action="open-prizes">🏆 Prizes (${prog.unlockedAbilities.length}/3)</button>
        <button type="button" class="sm-hud-btn accent-war" data-sm-action="enter-war">⚔️ Join War!</button>
        <button type="button" class="sm-hud-btn" data-sm-action="toggle-sound">${isSoundEnabled() ? '🔊' : '🔇'}</button>
      `
      : `
        <div id="sm-war-zone-pill" class="sm-zone-pill">🏠 Barn Safe Zone</div>
        <button type="button" class="sm-hud-btn" data-sm-action="toggle-sound">${isSoundEnabled() ? '🔊' : '🔇'}</button>
      `;

    const bottomAbilityBarHTML = mode === 'war'
      ? `<div id="sm-ability-bar" class="sm-ability-bar"></div>`
      : '';

    const controlHint = mode === 'barn'
      ? '1× Tap: Walk • 2× Tap: Run • 3× Tap: Jump • Step into or tap Blood Circle (1st), Fire Circle (3rd), or JOIN WAR!'
      : '1× Tap: Walk • 2× Tap: Run • 3× Tap: Jump over obstacles! • Tap Monsters to attack • Left = 1st Grade, Right = 3rd Grade, Middle = Queen’s Long Hall!';

    mountEl.innerHTML = `
      <div class="sm-world-shell">
        <header class="sm-world-topbar">
          <div class="sm-hud-group">${topLeftHTML}</div>
          <div class="sm-hud-group">${topRightHTML}</div>
        </header>
        <div class="sm-canvas-wrap">
          <canvas id="sm-world-canvas" class="sm-world-canvas"></canvas>
          ${bottomAbilityBarHTML}
          <div class="sm-controls-pill">${escapeHtml(controlHint)}</div>
        </div>
        <div id="sm-modal-host" class="sm-modal-host hidden"></div>
      </div>
    `;

    canvasEl = document.getElementById('sm-world-canvas');
    ctx = canvasEl ? canvasEl.getContext('2d') : null;
    if (canvasEl) {
      canvasEl.addEventListener('pointerdown', (ev) => {
        if (!active || activeModal) return;
        if (ev.button !== undefined && ev.button !== 0) return;
        ev.preventDefault();
        handleCanvasPointer(ev.clientX, ev.clientY);
      });
    }
    resizeCanvas();
    if (mode === 'war') {
      updateWarHudDOM();
    }
  }

  function resizeCanvas() {
    if (!canvasEl || !canvasEl.parentElement) return;
    const rect = canvasEl.parentElement.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    canvasEl.width = Math.floor(w * dpr);
    canvasEl.height = Math.floor(h * dpr);
    canvasEl.style.width = `${w}px`;
    canvasEl.style.height = `${h}px`;
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function updateWarHudDOM() {
    if (screen !== 'war') return;
    const healthEl = document.getElementById('sm-war-health-hud');
    if (healthEl) {
      let heartsHTML = '';
      for (let i = 0; i < warHealth.maxHearts; i++) {
        heartsHTML += `<span class="sm-heart ${i < warHealth.hearts ? 'full' : 'lost'}">${i < warHealth.hearts ? '❤️' : '🖤'}</span>`;
      }
      const lifePct = Math.round((warHealth.life / warHealth.maxLife) * 100);
      healthEl.innerHTML = `
        <div class="sm-hearts-row" aria-label="Hearts">${heartsHTML}</div>
        <div class="sm-life-meter" title="Life per heart: 30%">
          <div class="sm-life-track"><div class="sm-life-fill" style="width:${lifePct}%"></div></div>
          <span class="sm-life-text">${warHealth.life}% Life${warHealth.mirrorShieldActive ? ' • 🪞 SHIELD' : ''}</span>
        </div>
      `;
    }

    const zoneEl = document.getElementById('sm-war-zone-pill');
    if (zoneEl) {
      let label = '🏠 Barn Safe Zone';
      if (player.y <= WAR_WORLD.palace.maxY) {
        label = '👑 Queen Monster’s Palace!';
      } else if (player.y < 1915) {
        const meters = getHallProgressMeters(player.y);
        label = `🏰 Queen’s Long Hall (${meters}m left)`;
      } else if (player.x < 940) {
        label = '🌿 1st Grade War Zone (+)';
      } else if (player.x > 1460) {
        label = '🔥 3rd Grade War Zone (×)';
      }
      zoneEl.textContent = label;
    }

    const abilityEl = document.getElementById('sm-ability-bar');
    if (abilityEl) {
      const prog = getProgress();
      abilityEl.innerHTML = ABILITIES.map(ab => {
        const unlocked = prog.unlockedAbilities.includes(ab.id);
        const cd = Math.ceil(Math.max(0, abilityCooldowns[ab.id] || 0));
        const activeShield = ab.id === 'mirror_force' && warHealth.mirrorShieldActive;
        if (!unlocked) {
          return `
            <button type="button" class="sm-ability-btn locked" disabled title="Unlock at ${ab.unlockAt} in Fire Circle 4-Min Test">
              <span>🔒 ${escapeHtml(ab.name)}</span>
              <small>${ab.unlockAt} in Fire Circle</small>
            </button>
          `;
        }
        return `
          <button
            type="button"
            class="sm-ability-btn unlocked ${cd > 0 ? 'cooling' : ''} ${activeShield ? 'shield-on' : ''}"
            data-sm-action="cast-ability"
            data-ability-id="${escapeHtml(ab.id)}"
            ${cd > 0 && !activeShield ? 'disabled' : ''}
          >
            <span>${ab.icon} ${escapeHtml(ab.name)}</span>
            <small>${activeShield ? 'SHIELD ON!' : (cd > 0 ? `Ready in ${cd}s` : 'TAP TO USE!')}</small>
          </button>
        `;
      }).join('');
    }
  }

  function startWorldLoop() {
    lastFrameMs = performance.now();
    const tick = (nowMs) => {
      if (!active || (screen !== 'barn' && screen !== 'war')) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      if (!activeModal) {
        worldTimeSec += dt;
        updateWorldPhysics(dt);
      }

      if (canvasEl && ctx) {
        const w = parseFloat(canvasEl.style.width) || canvasEl.width;
        const h = parseFloat(canvasEl.style.height) || canvasEl.height;
        const cat = getSelectedCat();

        if (screen === 'barn') {
          barnTransform = renderBarnScene(ctx, w, h, {
            player,
            catProfile: cat,
            timeSec: worldTimeSec,
            ripples,
            saveProgress: getProgress()
          });
        } else if (screen === 'war') {
          warCamera = renderWarScene(ctx, w, h, {
            player,
            catProfile: cat,
            monsters: warMonsters,
            obstacles: hallObstacles,
            timeSec: worldTimeSec,
            ripples,
            activeAbilityFx,
            mirrorShieldActive: warHealth.mirrorShieldActive,
            blasts
          });
        }
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function updateWorldPhysics(dt) {
    // 1. Player horizontal walk / run movement
    const dx = player.targetX - player.x;
    const dy = player.targetY - player.y;
    const dist = Math.hypot(dx, dy);
    const speed = player.speedMode === 'run' ? 370 : 180;

    if (dist > 5) {
      player.moving = true;
      const step = Math.min(dist, speed * dt);
      const nx = player.x + (dx / dist) * step;
      const ny = player.y + (dy / dist) * step;
      if (Math.abs(dx) > 3) player.facing = dx >= 0 ? 1 : -1;
      const clamped = screen === 'barn'
        ? clampBarnPlayerPosition(nx, ny)
        : clampWarPlayerPosition(nx, ny);
      player.x = clamped.x;
      player.y = clamped.y;
    } else {
      player.moving = false;
    }

    // 2. Player jump arc physics (triple tap!)
    if (player.z > 0 || player.vz > 0) {
      player.z += player.vz * dt;
      player.vz -= 1280 * dt;
      if (player.z <= 0) {
        player.z = 0;
        player.vz = 0;
      }
    }

    // Clean old ripples & blasts
    ripples = ripples.filter(r => worldTimeSec - r.createdAt < 0.75);
    blasts = blasts.filter(b => worldTimeSec - b.createdAt < 0.8);

    if (activeAbilityFx && worldTimeSec - activeAbilityFx.startedAt > activeAbilityFx.durationSec) {
      activeAbilityFx = null;
    }

    // 3. Barn interactive hotspots when cat walks into them
    if (screen === 'barn') {
      const bc = BARN_WORLD.bloodCircle;
      const fc = BARN_WORLD.fireCircle;
      const ps = BARN_WORLD.prizesSpot;
      const wd = BARN_WORLD.warDoor;

      const inBlood = Math.hypot(player.x - bc.x, player.y - bc.y) <= bc.radius - 10;
      const inFire = Math.hypot(player.x - fc.x, player.y - fc.y) <= fc.radius - 10;
      const inPrizes = Math.hypot(player.x - ps.x, player.y - ps.y) <= ps.radius;
      const inWarDoor = Math.abs(player.x - wd.x) <= wd.width / 2 - 14 && Math.abs(player.y - wd.y) <= wd.height / 2 + 8;

      if (!inBlood && !inFire && !inPrizes && !inWarDoor) {
        pendingBarnZoneTrigger = null;
      } else if (!player.moving && pendingBarnZoneTrigger) {
        const trig = pendingBarnZoneTrigger;
        pendingBarnZoneTrigger = null;
        if (trig === 'blood') openStageTest(1);
        else if (trig === 'fire') openStageTest(3);
        else if (trig === 'prizes') openPrizesModal('abilities');
        else if (trig === 'war') enterWar(false);
      }
      return;
    }

    // 4. Join War: cooldowns, monsters, obstacles, palace trigger
    let cdChanged = false;
    for (const k of Object.keys(abilityCooldowns)) {
      if (abilityCooldowns[k] > 0) {
        const prevCeil = Math.ceil(abilityCooldowns[k]);
        abilityCooldowns[k] = Math.max(0, abilityCooldowns[k] - dt);
        if (Math.ceil(abilityCooldowns[k]) !== prevCeil) cdChanged = true;
      }
    }

    // Move monsters & strictly enforce Barn Safe Zone buffer
    for (const m of warMonsters) {
      if (!m.alive) {
        if (m.respawnAt > 0 && worldTimeSec >= m.respawnAt) {
          m.alive = true;
          m.respawnAt = 0;
        }
        continue;
      }
      if (m.vx !== 0 || m.vy !== 0) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        enforceMonsterBarnBuffer(m);
      }
    }

    // Move Long Hall obstacles
    updateHallObstacles(hallObstacles, dt);

    // Check obstacle hits (unless jumping over them or Scare of the Wind cleared hazards!)
    if (worldTimeSec >= obstaclesSuppressedUntil && worldTimeSec >= player.invulnUntil) {
      const hitObs = checkPlayerObstacleHit(player, hallObstacles, worldTimeSec);
      if (hitObs) {
        handleWarHazardHit(hitObs);
      }
    }

    // Trigger Queen Monster challenge automatically when walking right up to her throne!
    const distToQueen = Math.hypot(player.x - WAR_WORLD.palace.queenX, player.y - WAR_WORLD.palace.queenY);
    if (distToQueen <= WAR_WORLD.palace.queenRadius + 38) {
      if (queenPromptArmed && !activeModal) {
        queenPromptArmed = false;
        player.moving = false;
        openQueenChooseModal();
      }
    } else if (distToQueen > WAR_WORLD.palace.queenRadius + 95) {
      queenPromptArmed = true;
    }

    // Update War HUD zone / cooldowns periodically
    if (cdChanged || Math.floor(worldTimeSec * 4) !== Math.floor((worldTimeSec - dt) * 4)) {
      updateWarHudDOM();
    }
  }

  function handleWarHazardHit(hitObs) {
    const res = applyWarDamage(warHealth, WAR_RULES.wrongPenalty);
    warHealth = res.health;
    player.invulnUntil = worldTimeSec + 1.35;

    if (res.reflected) {
      SFX.mirrorForce();
      activeAbilityFx = { id: 'mirror_force', startedAt: worldTimeSec, durationSec: 1.4 };
      obstaclesSuppressedUntil = worldTimeSec + 2.5;
      blasts.push({ x: hitObs.x, y: hitObs.y, color: '#E879F9', label: 'MIRROR REFLECT! 0% DMG', createdAt: worldTimeSec });
    } else {
      // Gentle knockback south so cat doesn't get stuck on the obstacle
      player.y = Math.min(2660, player.y + 38);
      player.targetY = player.y;
      player.moving = false;
      blasts.push({
        x: player.x,
        y: player.y - 24,
        color: '#EF4444',
        label: res.heartLost ? '💔 -1 HEART!' : '-1% LIFE!',
        createdAt: worldTimeSec
      });
      if (res.heartLost) SFX.heartLost();
      else SFX.oops();
    }

    updateWarHudDOM();
    if (res.gameOver) {
      openWarGameOverModal();
    }
  }

  function handleCanvasPointer(clientX, clientY) {
    if (!canvasEl || activeModal) return;
    const rect = canvasEl.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;

    if (screen === 'barn') {
      const wx = (localX - barnTransform.offsetX) / barnTransform.scale;
      const wy = (localY - barnTransform.offsetY) / barnTransform.scale;

      // Direct taps on stage circles / prizes / Join War door walk cat there and open!
      const bc = BARN_WORLD.bloodCircle;
      const fc = BARN_WORLD.fireCircle;
      const ps = BARN_WORLD.prizesSpot;
      const wd = BARN_WORLD.warDoor;

      if (Math.hypot(wx - bc.x, wy - bc.y) <= bc.radius + 8) {
        SFX.tap();
        player.targetX = bc.x;
        player.targetY = bc.y;
        player.speedMode = 'run';
        pendingBarnZoneTrigger = 'blood';
        tapClassifier.reset();
        return;
      }
      if (Math.hypot(wx - fc.x, wy - fc.y) <= fc.radius + 8) {
        SFX.tap();
        player.targetX = fc.x;
        player.targetY = fc.y;
        player.speedMode = 'run';
        pendingBarnZoneTrigger = 'fire';
        tapClassifier.reset();
        return;
      }
      if (Math.hypot(wx - ps.x, wy - ps.y) <= ps.radius + 14) {
        SFX.tap();
        player.targetX = ps.x;
        player.targetY = ps.y;
        player.speedMode = 'run';
        pendingBarnZoneTrigger = 'prizes';
        tapClassifier.reset();
        return;
      }
      if (Math.abs(wx - wd.x) <= wd.width / 2 + 8 && Math.abs(wy - wd.y) <= wd.height / 2 + 8) {
        SFX.tap();
        player.targetX = wd.x;
        player.targetY = wd.y;
        player.speedMode = 'run';
        pendingBarnZoneTrigger = 'war';
        tapClassifier.reset();
        return;
      }

      pendingBarnZoneTrigger = null;
      applyGroundTapGesture(wx, wy, clampBarnPlayerPosition);
      return;
    }

    if (screen === 'war') {
      const wx = localX + warCamera.camX;
      const wy = localY + warCamera.camY;

      // 1. Check monster tap FIRST! (Tapping a monster solves its question — NEVER walks/runs/jumps!)
      const tappedMonster = findMonsterAtPoint(warMonsters, wx, wy, 18);
      if (tappedMonster) {
        SFX.tap();
        tapClassifier.reset();
        player.moving = false;
        player.targetX = player.x;
        player.targetY = player.y;
        openMonsterBattleModal(tappedMonster);
        return;
      }

      // 2. Check Queen Monster tap!
      if (isPointOnQueenMonster(wx, wy, 26)) {
        SFX.tap();
        tapClassifier.reset();
        player.moving = false;
        // Must reach the Queen's Palace (or be near her throne room) to start her quiz!
        if (player.y <= WAR_WORLD.palace.maxY + 120) {
          openQueenChooseModal();
        } else {
          blasts.push({
            x: player.x,
            y: player.y - 36,
            color: '#FACC15',
            label: 'Travel up the Long Hall to the Palace first!',
            createdAt: worldTimeSec
          });
        }
        return;
      }

      // 3. Check Barn exterior door tap to re-enter Barn
      if (Math.hypot(wx - WAR_WORLD.barnDoor.x, wy - WAR_WORLD.barnDoor.y) <= WAR_WORLD.barnDoor.radius) {
        SFX.tap();
        tapClassifier.reset();
        enterBarn(true);
        return;
      }

      // 4. Open ground tap -> 1x Walk, 2x Run, 3x Jump!
      applyGroundTapGesture(wx, wy, clampWarPlayerPosition);
    }
  }

  function applyGroundTapGesture(wx, wy, clampFn) {
    const gesture = tapClassifier.registerTap(wx, wy, Date.now());
    const clamped = clampFn(wx, wy);

    ripples.push({
      x: clamped.x,
      y: clamped.y,
      action: gesture.action,
      createdAt: worldTimeSec
    });

    if (gesture.action === 'jump') {
      SFX.catJump();
      if (player.z <= 12) {
        player.vz = 560;
        player.z = Math.max(player.z, 2);
      }
      player.targetX = clamped.x;
      player.targetY = clamped.y;
      player.speedMode = 'run';
      player.moving = true;
    } else if (gesture.action === 'run') {
      SFX.tap();
      player.targetX = clamped.x;
      player.targetY = clamped.y;
      player.speedMode = 'run';
      player.moving = true;
    } else {
      SFX.tap();
      player.targetX = clamped.x;
      player.targetY = clamped.y;
      player.speedMode = 'walk';
      player.moving = true;
    }
  }

  // ================= ABILITY CASTING IN JOIN WAR =================
  function castAbilityInWar(abilityId) {
    if (screen !== 'war') return;
    const prog = getProgress();
    if (!prog.unlockedAbilities.includes(abilityId)) return;
    if ((abilityCooldowns[abilityId] || 0) > 0) return;

    const ab = getAbilityById(abilityId);
    if (!ab) return;

    if (abilityId === 'silk_song') {
      SFX.silkSong();
      abilityCooldowns.silk_song = ab.cooldownSec;
      activeAbilityFx = { id: 'silk_song', startedAt: worldTimeSec, durationSec: 2.0 };
      // Defeat up to 2 nearest live monsters!
      const liveSorted = warMonsters
        .filter(m => m.alive)
        .sort((a, b) => Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y));
      liveSorted.slice(0, 2).forEach(m => {
        defeatWarMonster(m, '🎻 SILK SONG!');
      });
    } else if (abilityId === 'scare_of_the_wind') {
      SFX.scareOfTheWind();
      abilityCooldowns.scare_of_the_wind = ab.cooldownSec;
      activeAbilityFx = { id: 'scare_of_the_wind', startedAt: worldTimeSec, durationSec: 2.4 };
      obstaclesSuppressedUntil = worldTimeSec + 4.0;
      // Cut EVERY monster currently visible on screen!
      const w = canvasEl ? (parseFloat(canvasEl.style.width) || 900) : 900;
      const h = canvasEl ? (parseFloat(canvasEl.style.height) || 600) : 600;
      const visibleMonsters = warMonsters.filter(m =>
        m.alive &&
        m.x >= warCamera.camX - 80 &&
        m.x <= warCamera.camX + w + 80 &&
        m.y >= warCamera.camY - 80 &&
        m.y <= warCamera.camY + h + 80
      );
      visibleMonsters.forEach(m => defeatWarMonster(m, '🌪️🪡 CUT!!'));
    } else if (abilityId === 'mirror_force') {
      SFX.mirrorForce();
      abilityCooldowns.mirror_force = ab.cooldownSec;
      warHealth.mirrorShieldActive = true;
      activeAbilityFx = { id: 'mirror_force', startedAt: worldTimeSec, durationSec: 1.5 };
    }

    updateWarHudDOM();
  }

  function defeatWarMonster(monster, label = 'POW! ✨') {
    if (!monster || !monster.alive) return;
    monster.alive = false;
    monster.respawnAt = worldTimeSec + 18;
    const prog = getProgress();
    prog.monstersDefeated += 1;
    persist();
    blasts.push({
      x: monster.x,
      y: monster.y,
      color: monster.grade === 1 ? '#4ADE80' : '#FB923C',
      label,
      createdAt: worldTimeSec
    });
  }

  // ================= MODAL HELPERS =================
  function getModalHost() {
    return document.getElementById('sm-modal-host');
  }

  function closeModal() {
    if (testTimerId) {
      clearInterval(testTimerId);
      testTimerId = null;
    }
    if (demoRafId) {
      cancelAnimationFrame(demoRafId);
      demoRafId = null;
    }
    if (modalFeedbackTimer) {
      clearTimeout(modalFeedbackTimer);
      modalFeedbackTimer = null;
    }
    activeModal = null;
    modalAnswerBuffer = '';
    const host = getModalHost();
    if (host) {
      host.classList.add('hidden');
      host.innerHTML = '';
    }
    if (screen === 'barn') {
      // Gently step forward off the stage circles so closing a modal never re-triggers them
      if (player.y < 320) {
        player.y = 335;
        player.targetY = 335;
        player.moving = false;
      }
    }
    if (screen === 'war') {
      updateWarHudDOM();
    }
  }

  function renderNumpadHTML(submitLabel = '✓ GO') {
    return `
      <div class="sm-numpad-grid">
        ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button type="button" class="sm-num-key" data-sm-action="num-digit" data-digit="${d}">${d}</button>`).join('')}
        <button type="button" class="sm-num-key back-key" data-sm-action="num-back">⌫</button>
        <button type="button" class="sm-num-key" data-sm-action="num-digit" data-digit="0">0</button>
        <button type="button" class="sm-num-key go-key" data-sm-action="num-submit">${escapeHtml(submitLabel)}</button>
      </div>
    `;
  }

  // ================= STAGE TESTS (BLOOD CIRCLE 1ST & FIRE CIRCLE 3RD) =================
  function openStageTest(grade) {
    closeModal();
    const isGrade1 = grade === 1;
    const rule = isGrade1 ? TEST_RULES.grade1 : TEST_RULES.grade3;
    const deck = isGrade1 ? createGrade1AddSubTestDeck() : createGrade3MultiplicationDeck();
    const firstQ = deck.next();
    const now = Date.now();

    activeModal = {
      type: 'stage-test',
      grade,
      rule,
      deck,
      currentQ: firstQ,
      startedMs: now,
      endMs: now + rule.durationSec * 1000,
      completedCount: 0,
      correctCount: 0,
      attemptedCount: 0,
      feedbackText: '',
      feedbackType: '',
      locked: false,
      notifiedMilestones: new Set()
    };
    modalAnswerBuffer = '';

    renderStageTestModal();

    testTimerId = setInterval(() => {
      if (!activeModal || activeModal.type !== 'stage-test') {
        clearInterval(testTimerId);
        testTimerId = null;
        return;
      }
      const remMs = Math.max(0, activeModal.endMs - Date.now());
      const clockEl = document.getElementById('sm-test-clock');
      if (clockEl) {
        clockEl.textContent = `⏱️ ${formatDurationClock(Math.ceil(remMs / 1000))}`;
        clockEl.classList.toggle('low', remMs <= 30000);
      }
      if (remMs <= 0) {
        finishStageTest();
      }
    }, 150);
  }

  function renderStageTestModal() {
    const host = getModalHost();
    if (!host || !activeModal || activeModal.type !== 'stage-test') return;
    const st = activeModal;
    const isGrade1 = st.grade === 1;
    const remSec = Math.ceil(Math.max(0, st.endMs - Date.now()) / 1000);
    const goal = st.rule.goalQuestions;
    const progressVal = isGrade1 ? st.completedCount : st.correctCount;
    const pct = Math.min(100, Math.round((progressVal / goal) * 100));
    const goalMetNow = progressVal >= goal;

    const milestoneHTML = !isGrade1
      ? `
        <div class="sm-milestones-row">
          ${ABILITIES.map(ab => {
            const hit = st.correctCount >= ab.unlockAt;
            return `<span class="sm-milestone-chip ${hit ? 'hit' : ''}">${ab.icon} ${escapeHtml(ab.name)} (${ab.unlockAt})</span>`;
          }).join('')}
        </div>
      `
      : `<div class="sm-friendly-note">💖 Mistakes are O.K.! Complete 65 questions in 4:30 to unlock Realistic Cat Pictures!</div>`;

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-test-modal ${isGrade1 ? 'blood-theme' : 'fire-theme'}">
        <div class="sm-test-header">
          <div>
            <span class="sm-circle-badge ${isGrade1 ? 'blood' : 'fire'}">${isGrade1 ? '🩸 BLOOD CIRCLE' : '🔥 FIRE CIRCLE'}</span>
            <h2>${escapeHtml(st.rule.title)}</h2>
          </div>
          <div class="sm-test-header-right">
            <span id="sm-test-clock" class="sm-clock-pill">⏱️ ${formatDurationClock(remSec)}</span>
            <button type="button" class="sm-mini-close" data-sm-action="finish-test-early">${goalMetNow ? '🎉 Claim Prize!' : 'End Test'}</button>
          </div>
        </div>

        <div class="sm-test-progress-wrap">
          <div class="sm-test-progress-top">
            <strong>${isGrade1 ? `Completed: ${st.completedCount} / ${goal}` : `Correct: ${st.correctCount} / ${goal}`}</strong>
            <span>${pct}%</span>
          </div>
          <div class="sm-progress-track"><div class="sm-progress-fill" style="width:${pct}%"></div></div>
          ${goalMetNow ? `<div class="sm-goal-reached-cta"><span>🎉 GOAL REACHED!!</span> <button type="button" class="sm-btn-demo" data-sm-action="finish-test-early">🏆 Finish &amp; Claim Prize!</button></div>` : ''}
          ${milestoneHTML}
        </div>

        <div class="sm-equation-box">
          <span class="sm-eq-expr">${escapeHtml(st.currentQ.display)} =</span>
          <span id="sm-answer-slot" class="sm-answer-slot">${modalAnswerBuffer ? escapeHtml(modalAnswerBuffer) : '?'}</span>
        </div>

        <div id="sm-modal-feedback" class="sm-modal-feedback ${st.feedbackType}">${escapeHtml(st.feedbackText)}</div>

        ${renderNumpadHTML('✓ GO')}
      </div>
    `;
  }

  function submitStageTestAnswer() {
    if (!activeModal || activeModal.type !== 'stage-test' || activeModal.locked) return;
    if (!modalAnswerBuffer.length) return;

    const st = activeModal;
    const entered = Number(modalAnswerBuffer);
    const isCorrect = entered === st.currentQ.answer;
    st.attemptedCount += 1;

    if (st.grade === 1) {
      // Blood Circle (1st Grade): mistakes are O.K.! Count every completed question.
      st.completedCount += 1;
      if (isCorrect) {
        st.correctCount += 1;
        SFX.correct(false);
        st.feedbackType = 'ok';
        st.feedbackText = st.completedCount >= st.rule.goalQuestions
          ? '🎉 65+ DONE! Realistic Cat Pictures Unlocked!!'
          : '✨ Great job!';
        modalAnswerBuffer = '';
        st.currentQ = st.deck.next();
        renderStageTestModal();
      } else {
        SFX.tap();
        st.locked = true;
        st.feedbackType = 'kind';
        st.feedbackText = `Mistakes are O.K.! ${st.currentQ.display} = ${st.currentQ.answer} — keep going! 💪`;
        modalAnswerBuffer = '';
        renderStageTestModal();
        modalFeedbackTimer = setTimeout(() => {
          if (!activeModal || activeModal.type !== 'stage-test') return;
          activeModal.locked = false;
          activeModal.currentQ = activeModal.deck.next();
          activeModal.feedbackText = '';
          activeModal.feedbackType = '';
          renderStageTestModal();
        }, 620);
      }
      return;
    }

    // Fire Circle (3rd Grade): Multiplication 1x1 to 12x12
    if (isCorrect) {
      st.correctCount += 1;
      SFX.correct(st.correctCount === 40 || st.correctCount === 70 || st.correctCount === 100);
      const hitMilestone = TEST_RULES.grade3.milestones.find(
        m => st.correctCount >= m.score && !st.notifiedMilestones.has(m.abilityId)
      );
      if (hitMilestone) {
        st.notifiedMilestones.add(hitMilestone.abilityId);
        const ab = getAbilityById(hitMilestone.abilityId);
        st.feedbackType = 'prize';
        st.feedbackText = `🏆 BIG PRIZE EARNED: ${ab.icon} ${ab.name}!!`;
      } else {
        st.feedbackType = 'ok';
        st.feedbackText = '⚡ Lightning fast!';
      }
      modalAnswerBuffer = '';
      st.currentQ = st.deck.next();
      renderStageTestModal();
    } else {
      SFX.oops();
      st.feedbackType = 'err';
      st.feedbackText = `Not ${entered} — try again! (${st.currentQ.hint})`;
      modalAnswerBuffer = '';
      renderStageTestModal();
    }
  }

  function finishStageTest() {
    if (!activeModal || activeModal.type !== 'stage-test') return;
    const st = activeModal;
    if (testTimerId) {
      clearInterval(testTimerId);
      testTimerId = null;
    }
    const elapsedSec = Math.min(st.rule.durationSec, (Date.now() - st.startedMs) / 1000);
    const prog = getProgress();

    if (st.grade === 1) {
      const result = evaluateGrade1TestResult({
        completedCount: st.completedCount,
        correctCount: st.correctCount,
        elapsedSec
      });
      prog.grade1TestsTaken += 1;
      prog.bestGrade1Completed = Math.max(prog.bestGrade1Completed, result.completedCount);
      prog.bestGrade1Correct = Math.max(prog.bestGrade1Correct, result.correctCount);
      const freshlyUnlockedPhotos = result.unlockedRealisticPictures && !prog.realisticPicturesUnlocked;
      if (result.unlockedRealisticPictures) {
        prog.realisticPicturesUnlocked = true;
      }
      persist();
      SFX.hatchFanfare();
      launchConfetti(confettiLayerEl, ['🐱', '⭐', '✨', '📸', '🎉']);

      activeModal = {
        type: 'test-result',
        grade: 1,
        result,
        freshlyUnlockedPhotos
      };
      renderTestResultModal();
      return;
    }

    // Grade 3 Fire Circle Test Result
    const result = evaluateGrade3TestResult({
      correctCount: st.correctCount,
      attemptedCount: st.attemptedCount,
      elapsedSec,
      existingAbilities: prog.unlockedAbilities
    });
    prog.grade3TestsTaken += 1;
    prog.bestGrade3Correct = Math.max(prog.bestGrade3Correct, result.correctCount);
    result.newlyUnlockedIds.forEach(id => {
      if (!prog.unlockedAbilities.includes(id)) {
        prog.unlockedAbilities.push(id);
      }
    });
    persist();

    if (result.newlyUnlocked.length > 0 || result.goalMet) {
      SFX.hatchFanfare();
      launchConfetti(confettiLayerEl, ['🔥', '🎻', '🌪️', '🪞', '⭐', '🎉']);
    } else {
      SFX.roundFanfare();
    }

    activeModal = {
      type: 'test-result',
      grade: 3,
      result
    };
    renderTestResultModal();
  }

  function renderTestResultModal() {
    const host = getModalHost();
    if (!host || !activeModal || activeModal.type !== 'test-result') return;
    const { grade, result } = activeModal;

    if (grade === 1) {
      const photosPreviewHTML = result.unlockedRealisticPictures
        ? `
          <div class="sm-reward-banner photo-reward">
            <h3>📸 BIG PRIZE UNLOCKED: Realistic Pictures of All the Characters!</h3>
            <div class="sm-mini-photo-strip">
              ${REALISTIC_GALLERY.map(p => `
                <button type="button" class="sm-mini-photo-thumb" data-sm-action="zoom-photo" data-photo-id="${escapeHtml(p.id)}">
                  <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
                  <span>${escapeHtml(p.title)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        `
        : `
          <div class="sm-reward-banner subtle">
            <p>Complete <strong>65 questions in 4:30</strong> to unlock the Realistic Pictures of Misty, Fang &amp; Alicia! (You completed <strong>${result.completedCount}/65</strong> — only ${Math.max(0, 65 - result.completedCount)} more to go!)</p>
          </div>
        `;

      host.classList.remove('hidden');
      host.innerHTML = `
        <div class="sm-modal-card sm-result-modal">
          <div class="sm-cheer-burst">🎉 ${escapeHtml(FIRST_GRADE_CHEER)} 🎉</div>
          <p class="sm-result-sub">Blood Circle — 1st Grade Addition &amp; Subtraction Test Complete!</p>
          <div class="sm-result-stats-row">
            <div class="sm-stat-box"><strong>${result.completedCount} / 65</strong><span>Completed</span></div>
            <div class="sm-stat-box"><strong>${result.correctCount}</strong><span>Right Answers</span></div>
          </div>
          ${photosPreviewHTML}
          <div class="sm-modal-actions">
            <button type="button" class="sm-btn-secondary" data-sm-action="close-modal">🏠 Back to Barn</button>
            ${result.unlockedRealisticPictures ? `<button type="button" class="sm-btn-primary" data-sm-action="open-prizes" data-tab="photos">📸 Open Photo Gallery</button>` : ''}
            <button type="button" class="sm-btn-primary" data-sm-action="open-stage-test" data-grade="1">🔄 Try Again</button>
          </div>
        </div>
      `;
      return;
    }

    // 3rd Grade Fire Circle Result
    const unlockedNowHTML = result.newlyUnlocked.length > 0
      ? `
        <div class="sm-reward-banner ability-reward">
          <h3>🏆 NEW BIG PRIZE${result.newlyUnlocked.length > 1 ? 'S' : ''} UNLOCKED!</h3>
          <div class="sm-unlocked-abilities-list">
            ${result.newlyUnlocked.map(ab => `
              <div class="sm-unlocked-ab-row">
                <div>
                  <strong>${ab.icon} ${escapeHtml(ab.name)}</strong>
                  <p>${escapeHtml(ab.description)}</p>
                </div>
                <button type="button" class="sm-btn-demo" data-sm-action="demo-ability" data-ability-id="${escapeHtml(ab.id)}">✨ Watch!</button>
              </div>
            `).join('')}
          </div>
        </div>
      `
      : `
        <div class="sm-reward-banner subtle">
          <p>${result.goalMet
            ? '🔥 Incredible 100+ Fire Circle Master! All 3 abilities are ready for Join War!'
            : `Reach <strong>40</strong> (Silk Song), <strong>70</strong> (Scare of the Wind), and <strong>100</strong> (Mirror Force) in 4:00 to claim all 3 Big Prizes!`}</p>
        </div>
      `;

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-result-modal">
        <div class="sm-cheer-burst fire">🔥 ${result.goalMet ? '100+ FIRE CIRCLE MASTER!!' : 'FIRE CIRCLE COMPLETE!'} 🔥</div>
        <div class="sm-result-stats-row">
          <div class="sm-stat-box"><strong>${result.correctCount} / 100</strong><span>Multiplication Solved</span></div>
          <div class="sm-stat-box"><strong>${getProgress().unlockedAbilities.length} / 3</strong><span>Abilities Unlocked</span></div>
        </div>
        ${unlockedNowHTML}
        <div class="sm-modal-actions">
          <button type="button" class="sm-btn-secondary" data-sm-action="close-modal">🏠 Back to Barn</button>
          <button type="button" class="sm-btn-primary" data-sm-action="enter-war">⚔️ Use in Join War!</button>
          <button type="button" class="sm-btn-primary" data-sm-action="open-stage-test" data-grade="3">🔄 Test Again</button>
        </div>
      </div>
    `;
  }

  // ================= PRIZES & REALISTIC PHOTOS MODAL =================
  function openPrizesModal(tab = 'abilities') {
    closeModal();
    activeModal = { type: 'prizes', tab };
    renderPrizesModal();
  }

  function renderPrizesModal() {
    const host = getModalHost();
    if (!host || !activeModal || activeModal.type !== 'prizes') return;
    const prog = getProgress();
    const tab = activeModal.tab;

    const abilitiesHTML = `
      <div class="sm-prizes-grid">
        ${ABILITIES.map(ab => {
          const isUnl = prog.unlockedAbilities.includes(ab.id);
          return `
            <div class="sm-prize-card ${isUnl ? 'unlocked' : 'locked'}">
              <div class="sm-prize-head">
                <span class="sm-prize-icon">${ab.icon}</span>
                <div>
                  <h3>${escapeHtml(ab.name)}</h3>
                  <span class="sm-prize-req">${isUnl ? '✅ Unlocked for Join War!' : `🔒 Score ${ab.unlockAt}+ in Fire Circle (4:00)`}</span>
                </div>
              </div>
              <p>${escapeHtml(ab.description)}</p>
              <div class="sm-prize-effect">⚔️ In War: ${escapeHtml(ab.shortEffect)}</div>
              ${isUnl
                ? `<button type="button" class="sm-btn-primary sm-full-btn" data-sm-action="demo-ability" data-ability-id="${escapeHtml(ab.id)}">✨ Watch ${escapeHtml(ab.name)} Animation!</button>`
                : `<button type="button" class="sm-btn-secondary sm-full-btn" data-sm-action="open-stage-test" data-grade="3">🔥 Go to Fire Circle →</button>`}
            </div>
          `;
        }).join('')}
      </div>
    `;

    const photosHTML = prog.realisticPicturesUnlocked
      ? `
        <div class="sm-photos-grid">
          ${REALISTIC_GALLERY.map(p => `
            <button type="button" class="sm-photo-card ${p.isWide ? 'wide' : ''}" data-sm-action="zoom-photo" data-photo-id="${escapeHtml(p.id)}">
              <img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.title)}" />
              <div class="sm-photo-cap">
                <strong>${escapeHtml(p.title)}</strong>
                <span>${escapeHtml(p.subtitle)}</span>
              </div>
            </button>
          `).join('')}
        </div>
      `
      : `
        <div class="sm-locked-gallery">
          <div class="sm-locked-gallery-icon">📸🔒</div>
          <h3>Realistic Pictures of Misty, Fang &amp; Alicia</h3>
          <p>Complete <strong>65 questions in 4 minutes &amp; 30 seconds</strong> in the Barn’s <strong>🩸 Blood Circle (1st Grade Test)</strong> — mistakes are O.K.! — to unlock real-life photographs of all the characters!</p>
          <p class="sm-best-note">Your Best So Far: <strong>${prog.bestGrade1Completed} / 65</strong> questions</p>
          <button type="button" class="sm-btn-primary" data-sm-action="open-stage-test" data-grade="1">🩸 Enter Blood Circle →</button>
        </div>
      `;

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-prizes-modal">
        <div class="sm-test-header">
          <h2>🏆 ${escapeHtml(getSelectedCat().name)}’s Big Prizes &amp; Realistic Pictures</h2>
          <button type="button" class="sm-mini-close" data-sm-action="close-modal">✕ Close</button>
        </div>
        <div class="sm-modal-tabs">
          <button type="button" class="sm-tab-btn ${tab === 'abilities' ? 'active' : ''}" data-sm-action="prizes-tab" data-tab="abilities">⚡ 3rd Grade Abilities (${prog.unlockedAbilities.length}/3)</button>
          <button type="button" class="sm-tab-btn ${tab === 'photos' ? 'active' : ''}" data-sm-action="prizes-tab" data-tab="photos">📸 1st Grade Realistic Photos ${prog.realisticPicturesUnlocked ? '✨' : '🔒'}</button>
        </div>
        ${tab === 'abilities' ? abilitiesHTML : photosHTML}
      </div>
    `;
  }

  function openPhotoZoom(photoId) {
    const photo = REALISTIC_GALLERY.find(p => p.id === photoId);
    if (!photo) return;
    activeModal = { type: 'photo-zoom', photo };
    const host = getModalHost();
    if (!host) return;
    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-photo-zoom-modal">
        <div class="sm-test-header">
          <h2>📸 ${escapeHtml(photo.title)}</h2>
          <button type="button" class="sm-mini-close" data-sm-action="open-prizes" data-tab="photos">← Gallery</button>
        </div>
        <div class="sm-photo-zoom-frame">
          <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.title)}" />
        </div>
        <p class="sm-photo-zoom-sub">${escapeHtml(photo.subtitle)}</p>
        <div class="sm-modal-actions">
          <button type="button" class="sm-btn-primary" data-sm-action="open-prizes" data-tab="photos">← Back to Gallery</button>
        </div>
      </div>
    `;
  }

  function openAbilityDemo(abilityId) {
    const ab = getAbilityById(abilityId);
    if (!ab) return;
    closeModal();
    activeModal = { type: 'ability-demo', ability: ab };
    const host = getModalHost();
    if (!host) return;

    if (abilityId === 'silk_song') SFX.silkSong();
    else if (abilityId === 'scare_of_the_wind') SFX.scareOfTheWind();
    else if (abilityId === 'mirror_force') SFX.mirrorForce();

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-demo-modal">
        <div class="sm-test-header">
          <h2>${ab.icon} ${escapeHtml(ab.name)}</h2>
          <button type="button" class="sm-mini-close" data-sm-action="open-prizes" data-tab="abilities">← Prizes</button>
        </div>
        <canvas id="sm-demo-canvas" width="640" height="360" class="sm-demo-canvas"></canvas>
        <p class="sm-demo-desc">${escapeHtml(ab.description)}</p>
        <div class="sm-modal-actions">
          <button type="button" class="sm-btn-secondary" data-sm-action="demo-ability" data-ability-id="${escapeHtml(ab.id)}">🔄 Replay</button>
          <button type="button" class="sm-btn-primary" data-sm-action="open-prizes" data-tab="abilities">Done</button>
        </div>
      </div>
    `;

    const demoCanvas = document.getElementById('sm-demo-canvas');
    const demoCtx = demoCanvas ? demoCanvas.getContext('2d') : null;
    const cat = getSelectedCat();
    const startedSec = performance.now() / 1000;
    const fx = { id: abilityId, startedAt: startedSec, durationSec: 2.5 };

    const loopDemo = () => {
      if (!activeModal || activeModal.type !== 'ability-demo' || !demoCtx) return;
      const tSec = performance.now() / 1000;
      demoCtx.clearRect(0, 0, demoCanvas.width, demoCanvas.height);
      demoCtx.fillStyle = '#0F172A';
      demoCtx.fillRect(0, 0, demoCanvas.width, demoCanvas.height);
      drawAbilityCinematicOverlay(demoCtx, demoCanvas.width, demoCanvas.height, fx, cat, tSec);
      if (tSec - startedSec < fx.durationSec) {
        demoRafId = requestAnimationFrame(loopDemo);
      }
    };
    demoRafId = requestAnimationFrame(loopDemo);
  }

  // ================= JOIN WAR: MONSTER BATTLE MODAL =================
  function openMonsterBattleModal(monster) {
    closeModal();
    const deck = monster.grade === 1 ? createGrade1AdditionDeck() : createGrade3MultiplicationDeck();
    const q = deck.next();
    activeModal = {
      type: 'monster-battle',
      monster,
      q,
      feedbackText: '',
      feedbackType: ''
    };
    modalAnswerBuffer = '';
    renderMonsterBattleModal();
  }

  function renderMonsterBattleModal() {
    const host = getModalHost();
    if (!host || !activeModal || activeModal.type !== 'monster-battle') return;
    const { monster, q, feedbackText, feedbackType } = activeModal;
    const prog = getProgress();
    const canMirror = prog.unlockedAbilities.includes('mirror_force') && !warHealth.mirrorShieldActive && (abilityCooldowns.mirror_force || 0) <= 0;

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-battle-modal">
        <div class="sm-test-header">
          <div>
            <span class="sm-circle-badge ${monster.grade === 1 ? 'meadow' : 'fire'}">${monster.grade === 1 ? '🌿 1st Grade Monster' : '🔥 3rd Grade Monster'}</span>
            <h2>⚔️ Attack ${escapeHtml(monster.name)}!</h2>
          </div>
          <button type="button" class="sm-mini-close" data-sm-action="close-modal">Retreat</button>
        </div>

        <div class="sm-battle-health-strip">
          <span>${'❤️'.repeat(warHealth.hearts)}${'🖤'.repeat(warHealth.maxHearts - warHealth.hearts)}</span>
          <span>Life: <strong>${warHealth.life}%</strong> ${warHealth.mirrorShieldActive ? '• 🪞 Mirror Force Ready!' : ''}</span>
          ${canMirror ? `<button type="button" class="sm-mini-mirror-btn" data-sm-action="battle-mirror-force">🪞 Use Mirror Force!</button>` : ''}
        </div>

        <div class="sm-equation-box">
          <span class="sm-eq-expr">${escapeHtml(q.display)} =</span>
          <span id="sm-answer-slot" class="sm-answer-slot">${modalAnswerBuffer ? escapeHtml(modalAnswerBuffer) : '?'}</span>
        </div>

        <div id="sm-modal-feedback" class="sm-modal-feedback ${feedbackType}">${escapeHtml(feedbackText)}</div>

        ${renderNumpadHTML('⚔️ ATTACK!')}
      </div>
    `;
  }

  function submitMonsterBattleAnswer() {
    if (!activeModal || activeModal.type !== 'monster-battle') return;
    if (!modalAnswerBuffer.length) return;

    const { monster, q } = activeModal;
    const entered = Number(modalAnswerBuffer);

    if (entered === q.answer) {
      SFX.correct(true);
      defeatWarMonster(monster, '⚔️ POW!!');
      closeModal();
      return;
    }

    // Wrong answer -> lose 1% life (or Mirror Force bounces it right back and defeats monster!)
    const dmgRes = applyWarDamage(warHealth, WAR_RULES.wrongPenalty);
    warHealth = dmgRes.health;
    updateWarHudDOM();

    if (dmgRes.reflected) {
      SFX.mirrorForce();
      defeatWarMonster(monster, '🪞 MIRROR FORCE BLAST!!');
      activeAbilityFx = { id: 'mirror_force', startedAt: worldTimeSec, durationSec: 1.6 };
      closeModal();
      return;
    }

    modalAnswerBuffer = '';
    if (dmgRes.gameOver) {
      SFX.heartLost();
      openWarGameOverModal();
      return;
    }

    if (dmgRes.heartLost) {
      SFX.heartLost();
      activeModal.feedbackType = 'err';
      activeModal.feedbackText = `💔 Life hit 0%! Lost 1 Heart (${warHealth.hearts} left, Life back to 30%). Try again!`;
    } else {
      SFX.oops();
      activeModal.feedbackType = 'err';
      activeModal.feedbackText = `Monster strikes! -1% Life (${warHealth.life}% left). Hint: ${q.hint}`;
    }
    renderMonsterBattleModal();
  }

  // ================= QUEEN MONSTER PALACE BOSS QUIZ =================
  function openQueenChooseModal() {
    closeModal();
    activeModal = { type: 'queen-choose' };
    const host = getModalHost();
    if (!host) return;
    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-queen-modal">
        <div class="sm-test-header">
          <h2>👑 Queen Monster’s Palace Quiz!</h2>
          <button type="button" class="sm-mini-close" data-sm-action="close-modal">Later</button>
        </div>
        <p class="sm-queen-speech">"You made it down my super long obstacle hall! Choose your battle level and beat my quiz to defeat me!"</p>
        <div class="sm-queen-choices">
          <button type="button" class="sm-queen-choice-btn g1" data-sm-action="start-queen-quiz" data-grade="1">
            <span class="sm-q-icon">🌿</span>
            <strong>1st Grade Addition Quiz</strong>
            <span>1+1 up to 10+10 • Goal: <b>35</b> right!</span>
          </button>
          <button type="button" class="sm-queen-choice-btn g3" data-sm-action="start-queen-quiz" data-grade="3">
            <span class="sm-q-icon">🔥</span>
            <strong>3rd Grade Multiplication Quiz</strong>
            <span>1×1 up to 12×12 • Goal: <b>45</b> right!</span>
          </button>
        </div>
      </div>
    `;
  }

  function startQueenQuiz(grade) {
    closeModal();
    const isGrade1 = grade === 1;
    const goal = isGrade1 ? WAR_RULES.queenQuizGoals.grade1 : WAR_RULES.queenQuizGoals.grade3;
    const deck = isGrade1 ? createGrade1AdditionDeck() : createGrade3MultiplicationDeck();
    activeModal = {
      type: 'queen-quiz',
      grade,
      goal,
      deck,
      q: deck.next(),
      score: 0,
      feedbackText: '',
      feedbackType: ''
    };
    modalAnswerBuffer = '';
    renderQueenQuizModal();
  }

  function renderQueenQuizModal() {
    const host = getModalHost();
    if (!host || !activeModal || activeModal.type !== 'queen-quiz') return;
    const qq = activeModal;
    const pct = Math.min(100, Math.round((qq.score / qq.goal) * 100));
    const prog = getProgress();
    const canMirror = prog.unlockedAbilities.includes('mirror_force') && !warHealth.mirrorShieldActive && (abilityCooldowns.mirror_force || 0) <= 0;

    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-queen-modal">
        <div class="sm-test-header">
          <div>
            <span class="sm-circle-badge queen">👑 QUEEN MONSTER BOSS QUIZ</span>
            <h2>${qq.grade === 1 ? '1st Grade Addition (Goal: 35)' : '3rd Grade Multiplication (Goal: 45)'}</h2>
          </div>
          <button type="button" class="sm-mini-close" data-sm-action="close-modal">Leave Palace</button>
        </div>

        <div class="sm-battle-health-strip">
          <span>${'❤️'.repeat(warHealth.hearts)}${'🖤'.repeat(warHealth.maxHearts - warHealth.hearts)}</span>
          <span>Life: <strong>${warHealth.life}%</strong> ${warHealth.mirrorShieldActive ? '• 🪞 SHIELD ON' : ''}</span>
          ${canMirror ? `<button type="button" class="sm-mini-mirror-btn" data-sm-action="battle-mirror-force">🪞 Mirror Force</button>` : ''}
        </div>

        <div class="sm-test-progress-wrap">
          <div class="sm-test-progress-top">
            <strong>👑 Damage to Queen Monster: ${qq.score} / ${qq.goal}</strong>
            <span>${pct}%</span>
          </div>
          <div class="sm-progress-track"><div class="sm-progress-fill queen" style="width:${pct}%"></div></div>
        </div>

        <div class="sm-equation-box">
          <span class="sm-eq-expr">${escapeHtml(qq.q.display)} =</span>
          <span id="sm-answer-slot" class="sm-answer-slot">${modalAnswerBuffer ? escapeHtml(modalAnswerBuffer) : '?'}</span>
        </div>

        <div id="sm-modal-feedback" class="sm-modal-feedback ${qq.feedbackType}">${escapeHtml(qq.feedbackText)}</div>

        ${renderNumpadHTML('⚡ STRIKE!')}
      </div>
    `;
  }

  function submitQueenQuizAnswer() {
    if (!activeModal || activeModal.type !== 'queen-quiz') return;
    if (!modalAnswerBuffer.length) return;

    const qq = activeModal;
    const entered = Number(modalAnswerBuffer);

    if (entered === qq.q.answer) {
      qq.score += 1;
      modalAnswerBuffer = '';
      SFX.correct(qq.score >= qq.goal);

      if (qq.score >= qq.goal) {
        // VICTORY AGAINST QUEEN MONSTER!!
        const prog = getProgress();
        if (qq.grade === 1) prog.queenVictoriesGrade1 += 1;
        else prog.queenVictoriesGrade3 += 1;
        persist();
        SFX.hatchFanfare();
        launchConfetti(confettiLayerEl, ['👑', '🐱', '⭐', '✨', '🎉', '🏆']);
        openQueenVictoryModal(qq.grade, qq.goal);
        return;
      }

      qq.q = qq.deck.next();
      qq.feedbackType = 'ok';
      qq.feedbackText = `⚡ Direct hit! ${qq.goal - qq.score} more to defeat the Queen Monster!`;
      renderQueenQuizModal();
      return;
    }

    // Wrong answer during Queen Quiz -> -1% life (or Mirror Force counters for +2 bonus hits!!)
    const dmgRes = applyWarDamage(warHealth, WAR_RULES.wrongPenalty);
    warHealth = dmgRes.health;
    updateWarHudDOM();
    modalAnswerBuffer = '';

    if (dmgRes.reflected) {
      SFX.mirrorForce();
      qq.score = Math.min(qq.goal, qq.score + 2);
      if (qq.score >= qq.goal) {
        const prog = getProgress();
        if (qq.grade === 1) prog.queenVictoriesGrade1 += 1;
        else prog.queenVictoriesGrade3 += 1;
        persist();
        SFX.hatchFanfare();
        launchConfetti(confettiLayerEl, ['🪞', '👑', '🐱', '⭐', '🎉']);
        openQueenVictoryModal(qq.grade, qq.goal);
        return;
      }
      qq.q = qq.deck.next();
      qq.feedbackType = 'prize';
      qq.feedbackText = '🪞⚡ MIRROR FORCE!! Bounced the Queen’s attack back for +2 hits & 0% damage!';
      renderQueenQuizModal();
      return;
    }

    if (dmgRes.gameOver) {
      SFX.heartLost();
      openWarGameOverModal();
      return;
    }

    if (dmgRes.heartLost) {
      SFX.heartLost();
      qq.feedbackType = 'err';
      qq.feedbackText = `💔 Life hit 0%! Lost 1 Heart (${warHealth.hearts} left, Life back to 30%). Keep going!`;
    } else {
      SFX.oops();
      qq.feedbackType = 'err';
      qq.feedbackText = `Queen counters! -1% Life (${warHealth.life}% left). Hint: ${qq.q.hint}`;
    }
    renderQueenQuizModal();
  }

  function openQueenVictoryModal(grade, goal) {
    activeModal = { type: 'queen-victory', grade, goal };
    const host = getModalHost();
    if (!host) return;
    const cat = getSelectedCat();
    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-result-modal">
        <div class="sm-cheer-burst queen">👑 QUEEN MONSTER DEFEATED!! 👑</div>
        <div class="sm-victory-cat-avatar">
          <img src="${escapeHtml(cat.avatar)}" alt="${escapeHtml(cat.name)}" />
        </div>
        <p class="sm-result-sub">
          <strong>${escapeHtml(cat.name)}</strong> conquered the super long obstacle hall and beat the Queen Monster’s
          <strong>${grade === 1 ? '1st Grade Addition' : '3rd Grade Multiplication'} Quiz (${goal}/${goal})</strong>!!
        </p>
        <div class="sm-modal-actions">
          <button type="button" class="sm-btn-secondary" data-sm-action="return-barn">🏠 Return to Barn</button>
          <button type="button" class="sm-btn-primary" data-sm-action="close-modal">⚔️ Keep Exploring War</button>
        </div>
      </div>
    `;
  }

  function openWarGameOverModal() {
    activeModal = { type: 'war-gameover' };
    const host = getModalHost();
    if (!host) return;
    host.classList.remove('hidden');
    host.innerHTML = `
      <div class="sm-modal-card sm-result-modal gameover">
        <div class="sm-cheer-burst gameover">💔 ALL 3 HEARTS LOST! 💔</div>
        <p class="sm-result-sub">Your life reached 0% on your last heart! Time to restart the game with fresh hearts and power back up in the Barn!</p>
        <div class="sm-modal-actions">
          <button type="button" class="sm-btn-primary" data-sm-action="restart-game">🔄 Restart Game</button>
        </div>
      </div>
    `;
  }

  // ================= EVENT DISPATCH =================
  function handleClick(e) {
    if (!active) return false;

    const target = (e.target && typeof e.target.closest === 'function')
      ? e.target
      : (e.target && e.target.parentElement);

    const actionEl = target ? target.closest('[data-sm-action]') : null;
    if (actionEl) {
      const action = actionEl.dataset.smAction;
      switch (action) {
        case 'exit-arcade':
          SFX.tap();
          close();
          onExitToArcade();
          return true;
        case 'toggle-sound':
          onToggleSound();
          if (screen === 'profile') renderProfilePicker();
          else if (screen === 'barn' || screen === 'war') {
            const btn = mountEl.querySelector('[data-sm-action="toggle-sound"]');
            if (btn) btn.textContent = isSoundEnabled() ? '🔊' : '🔇';
          }
          return true;
        case 'pick-cat': {
          SFX.correct(false);
          const cid = actionEl.dataset.catId;
          save.selectedCatId = cid;
          persist();
          enterBarn(true);
          return true;
        }
        case 'open-profile-picker':
          SFX.tap();
          renderProfilePicker();
          return true;
        case 'open-stage-test':
          SFX.tap();
          openStageTest(Number(actionEl.dataset.grade) === 1 ? 1 : 3);
          return true;
        case 'open-prizes':
          SFX.tap();
          openPrizesModal(actionEl.dataset.tab || 'abilities');
          return true;
        case 'prizes-tab':
          SFX.tap();
          if (activeModal && activeModal.type === 'prizes') {
            activeModal.tab = actionEl.dataset.tab === 'photos' ? 'photos' : 'abilities';
            renderPrizesModal();
          }
          return true;
        case 'zoom-photo':
          SFX.tap();
          openPhotoZoom(actionEl.dataset.photoId);
          return true;
        case 'demo-ability':
          openAbilityDemo(actionEl.dataset.abilityId);
          return true;
        case 'enter-war':
          SFX.tap();
          enterWar(false);
          return true;
        case 'return-barn':
          SFX.tap();
          enterBarn(true);
          return true;
        case 'cast-ability':
          castAbilityInWar(actionEl.dataset.abilityId);
          return true;
        case 'battle-mirror-force': {
          const ab = getAbilityById('mirror_force');
          if (ab && getProgress().unlockedAbilities.includes('mirror_force') && !warHealth.mirrorShieldActive) {
            SFX.mirrorForce();
            warHealth.mirrorShieldActive = true;
            abilityCooldowns.mirror_force = ab.cooldownSec;
            updateWarHudDOM();
            if (activeModal && activeModal.type === 'monster-battle') renderMonsterBattleModal();
            else if (activeModal && activeModal.type === 'queen-quiz') renderQueenQuizModal();
          }
          return true;
        }
        case 'start-queen-quiz':
          SFX.tap();
          startQueenQuiz(Number(actionEl.dataset.grade) === 1 ? 1 : 3);
          return true;
        case 'finish-test-early':
          SFX.tap();
          finishStageTest();
          return true;
        case 'close-modal':
          SFX.tap();
          closeModal();
          return true;
        case 'restart-game':
          SFX.tap();
          warHealth = createWarHealth();
          closeModal();
          showLoadingThen('Restarting SUPER MEOW TRIANING!!!!!!!!!!!!!!...', 1000, () => {
            renderProfilePicker();
          });
          return true;
        case 'num-digit': {
          if (activeModal && activeModal.locked) return true;
          SFX.tap();
          const digit = actionEl.dataset.digit || '';
          if (modalAnswerBuffer.length < 4) {
            modalAnswerBuffer += digit;
            const slot = document.getElementById('sm-answer-slot');
            if (slot) slot.textContent = modalAnswerBuffer;
          }
          return true;
        }
        case 'num-back': {
          if (activeModal && activeModal.locked) return true;
          SFX.tap();
          modalAnswerBuffer = modalAnswerBuffer.slice(0, -1);
          const slot = document.getElementById('sm-answer-slot');
          if (slot) slot.textContent = modalAnswerBuffer || '?';
          return true;
        }
        case 'num-submit': {
          if (!activeModal) return true;
          if (activeModal.type === 'stage-test') submitStageTestAnswer();
          else if (activeModal.type === 'monster-battle') submitMonsterBattleAnswer();
          else if (activeModal.type === 'queen-quiz') submitQueenQuizAnswer();
          return true;
        }
        default:
          return false;
      }
    }

    return false;
  }

  function handleKeyDown(e) {
    if (!active) return false;

    // Keyboard input for math modals
    if (activeModal && (activeModal.type === 'stage-test' || activeModal.type === 'monster-battle' || activeModal.type === 'queen-quiz')) {
      if (activeModal.locked) return true;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        if (modalAnswerBuffer.length < 4) {
          modalAnswerBuffer += e.key;
          const slot = document.getElementById('sm-answer-slot');
          if (slot) slot.textContent = modalAnswerBuffer;
        }
        return true;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        modalAnswerBuffer = modalAnswerBuffer.slice(0, -1);
        const slot = document.getElementById('sm-answer-slot');
        if (slot) slot.textContent = modalAnswerBuffer || '?';
        return true;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (activeModal.type === 'stage-test') submitStageTestAnswer();
        else if (activeModal.type === 'monster-battle') submitMonsterBattleAnswer();
        else if (activeModal.type === 'queen-quiz') submitQueenQuizAnswer();
        return true;
      }
      return false;
    }

    // Optional bonus keyboard movement in Barn / War (Space = Jump, Arrows = Walk/Run)
    if (!activeModal && (screen === 'barn' || screen === 'war')) {
      const step = e.shiftKey ? 150 : 85;
      const clampFn = screen === 'barn' ? clampBarnPlayerPosition : clampWarPlayerPosition;
      if (e.key === ' ') {
        e.preventDefault();
        if (player.z <= 2) {
          SFX.catJump();
          player.vz = 560;
          player.z = 2;
        }
        return true;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        const c = clampFn(player.x, player.y - step);
        player.targetX = c.x;
        player.targetY = c.y;
        player.speedMode = e.shiftKey ? 'run' : 'walk';
        return true;
      }
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        const c = clampFn(player.x, player.y + step);
        player.targetX = c.x;
        player.targetY = c.y;
        player.speedMode = e.shiftKey ? 'run' : 'walk';
        return true;
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        const c = clampFn(player.x - step, player.y);
        player.targetX = c.x;
        player.targetY = c.y;
        player.speedMode = e.shiftKey ? 'run' : 'walk';
        return true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        const c = clampFn(player.x + step, player.y);
        player.targetX = c.x;
        player.targetY = c.y;
        player.speedMode = e.shiftKey ? 'run' : 'walk';
        return true;
      }
    }

    return false;
  }

  function handleResize() {
    if (!active) return;
    if (screen === 'barn' || screen === 'war') {
      resizeCanvas();
    }
  }

  return {
    open,
    close,
    isActive: () => active,
    handleClick,
    handleKeyDown,
    handleResize
  };
}
