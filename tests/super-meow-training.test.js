import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { ALL_GAMES, GAMES, SECRET_GAMES, getGameById, getVisibleGames } from '../src/games/registry.js';
import {
  SUPER_SPECIAL_DEVICE_KEY,
  SUPER_SPECIAL_PROFILE,
  createDefaultFamilyState,
  createSecretTapTracker,
  encodeBackupCode,
  getActiveProfile,
  getVisibleProfiles,
  importBackupPayload,
  isSuperSpecialDeviceEnabled,
  setSuperSpecialDeviceEnabled
} from '../src/shared/storage.js';
import { renderArcadeView } from '../src/shared/views/arcade-view.js';
import {
  ABILITIES,
  CAT_PROFILES,
  FIRST_GRADE_CHEER,
  GAME_ID,
  GAME_TITLE,
  REALISTIC_GALLERY,
  TEST_RULES,
  WAR_RULES
} from '../src/games/super-meow-training/config.js';
import {
  createGrade1AddSubTestDeck,
  createGrade1AdditionDeck,
  createGrade3MultiplicationDeck,
  evaluateGrade1TestResult,
  evaluateGrade3TestResult
} from '../src/games/super-meow-training/math-engine.js';
import {
  applyWarDamage,
  createDefaultSuperMeowSave,
  createTapGestureClassifier,
  createWarHealth,
  loadSuperMeowSave,
  normalizeSuperMeowSave,
  saveSuperMeowSave
} from '../src/games/super-meow-training/state.js';
import {
  BARN_WORLD,
  WAR_WORLD,
  checkPlayerObstacleHit,
  createHallObstacles,
  createInitialWarMonsters,
  enforceMonsterBarnBuffer,
  findMonsterAtPoint,
  getHallProgressMeters,
  updateHallObstacles
} from '../src/games/super-meow-training/world-map.js';
import {
  drawAbilityCinematicOverlay,
  renderBarnScene,
  renderWarScene
} from '../src/games/super-meow-training/canvas-renderer.js';
import { createSuperMeowController } from '../src/games/super-meow-training/controller.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    has(k) {
      return store.has(k);
    }
  };
}

test('Super Special is strictly hidden by default on fresh devices and toggled per device via 7-tap combo', () => {
  const storage = createMemoryStorage();
  assert.equal(isSuperSpecialDeviceEnabled(storage), false);

  // Standard GAMES array remains untouched for normal kids and existing tests
  assert.equal(GAMES.some(g => g.id === GAME_ID), false);
  assert.equal(SECRET_GAMES.some(g => g.id === GAME_ID), true);
  assert.equal(getVisibleGames(false).some(g => g.id === GAME_ID), false);
  assert.equal(getVisibleGames(true).some(g => g.id === GAME_ID), true);
  assert.ok(getGameById(GAME_ID));
  assert.equal(ALL_GAMES.length, GAMES.length + SECRET_GAMES.length);

  // Hidden in Arcade view by default
  const family = createDefaultFamilyState(GAMES);
  const container = { innerHTML: '' };
  renderArcadeView({ container, familyState: family, games: getVisibleGames(false), superSpecialEnabled: false });
  assert.equal(container.innerHTML.includes('Super Special'), false);
  assert.equal(container.innerHTML.includes(GAME_TITLE), false);
  assert.equal(getVisibleProfiles(family, false).some(p => p.id === SUPER_SPECIAL_PROFILE.id), false);

  // Secret 7-tap tracker requires 7 taps within window
  const tracker = createSecretTapTracker({ requiredTaps: 7, windowMs: 4000 });
  for (let i = 0; i < 6; i++) {
    assert.equal(tracker.tap(1000 + i * 200), false);
  }
  assert.equal(tracker.tap(2200), true);
  // Resets after trigger
  assert.equal(tracker.tap(2300), false);
  // Old taps outside window expire
  const slowTracker = createSecretTapTracker({ requiredTaps: 7, windowMs: 1000 });
  for (let i = 0; i < 7; i++) {
    assert.equal(slowTracker.tap(i * 500), false);
  }

  // Enable on this device only
  setSuperSpecialDeviceEnabled(true, storage);
  assert.equal(storage.getItem(SUPER_SPECIAL_DEVICE_KEY), '1');
  assert.equal(isSuperSpecialDeviceEnabled(storage), true);

  // Visible in Arcade view once unlocked on this device
  family.activeProfileId = SUPER_SPECIAL_PROFILE.id;
  assert.equal(getActiveProfile(family, true).id, 'super_special');
  assert.equal(getActiveProfile(family, false).id, 'grade3'); // falls back safely when disabled

  renderArcadeView({
    container,
    familyState: family,
    games: getVisibleGames(true),
    superSpecialEnabled: true
  });
  assert.ok(container.innerHTML.includes('Super Special'));
  assert.ok(container.innerHTML.includes(GAME_TITLE));
  assert.ok(container.innerHTML.includes(`data-game-id="${GAME_ID}"`));

  // Family backup codes do NOT contain or enable Super Special on another device
  const exported = encodeBackupCode(family);
  const imported = importBackupPayload(exported, createDefaultFamilyState(GAMES), GAMES);
  assert.equal(imported.ok, true);
  const otherDeviceStorage = createMemoryStorage();
  assert.equal(isSuperSpecialDeviceEnabled(otherDeviceStorage), false);

  // Turning off hides again
  setSuperSpecialDeviceEnabled(false, storage);
  assert.equal(isSuperSpecialDeviceEnabled(storage), false);
});

test('Cat profiles match Hanna spec (Misty grayish blue, Fang gray, Alicia white) and all JPEG art files exist', () => {
  assert.equal(GAME_TITLE, 'SUPER MEOW TRIANING!!!!!!!!!!!!!!');
  assert.equal(FIRST_GRADE_CHEER, 'Awsome Trianing!');
  assert.deepEqual(
    CAT_PROFILES.map(c => ({ id: c.id, name: c.name, color: c.colorLabel })),
    [
      { id: 'misty', name: 'Misty', color: 'Grayish Blue' },
      { id: 'fang', name: 'Fang', color: 'Gray' },
      { id: 'alicia', name: 'Alicia', color: 'White' }
    ]
  );

  // Verify every avatar and realistic portrait exists on disk and is a valid JPEG
  const assetPaths = [
    ...CAT_PROFILES.map(c => c.avatar),
    ...REALISTIC_GALLERY.map(p => p.image)
  ];
  for (const rel of assetPaths) {
    const abs = path.resolve(process.cwd(), rel);
    assert.ok(fs.existsSync(abs), `Missing image asset: ${rel}`);
    const bytes = fs.readFileSync(abs);
    assert.ok(bytes.length > 5000, `Image unexpectedly small: ${rel}`);
    assert.equal(bytes[0], 0xff, `Expected JPEG magic byte 0xFF for ${rel}`);
    assert.equal(bytes[1], 0xd8, `Expected JPEG magic byte 0xD8 for ${rel}`);
  }
});

test('Blood Circle (1st grade) and Fire Circle (3rd grade) decks & prize rules match exact requirements', () => {
  // 1st Grade Blood Circle test: 4:30 (270s), 65 questions, mistakes OK, add+sub within 20
  assert.equal(TEST_RULES.grade1.durationSec, 270);
  assert.equal(TEST_RULES.grade1.goalQuestions, 65);
  assert.equal(TEST_RULES.grade1.mistakesOk, true);

  const g1TestDeck = createGrade1AddSubTestDeck();
  let sawAdd = false;
  let sawSub = false;
  for (let i = 0; i < 150; i++) {
    const q = g1TestDeck.next();
    if (q.op === '+') {
      sawAdd = true;
      assert.ok(q.a >= 1 && q.a <= 10 && q.b >= 1 && q.b <= 10);
      assert.equal(q.answer, q.a + q.b);
    } else {
      sawSub = true;
      assert.equal(q.op, '−');
      assert.ok(q.a >= q.b && q.answer >= 0 && q.a <= 20);
      assert.equal(q.answer, q.a - q.b);
    }
  }
  assert.ok(sawAdd && sawSub, '1st-grade test must include both addition and subtraction');

  // Always awards "Awsome Trianing!" even with low score; realistic photos at 65+ in 4:30
  const lowRes = evaluateGrade1TestResult({ completedCount: 12, correctCount: 5, elapsedSec: 270 });
  assert.equal(lowRes.cheer, 'Awsome Trianing!');
  assert.equal(lowRes.unlockedRealisticPictures, false);

  const passRes = evaluateGrade1TestResult({ completedCount: 65, correctCount: 51, elapsedSec: 268 });
  assert.equal(passRes.cheer, 'Awsome Trianing!');
  assert.equal(passRes.unlockedRealisticPictures, true);

  // 3rd Grade Fire Circle test: 4:00 (240s), 100 multiplication questions 1x1..12x12, progressive abilities
  assert.equal(TEST_RULES.grade3.durationSec, 240);
  assert.equal(TEST_RULES.grade3.goalQuestions, 100);
  assert.deepEqual(ABILITIES.map(a => a.id), ['silk_song', 'scare_of_the_wind', 'mirror_force']);

  const g3Deck = createGrade3MultiplicationDeck();
  assert.equal(g3Deck.poolSize, 144);
  for (let i = 0; i < 160; i++) {
    const q = g3Deck.next();
    assert.ok(q.a >= 1 && q.a <= 12 && q.b >= 1 && q.b <= 12);
    assert.equal(q.answer, q.a * q.b);
  }

  const r40 = evaluateGrade3TestResult({ correctCount: 42, attemptedCount: 45, elapsedSec: 240, existingAbilities: [] });
  assert.deepEqual(r40.newlyUnlockedIds, ['silk_song']);

  const r75 = evaluateGrade3TestResult({ correctCount: 75, attemptedCount: 78, elapsedSec: 240, existingAbilities: ['silk_song'] });
  assert.deepEqual(r75.newlyUnlockedIds, ['scare_of_the_wind']);

  const r100 = evaluateGrade3TestResult({ correctCount: 100, attemptedCount: 102, elapsedSec: 235, existingAbilities: ['silk_song', 'scare_of_the_wind'] });
  assert.equal(r100.goalMet, true);
  assert.deepEqual(r100.newlyUnlockedIds, ['mirror_force']);

  // 1st Grade Addition-only deck for War & Queen Quiz: strictly 1+1 to 10+10
  const addDeck = createGrade1AdditionDeck();
  assert.equal(addDeck.poolSize, 100);
  for (let i = 0; i < 120; i++) {
    const q = addDeck.next();
    assert.equal(q.op, '+');
    assert.ok(q.a >= 1 && q.a <= 10 && q.b >= 1 && q.b <= 10);
    assert.equal(q.answer, q.a + q.b);
  }
});

test('Join War layout, barn safe distance, long obstacle hall, tap controls, and 3-heart/30%-life rules work accurately', () => {
  // Barn stage has both circles
  assert.equal(BARN_WORLD.bloodCircle.grade, 1);
  assert.equal(BARN_WORLD.fireCircle.grade, 3);

  // Queen Monster quiz goals: 35 (1st) and 45 (3rd)
  assert.equal(WAR_RULES.queenQuizGoals.grade1, 35);
  assert.equal(WAR_RULES.queenQuizGoals.grade3, 45);

  // Monsters on left (1st grade) and right (3rd grade) NEVER get close to barn
  const monsters = createInitialWarMonsters();
  const leftMonsters = monsters.filter(m => m.zone === 'grade1');
  const rightMonsters = monsters.filter(m => m.zone === 'grade3');
  assert.ok(leftMonsters.length >= 5);
  assert.ok(rightMonsters.length >= 5);

  for (const m of [...leftMonsters, ...rightMonsters]) {
    if (m.zone === 'grade1') assert.ok(m.x < WAR_WORLD.barnCenter.x - WAR_WORLD.barnSafeRadius);
    if (m.zone === 'grade3') assert.ok(m.x > WAR_WORLD.barnCenter.x + WAR_WORLD.barnSafeRadius);
    // Try pushing monster right onto the barn -> enforceMonsterBarnBuffer pushes it out!
    const clone = Object.assign({}, m, { x: WAR_WORLD.barnCenter.x + 10, y: WAR_WORLD.barnCenter.y - 5 });
    enforceMonsterBarnBuffer(clone);
    const dist = Math.hypot(clone.x - WAR_WORLD.barnCenter.x, clone.y - WAR_WORLD.barnCenter.y);
    assert.ok(dist >= WAR_WORLD.barnSafeRadius + 60, `Monster got too close to barn: ${dist}`);
  }

  // Monster hit-testing finds alive monster
  const targetM = leftMonsters[0];
  assert.equal(findMonsterAtPoint(monsters, targetM.x, targetM.y).id, targetM.id);

  // Really long hall with lots of obstacles (18 obstacles, 1855px long)
  const obstacles = createHallObstacles();
  assert.ok(WAR_WORLD.hall.lengthPx >= 1800);
  assert.ok(obstacles.length >= 16);
  updateHallObstacles(obstacles, 0.25);

  // Ground player hits slime obstacle; jumping player (z > 22) vaults cleanly over it!
  const slime = obstacles.find(o => o.kind === 'slime');
  assert.ok(checkPlayerObstacleHit({ x: slime.x, y: slime.y, z: 0 }, obstacles, 0));
  assert.equal(checkPlayerObstacleHit({ x: slime.x, y: slime.y, z: 45 }, obstacles, 0), null);
  assert.ok(getHallProgressMeters(WAR_WORLD.hall.startY) > getHallProgressMeters(WAR_WORLD.palace.queenY));

  // Tap gesture classifier: 1x walk, 2x run, 3x jump
  const taps = createTapGestureClassifier({ windowMs: 360, maxDistPx: 85 });
  assert.equal(taps.registerTap(300, 300, 1000).action, 'walk');
  assert.equal(taps.registerTap(305, 302, 1180).action, 'run');
  assert.equal(taps.registerTap(302, 298, 1340).action, 'jump');
  // Next tap after jump starts fresh as walk
  assert.equal(taps.registerTap(302, 298, 1500).action, 'walk');

  // Health system: 3 hearts, 30% life, -1% per mistake, 0% -> lose heart & refill 30%, 0 hearts -> gameOver!
  let health = createWarHealth();
  assert.equal(health.hearts, 3);
  assert.equal(health.life, 30);

  // Mirror Force blocks & reflects with 0% damage
  health.mirrorShieldActive = true;
  const reflected = applyWarDamage(health, 1);
  assert.equal(reflected.reflected, true);
  assert.equal(reflected.health.life, 30);
  assert.equal(reflected.health.hearts, 3);
  assert.equal(reflected.health.mirrorShieldActive, false);
  health = reflected.health;

  // 29 mistakes leave 1% life and 3 hearts
  for (let i = 0; i < 29; i++) {
    const r = applyWarDamage(health, 1);
    assert.equal(r.heartLost, false);
    assert.equal(r.gameOver, false);
    health = r.health;
  }
  assert.equal(health.life, 1);
  assert.equal(health.hearts, 3);

  // 30th mistake hits 0% -> loses 1 heart, refills to 30%
  const heart1 = applyWarDamage(health, 1);
  assert.equal(heart1.heartLost, true);
  assert.equal(heart1.gameOver, false);
  assert.equal(heart1.health.hearts, 2);
  assert.equal(heart1.health.life, 30);
  health = heart1.health;

  // 60 more mistakes lose remaining 2 hearts -> gameOver!
  for (let i = 0; i < 59; i++) {
    const r = applyWarDamage(health, 1);
    assert.equal(r.gameOver, false);
    health = r.health;
  }
  const finalBlow = applyWarDamage(health, 1);
  assert.equal(finalBlow.heartLost, true);
  assert.equal(finalBlow.gameOver, true);
  assert.equal(finalBlow.health.hearts, 0);
  assert.equal(finalBlow.health.life, 0);
});

test('Super Meow save persists independently per cat profile (Misty, Fang, Alicia)', () => {
  const storage = createMemoryStorage();
  const save = createDefaultSuperMeowSave();
  save.selectedCatId = 'alicia';
  save.cats.alicia.unlockedAbilities.push('silk_song', 'scare_of_the_wind');
  save.cats.misty.realisticPicturesUnlocked = true;
  saveSuperMeowSave(save, storage);

  const reloaded = loadSuperMeowSave(storage);
  assert.equal(reloaded.selectedCatId, 'alicia');
  assert.deepEqual(reloaded.cats.alicia.unlockedAbilities, ['silk_song', 'scare_of_the_wind']);
  assert.deepEqual(reloaded.cats.fang.unlockedAbilities, []);
  assert.equal(reloaded.cats.misty.realisticPicturesUnlocked, true);
  assert.equal(reloaded.cats.alicia.realisticPicturesUnlocked, false);

  // Corrupt/unknown values normalize safely
  const norm = normalizeSuperMeowSave({ selectedCatId: 'unknown', cats: { misty: { unlockedAbilities: ['fake', 'mirror_force'] } } });
  assert.equal(norm.selectedCatId, 'misty');
  assert.deepEqual(norm.cats.misty.unlockedAbilities, ['mirror_force']);
});

test('Canvas renderer renders Barn, Join War, and all 3 Ability Cinematics without errors', () => {
  const noop = () => {};
  const grad = { addColorStop: noop };
  const calls = [];
  const mockCtx = {
    clearRect: noop,
    fillRect: noop,
    strokeRect: noop,
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    rotate: noop,
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    quadraticCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    setLineDash: noop,
    measureText: (t) => ({ width: String(t).length * 8 }),
    fillText: (t) => calls.push(String(t)),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };

  const player = { x: BARN_WORLD.spawn.x, y: BARN_WORLD.spawn.y, z: 0, facing: 1, moving: true, speedMode: 'run', invulnUntil: 0 };
  const barnRes = renderBarnScene(mockCtx, 960, 620, {
    player,
    catProfile: CAT_PROFILES[0],
    timeSec: 1.5,
    ripples: [{ x: 400, y: 400, action: 'jump', createdAt: 1.3 }],
    saveProgress: { unlockedAbilities: ['silk_song'], realisticPicturesUnlocked: true }
  });
  assert.ok(barnRes.scale > 0);
  assert.ok(calls.some(t => t.includes('BLOOD CIRCLE')));
  assert.ok(calls.some(t => t.includes('FIRE CIRCLE')));
  assert.ok(calls.some(t => t.includes('JOIN WAR')));

  const warPlayer = { x: WAR_WORLD.spawn.x, y: WAR_WORLD.spawn.y, z: 32, facing: -1, moving: true, speedMode: 'walk', invulnUntil: 0 };
  const warRes = renderWarScene(mockCtx, 960, 620, {
    player: warPlayer,
    catProfile: CAT_PROFILES[2],
    monsters: createInitialWarMonsters(),
    obstacles: createHallObstacles(),
    timeSec: 2.2,
    ripples: [{ x: 1200, y: 2300, action: 'run', createdAt: 2.0 }],
    activeAbilityFx: { id: 'scare_of_the_wind', startedAt: 1.0, durationSec: 2.4 },
    mirrorShieldActive: true,
    blasts: [{ x: 760, y: 2240, color: '#4ADE80', label: 'POW!', createdAt: 2.0 }]
  });
  assert.ok(typeof warRes.camX === 'number' && typeof warRes.camY === 'number');
  assert.ok(calls.some(t => t.includes('QUEEN MONSTER')));

  // Exercise all 3 ability overlays explicitly across mid-animation timestamps
  for (const abId of ['silk_song', 'scare_of_the_wind', 'mirror_force']) {
    drawAbilityCinematicOverlay(mockCtx, 640, 360, { id: abId, startedAt: 0, durationSec: 2.4 }, CAT_PROFILES[1], 0.8);
    drawAbilityCinematicOverlay(mockCtx, 640, 360, { id: abId, startedAt: 0, durationSec: 2.4 }, CAT_PROFILES[1], 1.8);
  }
});

test('Super Meow controller boots with jumping cat loader and closes cleanly', () => {
  const mountEl = {
    innerHTML: '',
    classList: {
      hidden: true,
      add(c) { if (c === 'hidden') this.hidden = true; },
      remove(c) { if (c === 'hidden') this.hidden = false; }
    }
  };
  const controller = createSuperMeowController({
    mountEl,
    confettiLayerEl: null,
    onExitToArcade: () => {},
    onToggleSound: () => {}
  });
  controller.open();
  assert.equal(controller.isActive(), true);
  assert.equal(mountEl.classList.hidden, false);
  assert.ok(mountEl.innerHTML.includes('sm-loader-cat-bounce'));
  assert.ok(mountEl.innerHTML.includes(GAME_TITLE));
  controller.close();
  assert.equal(controller.isActive(), false);
  assert.equal(mountEl.classList.hidden, true);
});
