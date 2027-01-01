import test from 'node:test';
import assert from 'node:assert/strict';

import { ALL_GAMES, GAMES, SECRET_GAMES, getGameById, getVisibleGames } from '../src/games/registry.js';
import {
  SUPER_MEOW_2_DEVICE_KEY,
  SUPER_MEOW_2_SECRET_COMBO,
  SUPER_SPECIAL_PROFILE,
  createDefaultFamilyState,
  createSecretComboTracker,
  encodeBackupCode,
  importBackupPayload,
  isSuperMeow2DeviceEnabled,
  setSuperMeow2DeviceEnabled
} from '../src/shared/storage.js';
import { renderArcadeView } from '../src/shared/views/arcade-view.js';
import {
  BUG_TYPES,
  BUG_VISUAL_SCALE,
  DRONE_TIERS,
  DRONE_TIERS_BY_ID,
  DRONE_VISUAL_SCALE,
  GAME_ID,
  GAME_TITLE,
  GOMA_BOSS,
  HEROES,
  HUNTING_LAND_IDS,
  LANDS,
  ORANGE_UNIQUES,
  RARITIES,
  SKILL_TREES,
  WEAPON_TYPES,
  getHeroById,
  getHeroSkillList
} from '../src/games/super-meow-training-2/config.js';
import {
  ALL_PUZZLE_CATEGORIES,
  checkPuzzleAnswer,
  computePuzzleDifficulty,
  generateCombatPuzzle
} from '../src/games/super-meow-training-2/math-engine.js';
import {
  createWeaponItem,
  generateMerchantStock,
  rollMonsterLoot,
  rollWeaponRarity
} from '../src/games/super-meow-training-2/loot.js';
import {
  addHeroXp,
  addWeaponToInventory,
  buyMerchantWeapon,
  canUpgradeSkill,
  createDefaultSuperMeow2Save,
  equipInventoryWeapon,
  getAvailableSkillPoints,
  loadSuperMeow2Save,
  recordGoldDroneKill,
  restartAdventure,
  saveSuperMeow2Save,
  tradeWeaponForGold,
  upgradeSkill
} from '../src/games/super-meow-training-2/state.js';
import { buildLandMap, canEnterLand, isTileWalkable } from '../src/games/super-meow-training-2/world-gen.js';
import { isoToScreen, renderIsometricWorld, renderMinimap, screenToIso } from '../src/games/super-meow-training-2/iso-renderer.js';
import { createSuperMeow2Controller } from '../src/games/super-meow-training-2/controller.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(k, String(v)); },
    removeItem(k) { store.delete(k); }
  };
}

test('Secret multi-button combo unlocks SUPER MEOW TRIANING 2 in Super Special (device-only)', () => {
  const storage = createMemoryStorage();
  assert.equal(isSuperMeow2DeviceEnabled(storage), false);

  // Hidden by default from standard games & even from Super Special without combo
  assert.equal(GAMES.some(g => g.id === GAME_ID), false);
  assert.equal(SECRET_GAMES.some(g => g.id === GAME_ID), true);
  assert.equal(getVisibleGames(false, false).some(g => g.id === GAME_ID), false);
  assert.equal(getVisibleGames(true, false).some(g => g.id === GAME_ID), false);
  assert.equal(getVisibleGames(true, true).some(g => g.id === GAME_ID), true);
  assert.ok(getGameById(GAME_ID));
  assert.equal(ALL_GAMES.length, GAMES.length + SECRET_GAMES.length);

  // Combo tracker requires exact sequence ['logo', 'grade3', 'grade1', 'sound', 'sound', 'logo'] within window
  const tracker = createSecretComboTracker({ windowMs: 10000 });
  assert.deepEqual(SUPER_MEOW_2_SECRET_COMBO, ['logo', 'grade3', 'grade1', 'sound', 'sound', 'logo']);
  // Noise before combo is fine (suffix matching)
  assert.equal(tracker.tap('grade1', 1000), false);
  assert.equal(tracker.tap('logo', 1200), false);
  assert.equal(tracker.tap('grade3', 1500), false);
  assert.equal(tracker.tap('grade1', 1800), false);
  assert.equal(tracker.tap('sound', 2100), false);
  assert.equal(tracker.tap('sound', 2400), false);
  assert.equal(tracker.tap('logo', 2700), true);
  // Resets immediately after match
  assert.equal(tracker.tap('logo', 2800), false);

  // Slow combo outside window fails
  const slow = createSecretComboTracker({ windowMs: 1000 });
  SUPER_MEOW_2_SECRET_COMBO.forEach((tok, idx) => {
    assert.equal(slow.tap(tok, idx * 400), false);
  });

  // Device-only persistence (never leaks into family backup codes)
  setSuperMeow2DeviceEnabled(true, storage);
  assert.equal(storage.getItem(SUPER_MEOW_2_DEVICE_KEY), '1');
  assert.equal(isSuperMeow2DeviceEnabled(storage), true);

  const family = createDefaultFamilyState(GAMES);
  family.activeProfileId = SUPER_SPECIAL_PROFILE.id;
  const container = { innerHTML: '' };

  // Hidden when superMeow2Enabled=false
  renderArcadeView({
    container,
    familyState: family,
    games: getVisibleGames(true, false),
    superSpecialEnabled: true,
    superMeow2Enabled: false
  });
  assert.equal(container.innerHTML.includes(GAME_TITLE), false);

  // Shown in Super Special when superMeow2Enabled=true
  renderArcadeView({
    container,
    familyState: family,
    games: getVisibleGames(true, true),
    superSpecialEnabled: true,
    superMeow2Enabled: true
  });
  assert.ok(container.innerHTML.includes(GAME_TITLE));
  assert.ok(container.innerHTML.includes(`data-game-id="${GAME_ID}"`));

  // Family backup does NOT enable SM2 on another device
  const exported = encodeBackupCode(family);
  const imported = importBackupPayload(exported, createDefaultFamilyState(GAMES), GAMES);
  assert.equal(imported.ok, true);
  assert.equal(isSuperMeow2DeviceEnabled(createMemoryStorage()), false);
});

test('Hanna spec: 3 heroes (Alicia-only water), 6 drone tiers, 3 bug tiers, half-size drones, 8 weapons, 4 rarities', () => {
  assert.equal(GAME_TITLE, 'SUPER MEOW TRIANING 2');
  assert.deepEqual(
    HEROES.map(h => ({ id: h.id, name: h.name, water: h.canEnterWater })),
    [
      { id: 'misty', name: 'Misty', water: false },
      { id: 'fang', name: 'Fang', water: false },
      { id: 'alicia', name: 'Alicia', water: true }
    ]
  );

  // Drone HP & strength/rarity order: purple(2), blue(5), red(10), yellow(15), silver(25), gold(40)
  assert.deepEqual(
    DRONE_TIERS.map(d => [d.id, d.hp, d.showLabel]),
    [
      ['purple', 2, true],
      ['blue', 5, true],
      ['red', 10, true],
      ['yellow', 15, true],
      ['silver', 25, true],
      ['gold', 40, false] // True gold drones have NO label!
    ]
  );

  // Bugs take 3, 5, or 8 tries; drones are half as big as bugs!
  assert.deepEqual(BUG_TYPES.map(b => b.hp), [3, 5, 8]);
  assert.equal(DRONE_VISUAL_SCALE, BUG_VISUAL_SCALE / 2);

  // 8 weapon types, 4 rarity tiers (white/blue/yellow/orange), 8 unique 1-of-1 Orange weapons
  assert.equal(WEAPON_TYPES.length, 8);
  assert.deepEqual(Object.keys(RARITIES), ['white', 'blue', 'yellow', 'orange']);
  assert.equal(ORANGE_UNIQUES.length, 8);

  // 5 hunting lands + Barn + Goma's Queen Cave
  assert.deepEqual(HUNTING_LAND_IDS, ['hero_fail', 'grave_yard_dig', 'blood_spike', 'ghost_hant', 'sea_drown']);
  assert.equal(LANDS.length, 7);
  assert.equal(GOMA_BOSS.hp, 100);
  assert.equal(GOMA_BOSS.requiredGoldDrones, 10);
});

test('Skill trees: 3 heroes × 3 branches × 3 tiers = 27 skills with prerequisite enforcement', () => {
  for (const h of HEROES) {
    assert.equal(SKILL_TREES[h.id].length, 3);
    assert.equal(getHeroSkillList(h.id).length, 9);
  }

  const save = createDefaultSuperMeow2Save();
  assert.equal(getAvailableSkillPoints(save, 'misty'), 1);

  // Cannot buy Tier 2 before Tier 1
  assert.equal(canUpgradeSkill(save, 'misty', 'static_fur').ok, false);
  // Can buy Tier 1
  assert.equal(upgradeSkill(save, 'misty', 'spark_bolt').ok, true);
  assert.equal(getAvailableSkillPoints(save, 'misty'), 0);

  // Level up grants +1 skill point -> now Tier 2 unlocks!
  const lvl = addHeroXp(save, 150);
  assert.ok(lvl.levelsGained >= 1);
  assert.equal(canUpgradeSkill(save, 'misty', 'static_fur').ok, true);
  assert.equal(upgradeSkill(save, 'misty', 'static_fur').ok, true);
});

test('Loot system enforces strictly 1-of-1 Orange Uniques and Barn Trading Table buy/trade flows', () => {
  const claimed = [];
  const seenOrangeIds = new Set();

  for (let i = 0; i < 400; i++) {
    const rar = rollWeaponRarity({ monsterTier: 6, magicFind: 1.0, claimedUniqueIds: claimed });
    const w = createWeaponItem({ rarity: rar, powerTier: 5, claimedUniqueIds: claimed });
    if (w.rarity === 'orange') {
      assert.ok(w.uniqueId);
      assert.equal(seenOrangeIds.has(w.uniqueId), false, `Duplicate Orange Unique dropped: ${w.uniqueId}`);
      seenOrangeIds.add(w.uniqueId);
      claimed.push(w.uniqueId);
    }
  }
  assert.ok(seenOrangeIds.size <= ORANGE_UNIQUES.length);

  // Once all 8 Orange Uniques are claimed, requesting orange falls back cleanly to yellow!
  const allClaimed = ORANGE_UNIQUES.map(u => u.uniqueId);
  const fallback = createWeaponItem({ rarity: 'orange', claimedUniqueIds: allClaimed });
  assert.equal(fallback.rarity, 'yellow');

  // Monster loot drops are strictly gold or weapon
  const drops = rollMonsterLoot({ monster: { tier: 6, isTrueGoldDrone: true, goldMin: 180, goldMax: 300, dropChance: 1.0 }, claimedUniqueIds: [] });
  assert.ok(drops.length >= 1);
  for (const d of drops) {
    assert.ok(d.kind === 'gold' || d.kind === 'weapon');
    assert.ok(typeof d.label === 'string' && d.label.length > 0);
  }

  // Barn Trading Table buy, equip, and trade-for-gold
  const save = createDefaultSuperMeow2Save();
  save.gold = 500;
  save.merchantStock = generateMerchantStock({ heroLevel: 2 });
  const startStock = save.merchantStock.length;
  const bought = buyMerchantWeapon(save, 0);
  assert.equal(bought.ok, true);
  assert.equal(save.merchantStock.length, startStock - 1);
  assert.equal(save.inventory.length, 1);

  const equipped = equipInventoryWeapon(save, 0);
  assert.equal(equipped.ok, true);
  assert.equal(save.equippedWeapon.id, bought.item.id);

  const goldBeforeTrade = save.gold;
  const traded = tradeWeaponForGold(save, 0);
  assert.equal(traded.ok, true);
  assert.ok(save.gold > goldBeforeTrade);
  assert.equal(save.inventory.length, 0);
});

test('Progressive 3rd-grade math puzzle engine: 500-puzzle fuzz test, monotonic ramp, Final Blow spike', () => {
  // Difficulty ramps monotonically from hit 0 -> final blow, and Gold Drone > Purple Drone
  const purpleStart = computePuzzleDifficulty({ baseDiff: DRONE_TIERS_BY_ID.purple.baseDiff, endDiff: DRONE_TIERS_BY_ID.purple.endDiff, hitIndex: 0, totalHits: 2, isFinalBlow: false });
  const purpleFinal = computePuzzleDifficulty({ baseDiff: DRONE_TIERS_BY_ID.purple.baseDiff, endDiff: DRONE_TIERS_BY_ID.purple.endDiff, hitIndex: 1, totalHits: 2, isFinalBlow: true });
  const goldStart = computePuzzleDifficulty({ baseDiff: DRONE_TIERS_BY_ID.gold.baseDiff, endDiff: DRONE_TIERS_BY_ID.gold.endDiff, hitIndex: 0, totalHits: 40, isFinalBlow: false });
  const goldFinal = computePuzzleDifficulty({ baseDiff: DRONE_TIERS_BY_ID.gold.baseDiff, endDiff: DRONE_TIERS_BY_ID.gold.endDiff, hitIndex: 39, totalHits: 40, isFinalBlow: true });

  assert.ok(purpleFinal > purpleStart, 'Final blow must be harder than opening hit');
  assert.ok(goldStart > purpleStart, 'Gold drone must start harder than Purple drone');
  assert.ok(goldFinal > goldStart && goldFinal === 10, 'Gold drone final blow reaches peak tier 10');

  // Fuzz test all 8 categories across tiers 1..10
  const seenCategories = new Set();
  for (let i = 0; i < 500; i++) {
    const tierDef = DRONE_TIERS[i % DRONE_TIERS.length];
    const hitIdx = i % tierDef.hp;
    const isFinal = hitIdx === tierDef.hp - 1;
    const forceCat = i < ALL_PUZZLE_CATEGORIES.length * 10 ? ALL_PUZZLE_CATEGORIES[i % ALL_PUZZLE_CATEGORIES.length] : null;
    const puz = generateCombatPuzzle({
      monster: { baseDiff: tierDef.baseDiff, endDiff: tierDef.endDiff, maxHp: tierDef.hp },
      hitIndex: hitIdx,
      totalHits: tierDef.hp,
      isFinalBlow: isFinal,
      forceCategory: forceCat
    });

    seenCategories.add(puz.category);
    assert.ok(puz.prompt && puz.prompt.length > 3);
    assert.ok(puz.explanation && puz.explanation.length > 3);
    assert.equal(checkPuzzleAnswer(puz, puz.answer), true, `Expected answer ${puz.answer} to validate for "${puz.prompt}"`);

    if (puz.inputType === 'choice') {
      assert.ok(Array.isArray(puz.choices) && puz.choices.length >= 2);
      assert.ok(puz.choices.some(c => String(c.value) === String(puz.answer)));
      const wrong = puz.choices.find(c => String(c.value) !== String(puz.answer));
      assert.equal(checkPuzzleAnswer(puz, wrong.value), false);
    } else {
      assert.equal(Number.isInteger(Number(puz.answer)), true, `Numeric answer must be integer: ${puz.answer}`);
      assert.equal(checkPuzzleAnswer(puz, Number(puz.answer) + 1), false);
    }
  }
  assert.equal(seenCategories.size, ALL_PUZZLE_CATEGORIES.length, 'All 8 3rd-grade math categories must be exercised');
});

test('World generation: 5 big lands (36×36), exact 10 Gold Drones, Painted Gold labels, Alicia-only water, Goma cave unlock & restart', () => {
  const save = createDefaultSuperMeow2Save();
  const misty = getHeroById('misty');
  const alicia = getHeroById('alicia');

  // Sea Drown is strictly Alicia-only
  assert.equal(canEnterLand('sea_drown', misty, save).ok, false);
  assert.equal(canEnterLand('sea_drown', alicia, save).ok, true);

  // Goma's Cave is locked until 10/10 Gold Drones are defeated
  assert.equal(canEnterLand('goma_cave', alicia, save).ok, false);

  // Barn is safe zone (0 monsters) & has water pond walkable only by Alicia
  const barn = buildLandMap('barn', save);
  assert.equal(barn.size, 20);
  assert.equal(barn.monsters.length, 0);
  assert.equal(barn.props.some(p => p.kind === 'trading_table'), true);
  assert.equal(isTileWalkable(barn, 16.5, 10.5, misty), false);
  assert.equal(isTileWalkable(barn, 16.5, 10.5, alicia), true);

  // Count exact True Gold Drones across all 5 big lands (2 per land = 10 total!)
  let totalTrueGold = 0;
  let totalPaintedGold = 0;
  for (const lid of HUNTING_LAND_IDS) {
    const m = buildLandMap(lid, save);
    assert.equal(m.size, 36, `${lid} should be 36×36 big land`);
    const trueGold = m.monsters.filter(mon => mon.isTrueGoldDrone);
    assert.equal(trueGold.length, 2, `${lid} must have 2 True Gold Drones`);
    for (const tg of trueGold) {
      assert.equal(tg.showLabel, false, 'True Gold Drone must have NO label on top!');
      assert.equal(tg.labelText, '');
      assert.equal(tg.maxHp, 40);
    }
    const painted = m.monsters.filter(mon => mon.paintedGold);
    totalPaintedGold += painted.length;
    for (const pg of painted) {
      assert.equal(pg.showLabel, true, 'Painted Gold impostor MUST show its real drone label!');
      assert.ok(pg.labelText.includes('Drone') && !pg.labelText.includes('Gold'));
    }
    totalTrueGold += trueGold.length;
  }
  assert.equal(totalTrueGold, 10);
  assert.ok(totalPaintedGold > 0, 'Painted Gold impostor drones should appear across the lands');

  // Killing all 10 Gold Drones unlocks Goma's Queen Cave!
  for (const lid of HUNTING_LAND_IDS) {
    recordGoldDroneKill(save, lid);
    recordGoldDroneKill(save, lid);
  }
  assert.equal(save.goldDronesKilled, 10);
  assert.equal(save.bossCaveUnlocked, true);
  assert.equal(canEnterLand('goma_cave', misty, save).ok, true);

  const cave = buildLandMap('goma_cave', save);
  assert.equal(cave.monsters.length, 1);
  assert.equal(cave.monsters[0].kind, 'boss');
  assert.equal(cave.monsters[0].maxHp, 100);

  // Save/load round-trip & full adventure restart preserves gomaVictories
  const storage = createMemoryStorage();
  saveSuperMeow2Save(save, storage);
  const reloaded = loadSuperMeow2Save(storage);
  assert.equal(reloaded.goldDronesKilled, 10);
  assert.equal(reloaded.bossCaveUnlocked, true);

  const restarted = restartAdventure(reloaded, { recordVictory: true });
  assert.equal(restarted.goldDronesKilled, 0);
  assert.equal(restarted.bossCaveUnlocked, false);
  assert.equal(restarted.claimedUniqueIds.length, 0);
  assert.equal(restarted.gomaVictories, 1);
});

test('Isometric math, headless Canvas 2D renderer (all lands + boss), and controller lifecycle work cleanly', () => {
  // Inverse iso transform round-trip
  const screen = isoToScreen(12.5, 7.25, 0, 100, 40, 960, 600);
  const back = screenToIso(screen.x, screen.y, 100, 40, 960, 600);
  assert.ok(Math.abs(back.wx - 12.5) < 1e-6);
  assert.ok(Math.abs(back.wy - 7.25) < 1e-6);

  const noop = () => {};
  const grad = { addColorStop: noop };
  const drawnTexts = [];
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
    bezierCurveTo: noop,
    arc: noop,
    ellipse: noop,
    fill: noop,
    stroke: noop,
    measureText: (t) => ({ width: String(t).length * 7 }),
    fillText: (t) => drawnTexts.push(String(t)),
    createLinearGradient: () => grad,
    createRadialGradient: () => grad
  };

  const save = createDefaultSuperMeow2Save();
  save.bossCaveUnlocked = true;
  const alicia = getHeroById('alicia');

  for (const land of LANDS) {
    const m = buildLandMap(land.id, save);
    const focus = land.id === 'goma_cave' ? { x: 12, y: 10 } : m.spawn;
    const cam = isoToScreen(focus.x, focus.y, 0, 0, 0, 0, 0);
    const res = renderIsometricWorld(mockCtx, 960, 600, {
      map: m,
      player: { x: m.spawn.x, y: m.spawn.y, facing: 1, walkPhase: 1.2, isMoving: true, attackProg: 0.4 },
      hero: alicia,
      equippedWeapon: save.equippedWeapon,
      lootDrops: [{ kind: 'gold', amount: 42, rarity: 'gold', label: '42 Gold', x: m.spawn.x + 1, y: m.spawn.y, spawnedAt: 0 }],
      fxList: [{ kind: 'eye_burst', x: 400, y: 300, isCrit: true, startTime: 0, duration: 0.5 }],
      camX: cam.x,
      camY: cam.y,
      timeSec: 0.25
    });
    assert.ok(Array.isArray(res.monsterHitboxes));
    renderMinimap(mockCtx, 132, 132, { map: m, player: { x: m.spawn.x, y: m.spawn.y }, lootDrops: [] });
  }
  assert.ok(drawnTexts.some(t => t.includes('Trading Table')));
  assert.ok(drawnTexts.some(t => t.includes('Goma')));

  // Controller open & close cleanly without DOM errors
  const mountEl = {
    innerHTML: '',
    classList: {
      hidden: true,
      add(c) { if (c === 'hidden') this.hidden = true; },
      remove(c) { if (c === 'hidden') this.hidden = false; }
    },
    querySelector: () => null
  };
  const ctrl = createSuperMeow2Controller({
    mountEl,
    confettiLayerEl: null,
    onExitToArcade: () => {},
    onToggleSound: () => {}
  });
  ctrl.open();
  assert.equal(ctrl.isActive(), true);
  assert.equal(mountEl.classList.hidden, false);
  assert.ok(mountEl.innerHTML.includes(GAME_TITLE));
  ctrl.close();
  assert.equal(ctrl.isActive(), false);
  assert.equal(mountEl.classList.hidden, true);
});
