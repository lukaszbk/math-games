import { ABILITIES, CAT_PROFILES, WAR_RULES } from './config.js';

export const SUPER_MEOW_SAVE_KEY = 'super_meow_training_save_v1';

const VALID_CAT_IDS = new Set(CAT_PROFILES.map(c => c.id));
const VALID_ABILITY_IDS = new Set(ABILITIES.map(a => a.id));

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (_) {}
  return null;
}

export function createDefaultCatProgress() {
  return {
    unlockedAbilities: [],
    realisticPicturesUnlocked: false,
    bestGrade1Completed: 0,
    bestGrade1Correct: 0,
    grade1TestsTaken: 0,
    bestGrade3Correct: 0,
    grade3TestsTaken: 0,
    monstersDefeated: 0,
    queenVictoriesGrade1: 0,
    queenVictoriesGrade3: 0
  };
}

export function createDefaultSuperMeowSave() {
  const cats = {};
  CAT_PROFILES.forEach(c => {
    cats[c.id] = createDefaultCatProgress();
  });
  return {
    version: 1,
    selectedCatId: 'misty',
    cats
  };
}

export function normalizeSuperMeowSave(raw) {
  const base = createDefaultSuperMeowSave();
  if (!raw || typeof raw !== 'object') return base;

  const selectedCatId = VALID_CAT_IDS.has(raw.selectedCatId) ? raw.selectedCatId : 'misty';
  const rawCats = raw.cats && typeof raw.cats === 'object' ? raw.cats : {};
  const cats = {};

  CAT_PROFILES.forEach(c => {
    const src = rawCats[c.id] && typeof rawCats[c.id] === 'object' ? rawCats[c.id] : {};
    const def = createDefaultCatProgress();
    const cleanAbilities = [];
    if (Array.isArray(src.unlockedAbilities)) {
      src.unlockedAbilities.forEach(id => {
        if (VALID_ABILITY_IDS.has(id) && !cleanAbilities.includes(id)) {
          cleanAbilities.push(id);
        }
      });
    }
    cats[c.id] = {
      unlockedAbilities: cleanAbilities,
      realisticPicturesUnlocked: Boolean(src.realisticPicturesUnlocked),
      bestGrade1Completed: Math.max(0, Math.floor(Number(src.bestGrade1Completed) || def.bestGrade1Completed)),
      bestGrade1Correct: Math.max(0, Math.floor(Number(src.bestGrade1Correct) || def.bestGrade1Correct)),
      grade1TestsTaken: Math.max(0, Math.floor(Number(src.grade1TestsTaken) || def.grade1TestsTaken)),
      bestGrade3Correct: Math.max(0, Math.floor(Number(src.bestGrade3Correct) || def.bestGrade3Correct)),
      grade3TestsTaken: Math.max(0, Math.floor(Number(src.grade3TestsTaken) || def.grade3TestsTaken)),
      monstersDefeated: Math.max(0, Math.floor(Number(src.monstersDefeated) || def.monstersDefeated)),
      queenVictoriesGrade1: Math.max(0, Math.floor(Number(src.queenVictoriesGrade1) || def.queenVictoriesGrade1)),
      queenVictoriesGrade3: Math.max(0, Math.floor(Number(src.queenVictoriesGrade3) || def.queenVictoriesGrade3))
    };
  });

  return {
    version: 1,
    selectedCatId,
    cats
  };
}

export function loadSuperMeowSave(storage = getBrowserStorage()) {
  if (!storage) return createDefaultSuperMeowSave();
  try {
    const raw = storage.getItem(SUPER_MEOW_SAVE_KEY);
    if (!raw) return createDefaultSuperMeowSave();
    return normalizeSuperMeowSave(JSON.parse(raw));
  } catch (_) {
    return createDefaultSuperMeowSave();
  }
}

export function saveSuperMeowSave(save, storage = getBrowserStorage()) {
  if (!storage) return;
  try {
    storage.setItem(SUPER_MEOW_SAVE_KEY, JSON.stringify(save));
  } catch (_) {}
}

export function getActiveCatProgress(save) {
  const id = VALID_CAT_IDS.has(save.selectedCatId) ? save.selectedCatId : 'misty';
  if (!save.cats[id]) save.cats[id] = createDefaultCatProgress();
  return save.cats[id];
}

export function getSuperMeowSummary(save) {
  const norm = normalizeSuperMeowSave(save);
  const allAbilities = new Set();
  let realisticUnlocked = false;
  let totalMonsters = 0;
  let totalQueenWins = 0;
  let best3rd = 0;
  let best1st = 0;

  Object.values(norm.cats).forEach(cp => {
    cp.unlockedAbilities.forEach(a => allAbilities.add(a));
    if (cp.realisticPicturesUnlocked) realisticUnlocked = true;
    totalMonsters += cp.monstersDefeated;
    totalQueenWins += cp.queenVictoriesGrade1 + cp.queenVictoriesGrade3;
    best3rd = Math.max(best3rd, cp.bestGrade3Correct);
    best1st = Math.max(best1st, cp.bestGrade1Completed);
  });

  return {
    selectedCatId: norm.selectedCatId,
    abilitiesCount: allAbilities.size,
    realisticUnlocked,
    totalMonsters,
    totalQueenWins,
    best3rd,
    best1st
  };
}

/**
 * Join War health model:
 * - Start with 3 hearts and 30% life.
 * - Each wrong question (or hazard) costs 1% life.
 * - When life hits 0%, lose 1 heart (refills to 30% if hearts remain).
 * - Losing all 3 hearts triggers full game restart.
 * - If Mirror Force shield is active, bounces attack back with 0% life lost!
 */
export function createWarHealth() {
  return {
    hearts: WAR_RULES.maxHearts,
    maxHearts: WAR_RULES.maxHearts,
    life: WAR_RULES.lifePerHeart,
    maxLife: WAR_RULES.lifePerHeart,
    mirrorShieldActive: false,
    gameOver: false
  };
}

export function applyWarDamage(health, amount = WAR_RULES.wrongPenalty) {
  if (!health || health.gameOver) {
    return {
      health: Object.assign({}, health, { gameOver: true }),
      reflected: false,
      heartLost: false,
      gameOver: true
    };
  }

  if (health.mirrorShieldActive) {
    return {
      health: Object.assign({}, health, { mirrorShieldActive: false }),
      reflected: true,
      heartLost: false,
      gameOver: false
    };
  }

  const dmg = Math.max(1, Math.floor(Number(amount) || 1));
  let life = health.life - dmg;
  let hearts = health.hearts;
  let heartLost = false;
  let gameOver = false;

  if (life <= 0) {
    heartLost = true;
    hearts = Math.max(0, hearts - 1);
    if (hearts <= 0) {
      life = 0;
      gameOver = true;
    } else {
      life = health.maxLife;
    }
  }

  return {
    health: {
      hearts,
      maxHearts: health.maxHearts,
      life,
      maxLife: health.maxLife,
      mirrorShieldActive: false,
      gameOver
    },
    reflected: false,
    heartLost,
    gameOver
  };
}

/**
 * Classifies 1-tap (walk), 2-tap (run), and 3-tap (jump) on open ground.
 * Monster taps bypass this completely!
 */
export function createTapGestureClassifier({ windowMs = 360, maxDistPx = 85 } = {}) {
  let count = 0;
  let lastTime = 0;
  let lastX = 0;
  let lastY = 0;

  return {
    registerTap(x, y, now = Date.now()) {
      const dx = x - lastX;
      const dy = y - lastY;
      const dist = Math.hypot(dx, dy);

      if (count > 0 && (now - lastTime) <= windowMs && dist <= maxDistPx) {
        count = Math.min(3, count + 1);
      } else {
        count = 1;
      }

      lastTime = now;
      lastX = x;
      lastY = y;

      const action = count === 1 ? 'walk' : (count === 2 ? 'run' : 'jump');
      const result = { count, action, x, y };
      if (count >= 3) {
        // After a triple-tap jump, next tap starts a fresh sequence cleanly
        count = 0;
      }
      return result;
    },
    reset() {
      count = 0;
      lastTime = 0;
    }
  };
}
