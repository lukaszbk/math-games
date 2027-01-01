import { pick, randInt } from '../../shared/math.js';
import {
  ORANGE_UNIQUES,
  RARITIES,
  WEAPON_TYPES,
  WEAPON_TYPES_BY_ID
} from './config.js';

let lootUidCounter = 1;

const MAGIC_AFFIX_POOL = [
  { id: 'keen', prefix: 'Keen', label: '+10% Eye-Crit', crit: 0.10 },
  { id: 'gilded', prefix: 'Gilded', label: '+5 Gold/Hit', goldPerHit: 5 },
  { id: 'focused', prefix: 'Focused', label: '+6 Mana/Hit', manaPerHit: 6 },
  { id: 'vital', prefix: 'Vital', label: '+15 Max HP', maxHp: 15 },
  { id: 'lucky', prefix: 'Lucky', label: '+15% Magic Find', magicFind: 0.15 },
  { id: 'swift', prefix: 'Swift', label: 'Faster Cooldowns', cdReduce: 1 }
];

const RARE_NAME_PREFIXES = [
  'Stormforged', 'Moonlit', 'Crimson', 'Starborn', 'Phantom',
  'Runic', 'Sunfire', 'Abyssal', 'Dragonbane', 'Frostbite'
];

export function createStarterWeapon() {
  return {
    id: 'starter_barn_sword',
    weaponTypeId: 'cat_sword',
    name: 'Barn Cat Sword',
    rarity: 'white',
    uniqueId: null,
    powerTier: 1,
    affixes: [],
    lore: 'A trusty wooden-hilted blade from the Barn safe zone.',
    tradeValue: 12,
    buyPrice: 24
  };
}

export function getUnclaimedOrangeUniques(claimedUniqueIds = []) {
  const claimed = new Set(Array.isArray(claimedUniqueIds) ? claimedUniqueIds : []);
  return ORANGE_UNIQUES.filter(u => !claimed.has(u.uniqueId));
}

export function rollWeaponRarity({ monsterTier = 1, magicFind = 0, claimedUniqueIds = [], allowOrange = true } = {}) {
  const mfMult = 1 + Math.max(0, Number(magicFind) || 0);
  const t = Math.max(1, Number(monsterTier) || 1);

  // Higher-tier monsters have much stronger odds of Blue, Yellow, and Orange Uniques!
  const orangeChance = allowOrange ? Math.min(0.28, (t >= 6 ? 0.22 : (t >= 5 ? 0.12 : (t >= 4 ? 0.05 : (t >= 3 ? 0.018 : 0.004)))) * mfMult) : 0;
  const yellowChance = Math.min(0.45, (t >= 6 ? 0.42 : (t >= 5 ? 0.34 : (t >= 4 ? 0.24 : (t >= 3 ? 0.14 : (t >= 2 ? 0.07 : 0.02))))) * mfMult);
  const blueChance = Math.min(0.55, (t >= 5 ? 0.38 : (t >= 3 ? 0.36 : (t >= 2 ? 0.30 : 0.22))) * mfMult);

  const r = Math.random();
  if (r < orangeChance) {
    const remaining = getUnclaimedOrangeUniques(claimedUniqueIds);
    if (remaining.length > 0) return 'orange';
    return 'yellow'; // Strictly enforce 1-of-1 uniqueness!
  }
  if (r < orangeChance + yellowChance) return 'yellow';
  if (r < orangeChance + yellowChance + blueChance) return 'blue';
  return 'white';
}

export function createWeaponItem({
  weaponTypeId = null,
  rarity = 'white',
  powerTier = 1,
  claimedUniqueIds = [],
  uniqueDef = null
} = {}) {
  let effectiveRarity = RARITIES[rarity] ? rarity : 'white';
  let chosenUnique = uniqueDef;

  if (effectiveRarity === 'orange') {
    if (!chosenUnique) {
      const unclaimed = getUnclaimedOrangeUniques(claimedUniqueIds);
      if (unclaimed.length > 0) {
        chosenUnique = pick(unclaimed);
      } else {
        effectiveRarity = 'yellow';
      }
    }
  }

  if (effectiveRarity === 'orange' && chosenUnique) {
    const wt = WEAPON_TYPES_BY_ID[chosenUnique.weaponTypeId] || WEAPON_TYPES[0];
    const rarDef = RARITIES.orange;
    const tradeValue = Math.round((wt.baseValue + 18) * rarDef.valueMult * 0.45);
    return {
      id: `wpn_${Date.now()}_${lootUidCounter++}`,
      weaponTypeId: wt.id,
      name: chosenUnique.name,
      rarity: 'orange',
      uniqueId: chosenUnique.uniqueId,
      powerTier: Math.max(4, powerTier),
      affixes: chosenUnique.affixes.map(a => Object.assign({}, a)),
      lore: chosenUnique.lore,
      tradeValue,
      buyPrice: Math.round(tradeValue * 2.4)
    };
  }

  const wt = (weaponTypeId && WEAPON_TYPES_BY_ID[weaponTypeId]) ? WEAPON_TYPES_BY_ID[weaponTypeId] : pick(WEAPON_TYPES);
  const rarDef = RARITIES[effectiveRarity];
  const tier = Math.max(1, Math.min(6, Math.round(powerTier)));

  const affixes = [];
  const pool = MAGIC_AFFIX_POOL.slice();
  for (let i = 0; i < rarDef.affixCount && pool.length > 0; i++) {
    const idx = randInt(0, pool.length - 1);
    const af = pool.splice(idx, 1)[0];
    affixes.push(Object.assign({}, af));
  }

  let name = wt.name;
  if (effectiveRarity === 'blue' && affixes[0]) {
    name = `${affixes[0].prefix} ${wt.name}`;
  } else if (effectiveRarity === 'yellow') {
    name = `${pick(RARE_NAME_PREFIXES)} ${wt.name}`;
  }

  const buyPrice = Math.round((wt.baseValue + (tier - 1) * 9) * rarDef.valueMult);
  const tradeValue = Math.max(6, Math.round(buyPrice * 0.48));

  return {
    id: `wpn_${Date.now()}_${lootUidCounter++}`,
    weaponTypeId: wt.id,
    name,
    rarity: effectiveRarity,
    uniqueId: null,
    powerTier: tier,
    affixes,
    lore: `${rarDef.desc} • ${wt.perkLabel}`,
    tradeValue,
    buyPrice
  };
}

export function rollMonsterLoot({ monster, magicFind = 0, goldBonusMult = 1.0, claimedUniqueIds = [] } = {}) {
  if (!monster) return [];
  const drops = [];
  const dropChance = monster.dropChance != null ? monster.dropChance : 0.7;

  // Always drop gold on strong monsters or high roll; sometimes drop both gold & a weapon!
  const goldChance = Math.min(1.0, dropChance + 0.15);
  if (Math.random() <= goldChance) {
    const baseGold = randInt(monster.goldMin || 10, monster.goldMax || 20);
    const paintBonus = monster.paintedGold ? 12 : 0;
    const amount = Math.max(5, Math.round((baseGold + paintBonus) * goldBonusMult));
    drops.push({
      id: `drop_${Date.now()}_${lootUidCounter++}`,
      kind: 'gold',
      amount,
      rarity: 'gold',
      label: `${amount} Gold`
    });
  }

  const weaponChance = monster.isTrueGoldDrone ? 1.0 : Math.min(0.95, dropChance * 0.72 + (magicFind * 0.12));
  if (Math.random() <= weaponChance) {
    const rarity = rollWeaponRarity({
      monsterTier: monster.tier || 1,
      magicFind,
      claimedUniqueIds
    });
    const weapon = createWeaponItem({
      rarity,
      powerTier: Math.ceil(monster.tier || 1),
      claimedUniqueIds
    });
    drops.push({
      id: `drop_${Date.now()}_${lootUidCounter++}`,
      kind: 'weapon',
      weapon,
      rarity: weapon.rarity,
      label: weapon.name
    });
  }

  // Guarantee at least 1 drop on Red+ drones or true Gold drones
  if (drops.length === 0 && (monster.tier >= 3 || monster.isTrueGoldDrone)) {
    const amount = Math.max(10, Math.round(randInt(monster.goldMin || 15, monster.goldMax || 30) * goldBonusMult));
    drops.push({
      id: `drop_${Date.now()}_${lootUidCounter++}`,
      kind: 'gold',
      amount,
      rarity: 'gold',
      label: `${amount} Gold`
    });
  }

  return drops;
}

export function generateMerchantStock({ heroLevel = 1, claimedUniqueIds = [] } = {}) {
  const tier = Math.max(1, Math.min(6, Math.ceil(heroLevel / 2)));
  const typeOrder = WEAPON_TYPES.slice().sort(() => Math.random() - 0.5).slice(0, 6);
  const rarities = ['white', 'white', 'blue', 'blue', 'yellow', 'yellow'];
  return typeOrder.map((wt, idx) => createWeaponItem({
    weaponTypeId: wt.id,
    rarity: rarities[idx],
    powerTier: tier,
    claimedUniqueIds
  }));
}

export function getWeaponCombatBonuses(weapon, monster = null) {
  const w = weapon || createStarterWeapon();
  const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || WEAPON_TYPES[0];
  const rar = RARITIES[w.rarity] || RARITIES.white;

  let critChance = (wt.baseCrit || 0.08) + (rar.critBonus || 0);
  let goldPerHit = wt.id === 'yarn_whip' ? 6 : 0;
  let manaPerHit = wt.id === 'fishbone_bow' ? 8 : 0;
  let maxHp = 0;
  let magicFind = 0;
  let cdReduce = wt.id === 'shadow_daggers' ? 1 : 0;
  let healPerHit = 0;
  let streakStep = wt.id === 'cat_sword' ? 4 : 0;

  if (monster) {
    if (wt.id === 'laser_wand' && monster.kind === 'drone') critChance += 0.25;
    if (wt.id === 'thunder_hammer' && (monster.kind === 'bug' || monster.kind === 'boss')) critChance += 0.25;
  }

  for (const af of (w.affixes || [])) {
    if (af.crit) critChance += af.crit;
    if (af.droneCrit && monster && monster.kind === 'drone') critChance += af.droneCrit;
    if (af.bugCrit && monster && (monster.kind === 'bug' || monster.kind === 'boss')) critChance += af.bugCrit;
    if (af.goldPerHit) goldPerHit += af.goldPerHit;
    if (af.manaPerHit) manaPerHit += af.manaPerHit;
    if (af.maxHp) maxHp += af.maxHp;
    if (af.magicFind) magicFind += af.magicFind;
    if (af.cdReduce) cdReduce += af.cdReduce;
    if (af.healPerHit) healPerHit += af.healPerHit;
    if (af.streakStep) streakStep = af.streakStep;
  }

  return {
    weaponType: wt,
    rarity: rar,
    critChance: Math.min(0.85, critChance),
    goldPerHit,
    manaPerHit,
    maxHp,
    magicFind,
    cdReduce,
    healPerHit,
    streakStep
  };
}
