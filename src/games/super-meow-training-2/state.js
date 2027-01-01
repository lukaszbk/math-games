import {
  GOMA_BOSS,
  HEROES,
  HEROES_BY_ID,
  HUNTING_LAND_IDS,
  LANDS_BY_ID,
  ORANGE_UNIQUES_BY_ID,
  RARITIES,
  WEAPON_TYPES_BY_ID,
  getHeroById,
  getHeroSkillList,
  getSkillDef
} from './config.js';
import {
  createStarterWeapon,
  createWeaponItem,
  generateMerchantStock,
  getWeaponCombatBonuses
} from './loot.js';

export const SUPER_MEOW_2_SAVE_KEY = 'super_meow_training_2_save_v1';
export const MAX_INVENTORY_SIZE = 24;
export const POTION_PRICE = 25;
export const REFRESH_STOCK_PRICE = 20;
export const MYSTERY_BOX_PRICE = 180;

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (_) {}
  return null;
}

function createZeroGoldDroneMap() {
  const map = {};
  HUNTING_LAND_IDS.forEach(id => {
    map[id] = 0;
  });
  return map;
}

function createEmptyHeroSkills() {
  const skills = {};
  HEROES.forEach(h => {
    skills[h.id] = {};
  });
  return skills;
}

export function xpForLevel(level) {
  return 100 + Math.max(0, level - 1) * 65;
}

export function createDefaultSuperMeow2Save() {
  return {
    version: 1,
    selectedHeroId: 'misty',
    currentLandId: 'barn',
    gold: 50,
    potions: 3,
    heroLevel: 1,
    xp: 0,
    xpToNext: xpForLevel(1),
    equippedWeapon: createStarterWeapon(),
    inventory: [],
    claimedUniqueIds: [],
    goldDronesKilledByLand: createZeroGoldDroneMap(),
    goldDronesKilled: 0,
    bossCaveUnlocked: false,
    discoveredLands: ['barn', 'hero_fail'],
    merchantStock: generateMerchantStock({ heroLevel: 1, claimedUniqueIds: [] }),
    heroSkills: createEmptyHeroSkills(),
    stats: {
      monstersSlain: 0,
      puzzlesSolved: 0,
      puzzlesAttempted: 0,
      goldEarned: 0,
      orangeFound: 0
    },
    gomaVictories: 0
  };
}

function sanitizeWeapon(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const wtId = WEAPON_TYPES_BY_ID[raw.weaponTypeId] ? raw.weaponTypeId : 'cat_sword';
  const rar = RARITIES[raw.rarity] ? raw.rarity : 'white';
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : `wpn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    weaponTypeId: wtId,
    name: typeof raw.name === 'string' && raw.name ? raw.name : WEAPON_TYPES_BY_ID[wtId].name,
    rarity: rar,
    uniqueId: (typeof raw.uniqueId === 'string' && ORANGE_UNIQUES_BY_ID[raw.uniqueId]) ? raw.uniqueId : null,
    powerTier: Math.max(1, Math.min(6, Math.floor(Number(raw.powerTier) || 1))),
    affixes: Array.isArray(raw.affixes) ? raw.affixes.filter(a => a && typeof a === 'object') : [],
    lore: typeof raw.lore === 'string' ? raw.lore : '',
    tradeValue: Math.max(4, Math.floor(Number(raw.tradeValue) || 12)),
    buyPrice: Math.max(10, Math.floor(Number(raw.buyPrice) || 24))
  };
}

export function normalizeSuperMeow2Save(raw) {
  const base = createDefaultSuperMeow2Save();
  if (!raw || typeof raw !== 'object') return base;

  const selectedHeroId = HEROES_BY_ID[raw.selectedHeroId] ? raw.selectedHeroId : 'misty';
  const gold = Math.max(0, Math.floor(Number(raw.gold) || 0));
  const potions = Math.max(0, Math.min(20, Math.floor(Number(raw.potions) || 0)));
  const heroLevel = Math.max(1, Math.min(50, Math.floor(Number(raw.heroLevel) || 1)));
  const xpToNext = xpForLevel(heroLevel);
  const xp = Math.max(0, Math.min(xpToNext - 1, Math.floor(Number(raw.xp) || 0)));

  const equippedWeapon = sanitizeWeapon(raw.equippedWeapon) || createStarterWeapon();
  const inventory = Array.isArray(raw.inventory)
    ? raw.inventory.map(sanitizeWeapon).filter(Boolean).slice(0, MAX_INVENTORY_SIZE)
    : [];

  const claimedSet = new Set();
  if (Array.isArray(raw.claimedUniqueIds)) {
    raw.claimedUniqueIds.forEach(id => {
      if (ORANGE_UNIQUES_BY_ID[id]) claimedSet.add(id);
    });
  }
  if (equippedWeapon.uniqueId) claimedSet.add(equippedWeapon.uniqueId);
  inventory.forEach(w => { if (w.uniqueId) claimedSet.add(w.uniqueId); });
  const claimedUniqueIds = Array.from(claimedSet);

  const goldDronesKilledByLand = createZeroGoldDroneMap();
  const rawByLand = raw.goldDronesKilledByLand && typeof raw.goldDronesKilledByLand === 'object' ? raw.goldDronesKilledByLand : {};
  let totalGoldKilled = 0;
  HUNTING_LAND_IDS.forEach(lid => {
    const quota = LANDS_BY_ID[lid].goldDroneQuota || 2;
    const val = Math.max(0, Math.min(quota, Math.floor(Number(rawByLand[lid]) || 0)));
    goldDronesKilledByLand[lid] = val;
    totalGoldKilled += val;
  });
  const goldDronesKilled = Math.min(GOMA_BOSS.requiredGoldDrones, Math.max(totalGoldKilled, Math.floor(Number(raw.goldDronesKilled) || 0)));
  const bossCaveUnlocked = Boolean(raw.bossCaveUnlocked || goldDronesKilled >= GOMA_BOSS.requiredGoldDrones);

  const discoveredSet = new Set(['barn', 'hero_fail']);
  if (Array.isArray(raw.discoveredLands)) {
    raw.discoveredLands.forEach(id => {
      if (LANDS_BY_ID[id]) discoveredSet.add(id);
    });
  }
  if (bossCaveUnlocked) discoveredSet.add('goma_cave');

  const rawLand = LANDS_BY_ID[raw.currentLandId] ? raw.currentLandId : 'barn';
  const hero = getHeroById(selectedHeroId);
  let currentLandId = rawLand;
  if (currentLandId === 'sea_drown' && !hero.canEnterWater) currentLandId = 'barn';
  if (currentLandId === 'goma_cave' && !bossCaveUnlocked) currentLandId = 'barn';

  const merchantStock = Array.isArray(raw.merchantStock) && raw.merchantStock.length > 0
    ? raw.merchantStock.map(sanitizeWeapon).filter(Boolean).slice(0, 8)
    : generateMerchantStock({ heroLevel, claimedUniqueIds });

  const heroSkills = createEmptyHeroSkills();
  const rawSkills = raw.heroSkills && typeof raw.heroSkills === 'object' ? raw.heroSkills : {};
  HEROES.forEach(h => {
    const src = rawSkills[h.id] && typeof rawSkills[h.id] === 'object' ? rawSkills[h.id] : {};
    const validIds = new Set(getHeroSkillList(h.id).map(s => s.id));
    Object.entries(src).forEach(([sid, rank]) => {
      if (validIds.has(sid)) {
        const cleanRank = Math.max(0, Math.min(3, Math.floor(Number(rank) || 0)));
        if (cleanRank > 0) heroSkills[h.id][sid] = cleanRank;
      }
    });
  });

  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  const stats = {
    monstersSlain: Math.max(0, Math.floor(Number(rawStats.monstersSlain) || 0)),
    puzzlesSolved: Math.max(0, Math.floor(Number(rawStats.puzzlesSolved) || 0)),
    puzzlesAttempted: Math.max(0, Math.floor(Number(rawStats.puzzlesAttempted) || 0)),
    goldEarned: Math.max(0, Math.floor(Number(rawStats.goldEarned) || 0)),
    orangeFound: Math.max(claimedUniqueIds.length, Math.floor(Number(rawStats.orangeFound) || 0))
  };

  return {
    version: 1,
    selectedHeroId,
    currentLandId,
    gold,
    potions,
    heroLevel,
    xp,
    xpToNext,
    equippedWeapon,
    inventory,
    claimedUniqueIds,
    goldDronesKilledByLand,
    goldDronesKilled,
    bossCaveUnlocked,
    discoveredLands: Array.from(discoveredSet),
    merchantStock,
    heroSkills,
    stats,
    gomaVictories: Math.max(0, Math.floor(Number(raw.gomaVictories) || 0))
  };
}

export function loadSuperMeow2Save(storage = getBrowserStorage()) {
  if (!storage) return createDefaultSuperMeow2Save();
  try {
    const raw = storage.getItem(SUPER_MEOW_2_SAVE_KEY);
    if (!raw) return createDefaultSuperMeow2Save();
    return normalizeSuperMeow2Save(JSON.parse(raw));
  } catch (_) {
    return createDefaultSuperMeow2Save();
  }
}

export function saveSuperMeow2Save(save, storage = getBrowserStorage()) {
  if (!storage) return;
  try {
    storage.setItem(SUPER_MEOW_2_SAVE_KEY, JSON.stringify(save));
  } catch (_) {}
}

export function getSuperMeow2Summary(save) {
  const norm = normalizeSuperMeow2Save(save);
  return {
    selectedHeroId: norm.selectedHeroId,
    heroLevel: norm.heroLevel,
    gold: norm.gold,
    goldDronesKilled: norm.goldDronesKilled,
    bossCaveUnlocked: norm.bossCaveUnlocked,
    orangeFound: norm.claimedUniqueIds.length,
    gomaVictories: norm.gomaVictories
  };
}

export function getSkillRank(save, heroId, skillId) {
  return (save && save.heroSkills && save.heroSkills[heroId] && save.heroSkills[heroId][skillId]) || 0;
}

export function getSpentSkillPoints(save, heroId) {
  const map = (save && save.heroSkills && save.heroSkills[heroId]) || {};
  return Object.values(map).reduce((sum, r) => sum + (Number(r) || 0), 0);
}

export function getAvailableSkillPoints(save, heroId) {
  return Math.max(0, (save.heroLevel || 1) - getSpentSkillPoints(save, heroId));
}

export function canUpgradeSkill(save, heroId, skillId) {
  const def = getSkillDef(heroId, skillId);
  if (!def) return { ok: false, reason: 'Unknown skill.' };
  const avail = getAvailableSkillPoints(save, heroId);
  if (avail <= 0) return { ok: false, reason: 'No skill points available! Defeat monsters to level up.' };
  const curRank = getSkillRank(save, heroId, skillId);
  if (curRank >= def.maxRank) return { ok: false, reason: 'Already at max rank!' };
  if (def.prereq) {
    const prereqRank = getSkillRank(save, heroId, def.prereq);
    if (prereqRank < 1) {
      const preDef = getSkillDef(heroId, def.prereq);
      return { ok: false, reason: `Requires ${preDef ? preDef.name : def.prereq} (Rank 1) first.` };
    }
  }
  return { ok: true };
}

export function upgradeSkill(save, heroId, skillId) {
  const check = canUpgradeSkill(save, heroId, skillId);
  if (!check.ok) return check;
  if (!save.heroSkills[heroId]) save.heroSkills[heroId] = {};
  save.heroSkills[heroId][skillId] = (save.heroSkills[heroId][skillId] || 0) + 1;
  return { ok: true, newRank: save.heroSkills[heroId][skillId] };
}

export function getHeroComputedStats(save, heroId = save.selectedHeroId) {
  const hero = getHeroById(heroId);
  const wBonuses = getWeaponCombatBonuses(save.equippedWeapon, null);

  let maxHp = hero.maxHp + (save.heroLevel - 1) * 8 + wBonuses.maxHp;
  let maxMana = hero.maxMana + (save.heroLevel - 1) * 4;
  let magicFind = wBonuses.magicFind;
  let goldMult = 1.0;
  let moveSpeed = hero.moveSpeed;
  let damageReduction = 0;

  // Passive skill bonuses
  if (heroId === 'misty') {
    const glacial = getSkillRank(save, 'misty', 'glacial_coat');
    maxHp += glacial * 15;
    damageReduction += glacial * 2;
    const magnet = getSkillRank(save, 'misty', 'treasure_magnet');
    magicFind += magnet * 0.18;
    goldMult += magnet * 0.18;
  } else if (heroId === 'fang') {
    const stone = getSkillRank(save, 'fang', 'stone_fur');
    maxHp += stone * 20;
    const spoils = getSkillRank(save, 'fang', 'golden_spoils');
    goldMult += spoils * 0.22;
    magicFind += spoils * 0.12;
  } else if (heroId === 'alicia') {
    const breath = getSkillRank(save, 'alicia', 'ocean_breath');
    moveSpeed *= (1 + breath * 0.12);
    const fortune = getSkillRank(save, 'alicia', 'starlight_fortune');
    magicFind += fortune * 0.20;
    const bless = getSkillRank(save, 'alicia', 'radiant_blessing');
    goldMult += bless * 0.15;
  }

  return { maxHp, maxMana, magicFind, goldMult, moveSpeed, damageReduction };
}

export function addHeroXp(save, xpGain) {
  const gain = Math.max(0, Math.floor(Number(xpGain) || 0));
  save.xp += gain;
  let levelsGained = 0;
  while (save.xp >= save.xpToNext && save.heroLevel < 50) {
    save.xp -= save.xpToNext;
    save.heroLevel += 1;
    save.xpToNext = xpForLevel(save.heroLevel);
    levelsGained += 1;
  }
  return { levelsGained, newLevel: save.heroLevel };
}

export function recordGoldDroneKill(save, landId) {
  if (!HUNTING_LAND_IDS.includes(landId)) return { newlyUnlockedCave: false };
  const quota = LANDS_BY_ID[landId].goldDroneQuota || 2;
  const cur = save.goldDronesKilledByLand[landId] || 0;
  if (cur < quota) {
    save.goldDronesKilledByLand[landId] = cur + 1;
  }
  const sum = HUNTING_LAND_IDS.reduce((acc, id) => acc + (save.goldDronesKilledByLand[id] || 0), 0);
  save.goldDronesKilled = Math.min(GOMA_BOSS.requiredGoldDrones, sum);
  const wasUnlocked = save.bossCaveUnlocked;
  if (save.goldDronesKilled >= GOMA_BOSS.requiredGoldDrones) {
    save.bossCaveUnlocked = true;
    if (!save.discoveredLands.includes('goma_cave')) {
      save.discoveredLands.push('goma_cave');
    }
  }
  return {
    goldDronesKilled: save.goldDronesKilled,
    newlyUnlockedCave: !wasUnlocked && save.bossCaveUnlocked
  };
}

export function addWeaponToInventory(save, weapon) {
  if (!weapon) return { ok: false, reason: 'Invalid weapon.' };
  if (weapon.uniqueId && !save.claimedUniqueIds.includes(weapon.uniqueId)) {
    save.claimedUniqueIds.push(weapon.uniqueId);
    save.stats.orangeFound = save.claimedUniqueIds.length;
  }
  if (save.inventory.length >= MAX_INVENTORY_SIZE) {
    // Auto-trade oldest white weapon or return full
    return { ok: false, reason: 'Backpack full (24/24)! Trade weapons for gold at the Barn Trading Table.' };
  }
  save.inventory.push(weapon);
  return { ok: true };
}

export function equipInventoryWeapon(save, invIndex) {
  if (invIndex < 0 || invIndex >= save.inventory.length) return { ok: false };
  const next = save.inventory.splice(invIndex, 1)[0];
  const prev = save.equippedWeapon;
  save.equippedWeapon = next;
  if (prev) save.inventory.splice(invIndex, 0, prev);
  return { ok: true, equipped: next };
}

export function tradeWeaponForGold(save, invIndex) {
  if (invIndex < 0 || invIndex >= save.inventory.length) return { ok: false, reason: 'No item selected.' };
  const item = save.inventory.splice(invIndex, 1)[0];
  const goldGained = Math.max(4, item.tradeValue || 10);
  save.gold += goldGained;
  save.stats.goldEarned += goldGained;
  return { ok: true, item, goldGained };
}

export function buyMerchantWeapon(save, stockIndex) {
  if (!Array.isArray(save.merchantStock) || stockIndex < 0 || stockIndex >= save.merchantStock.length) {
    return { ok: false, reason: 'Item not available.' };
  }
  const item = save.merchantStock[stockIndex];
  if (save.gold < item.buyPrice) {
    return { ok: false, reason: `Need ${item.buyPrice} Gold (you have ${save.gold}).` };
  }
  if (save.inventory.length >= MAX_INVENTORY_SIZE) {
    return { ok: false, reason: 'Backpack full! Trade an item for Gold first.' };
  }
  save.gold -= item.buyPrice;
  save.merchantStock.splice(stockIndex, 1);
  save.inventory.push(item);
  return { ok: true, item };
}

export function buyMysteryBox(save) {
  if (save.gold < MYSTERY_BOX_PRICE) {
    return { ok: false, reason: `Need ${MYSTERY_BOX_PRICE} Gold for a Mystery Weapon Box!` };
  }
  if (save.inventory.length >= MAX_INVENTORY_SIZE) {
    return { ok: false, reason: 'Backpack full! Trade an item for Gold first.' };
  }
  save.gold -= MYSTERY_BOX_PRICE;
  const roll = Math.random();
  const rarity = roll < 0.20 ? 'orange' : (roll < 0.72 ? 'yellow' : 'blue');
  const item = createWeaponItem({
    rarity,
    powerTier: Math.max(2, Math.min(6, Math.ceil(save.heroLevel / 2) + 1)),
    claimedUniqueIds: save.claimedUniqueIds
  });
  if (item.uniqueId && !save.claimedUniqueIds.includes(item.uniqueId)) {
    save.claimedUniqueIds.push(item.uniqueId);
    save.stats.orangeFound = save.claimedUniqueIds.length;
  }
  save.inventory.push(item);
  return { ok: true, item };
}

export function buyPotion(save) {
  if (save.gold < POTION_PRICE) return { ok: false, reason: `Need ${POTION_PRICE} Gold.` };
  if (save.potions >= 20) return { ok: false, reason: 'Potion belt full (20 max)!' };
  save.gold -= POTION_PRICE;
  save.potions += 1;
  return { ok: true };
}

export function refreshMerchantStock(save) {
  if (save.gold < REFRESH_STOCK_PRICE) return { ok: false, reason: `Need ${REFRESH_STOCK_PRICE} Gold to refresh.` };
  save.gold -= REFRESH_STOCK_PRICE;
  save.merchantStock = generateMerchantStock({
    heroLevel: save.heroLevel,
    claimedUniqueIds: save.claimedUniqueIds
  });
  return { ok: true };
}

/**
 * Full game restart after defeating Goma (or on demand), preserving Goma Victories Hall of Fame!
 */
export function restartAdventure(save, { recordVictory = false } = {}) {
  const prevWins = (save && Number(save.gomaVictories)) || 0;
  const prevHero = (save && HEROES_BY_ID[save.selectedHeroId]) ? save.selectedHeroId : 'misty';
  const fresh = createDefaultSuperMeow2Save();
  fresh.selectedHeroId = prevHero;
  fresh.gomaVictories = prevWins + (recordVictory ? 1 : 0);
  return fresh;
}
