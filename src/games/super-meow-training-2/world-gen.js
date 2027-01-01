import {
  BUG_TYPES_BY_ID,
  DRONE_TIERS_BY_ID,
  GOMA_BOSS,
  LANDS_BY_ID
} from './config.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function canEnterLand(landId, hero, save) {
  const land = LANDS_BY_ID[landId];
  if (!land) return { ok: false, reason: 'Unknown land.' };
  if (land.aliciaOnly && (!hero || !hero.canEnterWater)) {
    return {
      ok: false,
      reason: '🌊 Only Alicia (the white hero cat) can dive underwater into Sea Drown! Switch to Alicia at the Barn Campfire.'
    };
  }
  if (land.isBossCave && (!save || !save.bossCaveUnlocked)) {
    const killed = (save && save.goldDronesKilled) || 0;
    return {
      ok: false,
      reason: `🕳️ Goma’s Queen Cave is sealed! Defeat all ${GOMA_BOSS.requiredGoldDrones} true Gold Drones first (${killed}/${GOMA_BOSS.requiredGoldDrones}).`
    };
  }
  return { ok: true };
}

function createMonsterEntity(id, kind, def, x, y, opts = {}) {
  const paintedGold = Boolean(opts.paintedGold && kind === 'drone' && def.id !== 'gold');
  const isTrueGoldDrone = Boolean(kind === 'drone' && def.id === 'gold');
  return {
    id,
    kind, // 'drone' | 'bug' | 'boss'
    typeId: def.id,
    name: def.name,
    hp: def.hp,
    maxHp: def.hp,
    tier: def.tier || 6,
    baseDiff: def.baseDiff,
    endDiff: def.endDiff,
    xp: def.xp || 50,
    goldMin: def.goldMin || 15,
    goldMax: def.goldMax || 30,
    dropChance: def.dropChance != null ? def.dropChance : 0.8,
    color: def.color || '#F59E0B',
    light: def.light || '#FEF08A',
    dark: def.dark || '#78350F',
    accent: def.accent || '#FACC15',
    eye: def.eye || '#FFFFFF',
    visualScale: def.visualScale || 1.0,
    paintedGold,
    isTrueGoldDrone,
    // Hanna's exact rule: TRUE gold drones have NO label on top! All other drones (including painted gold!) show their real drone label!
    showLabel: isTrueGoldDrone ? false : true,
    labelText: isTrueGoldDrone ? '' : def.name,
    x,
    y,
    homeX: x,
    homeY: y,
    wanderAngle: Math.random() * Math.PI * 2,
    wanderPhase: Math.random() * 6.28,
    facing: 1,
    alive: true,
    hitFlashUntil: 0
  };
}

function createGrid(size, fill = 'ground') {
  const grid = [];
  for (let y = 0; y < size; y++) {
    const row = new Array(size).fill(fill);
    grid.push(row);
  }
  return grid;
}

export function buildLandMap(landId, save = null) {
  const land = LANDS_BY_ID[landId] || LANDS_BY_ID.barn;
  const size = land.size;
  const rng = mulberry32(hashSeed(`sm2_${landId}_v1`));
  const tiles = createGrid(size, land.isSafeZone ? 'safe_floor' : (landId === 'sea_drown' ? 'water' : 'ground'));
  const props = [];
  const portals = [];
  const monsters = [];
  const solidSet = new Set();

  const markSolid = (tx, ty) => {
    solidSet.add(`${Math.round(tx)},${Math.round(ty)}`);
  };

  let spawn = { x: Math.floor(size / 2), y: Math.floor(size / 2) };

  if (landId === 'barn') {
    spawn = { x: 10, y: 12 };
    // Border fence
    for (let i = 0; i < size; i++) {
      tiles[0][i] = 'wall';
      tiles[size - 1][i] = 'wall';
      tiles[i][0] = 'wall';
      tiles[i][size - 1] = 'wall';
    }
    // Stone path cross
    for (let i = 2; i < size - 2; i++) {
      tiles[10][i] = 'path';
      tiles[i][10] = 'path';
    }
    // Shallow shimmering pond on the east side so Alicia can test swimming right in the Barn!
    for (let y = 7; y <= 13; y++) {
      for (let x = 15; x <= 18; x++) {
        tiles[y][x] = 'water';
      }
    }
    // Barn House (northwest courtyard)
    props.push({ id: 'barn_house', kind: 'barn_house', x: 5.5, y: 5.5, label: 'The Safe Barn', interact: null });
    for (let y = 4; y <= 7; y++) {
      for (let x = 4; x <= 7; x++) markSolid(x, y);
    }

    // Trading Table (Hanna's buy & trade table!)
    props.push({ id: 'trading_table', kind: 'trading_table', x: 13.5, y: 6.5, label: '🛒 Trading Table', interact: 'trading_table' });
    markSolid(13, 6);
    markSolid(14, 6);

    // Campfire (Hero Switcher!)
    props.push({ id: 'campfire', kind: 'campfire', x: 9.5, y: 9.5, label: '🔥 Hero Campfire', interact: 'hero_switcher' });

    // Waypoint Pad (World Travel)
    props.push({ id: 'waypoint_pad', kind: 'waypoint_pad', x: 6.5, y: 13.5, label: '🌀 Waypoint Map', interact: 'world_map' });

    // Decorative hay bales & lanterns
    props.push({ id: 'hay_1', kind: 'hay_bale', x: 3.5, y: 10.5 });
    props.push({ id: 'hay_2', kind: 'hay_bale', x: 4.5, y: 15.5 });
    props.push({ id: 'brazier_1', kind: 'brazier', x: 8.5, y: 16.5 });
    props.push({ id: 'brazier_2', kind: 'brazier', x: 12.5, y: 16.5 });

    // South Gate -> Hero Fail
    portals.push({ id: 'gate_hero_fail', x: 10, y: 17.5, targetLandId: 'hero_fail', label: '⚔️ To Hero Fail' });
    // East Sea Dock -> Sea Drown (Alicia Only!)
    portals.push({ id: 'gate_sea_drown', x: 16.5, y: 10, targetLandId: 'sea_drown', label: '🌊 Sea Drown (Alicia)' });

    // North Cave Entrance -> Appears when all 10 Gold Drones are slain!
    if (save && save.bossCaveUnlocked) {
      portals.push({ id: 'gate_goma_cave', x: 10, y: 2.5, targetLandId: 'goma_cave', label: '🕳️ GOMA’S QUEEN CAVE!', isBossPortal: true });
    }

    return { land, size, tiles, props, portals, monsters, solidSet, spawn };
  }

  if (landId === 'goma_cave') {
    spawn = { x: 12, y: 19 };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dist = Math.hypot(x - 12, y - 12);
        if (dist > 10.5) tiles[y][x] = 'wall';
        else if (dist < 4.5) tiles[y][x] = 'path';
      }
    }
    // Brood egg sacs & stalagmites around perimeter
    const ringCount = 12;
    for (let i = 0; i < ringCount; i++) {
      const a = (i / ringCount) * Math.PI * 2;
      const px = 12 + Math.cos(a) * 8.2;
      const py = 12 + Math.sin(a) * 8.2;
      if (Math.hypot(px - spawn.x, py - spawn.y) < 3.2) continue;
      props.push({
        id: `egg_${i}`,
        kind: i % 2 === 0 ? 'egg_sac' : 'stalagmite',
        x: px,
        y: py
      });
      markSolid(px, py);
    }
    props.push({ id: 'cave_wp', kind: 'waypoint_pad', x: 12, y: 20.2, label: '🏚️ Back to Barn', interact: 'return_barn' });
    portals.push({ id: 'cave_exit', x: 12, y: 20.2, targetLandId: 'barn', label: '🏚️ Return to Barn' });

    // Goma, the 100-shot Queen Monster!
    monsters.push(createMonsterEntity('goma_queen_boss', 'boss', {
      id: GOMA_BOSS.id,
      name: GOMA_BOSS.name,
      hp: GOMA_BOSS.hp,
      tier: 7,
      baseDiff: GOMA_BOSS.baseDiff,
      endDiff: GOMA_BOSS.endDiff,
      xp: GOMA_BOSS.xp,
      goldMin: 500,
      goldMax: 800,
      dropChance: 1.0,
      color: '#9333EA',
      light: '#E879F9',
      dark: '#3B0764',
      accent: '#F43F5E',
      eye: '#FACC15',
      visualScale: GOMA_BOSS.visualScale
    }, 12, 10));

    return { land, size, tiles, props, portals, monsters, solidSet, spawn };
  }

  // ================= 5 BIG HUNTING LANDS (36×36) =================
  spawn = { x: 5, y: 5 };
  for (let i = 0; i < size; i++) {
    tiles[0][i] = 'wall';
    tiles[size - 1][i] = 'wall';
    tiles[i][0] = 'wall';
    tiles[i][size - 1] = 'wall';
  }

  // Winding main road across the big land
  for (let t = 3; t < size - 3; t++) {
    const wy = Math.max(3, Math.min(size - 4, Math.round(t + Math.sin(t * 0.35) * 4)));
    for (let dy = -1; dy <= 1; dy++) {
      if (tiles[wy + dy] && tiles[wy + dy][t] !== 'wall') {
        tiles[wy + dy][t] = landId === 'sea_drown' ? 'water' : 'path';
      }
    }
  }

  // Biome-specific terrain features & props
  if (landId === 'hero_fail') {
    // Winding creek (water tiles crossable ONLY by Alicia!)
    for (let x = 2; x < size - 2; x++) {
      const cy = Math.round(18 + Math.sin(x * 0.25) * 3.5);
      for (let dy = 0; dy <= 2; dy++) {
        if (tiles[cy + dy] && tiles[cy + dy][x] !== 'wall') tiles[cy + dy][x] = 'water';
      }
    }
    // Stone bridges over creek so Misty & Fang can also cross!
    [11, 24].forEach(bx => {
      for (let y = 14; y <= 24; y++) {
        if (tiles[y][bx] === 'water') {
          tiles[y][bx] = 'bridge';
          tiles[y][bx + 1] = 'bridge';
        }
      }
    });
    for (let i = 0; i < 38; i++) {
      const px = 3 + Math.floor(rng() * (size - 6));
      const py = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(px - spawn.x, py - spawn.y) < 4.5 || tiles[py][px] !== 'ground') continue;
      const kind = i % 3 === 0 ? 'hero_statue' : (i % 3 === 1 ? 'stone_arch' : 'banner_ruin');
      props.push({ id: `hf_${i}`, kind, x: px + 0.5, y: py + 0.5 });
      markSolid(px, py);
    }
  } else if (landId === 'grave_yard_dig') {
    for (let i = 0; i < 52; i++) {
      const px = 3 + Math.floor(rng() * (size - 6));
      const py = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(px - spawn.x, py - spawn.y) < 4.5 || tiles[py][px] !== 'ground') continue;
      const kind = i % 4 === 0 ? 'dug_grave' : (i % 4 === 1 ? 'tombstone' : (i % 4 === 2 ? 'iron_fence' : 'brazier'));
      props.push({ id: `gy_${i}`, kind, x: px + 0.5, y: py + 0.5 });
      if (kind !== 'dug_grave') markSolid(px, py);
    }
  } else if (landId === 'blood_spike') {
    // Glowing lava river with bone-stone bridges
    for (let x = 2; x < size - 2; x++) {
      const ly = Math.round(17 + Math.cos(x * 0.22) * 4);
      for (let dy = 0; dy <= 2; dy++) {
        if (tiles[ly + dy] && tiles[ly + dy][x] !== 'wall') tiles[ly + dy][x] = 'lava';
      }
    }
    [9, 19, 28].forEach(bx => {
      for (let y = 12; y <= 23; y++) {
        if (tiles[y][bx] === 'lava') {
          tiles[y][bx] = 'bridge';
          tiles[y][bx + 1] = 'bridge';
        }
      }
    });
    for (let i = 0; i < 46; i++) {
      const px = 3 + Math.floor(rng() * (size - 6));
      const py = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(px - spawn.x, py - spawn.y) < 4.5 || tiles[py][px] !== 'ground') continue;
      const kind = i % 3 === 0 ? 'blood_spike' : (i % 3 === 1 ? 'blood_spike_tall' : 'brazier');
      props.push({ id: `bs_${i}`, kind, x: px + 0.5, y: py + 0.5 });
      markSolid(px, py);
    }
  } else if (landId === 'ghost_hant') {
    // Spectral mist pond (Alicia shortcut!)
    for (let y = 14; y <= 21; y++) {
      for (let x = 14; x <= 21; x++) {
        if (Math.hypot(x - 17.5, y - 17.5) <= 3.6) tiles[y][x] = 'water';
      }
    }
    for (let i = 0; i < 48; i++) {
      const px = 3 + Math.floor(rng() * (size - 6));
      const py = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(px - spawn.x, py - spawn.y) < 4.5 || tiles[py][px] !== 'ground') continue;
      const kind = i % 3 === 0 ? 'haunted_tree' : (i % 3 === 1 ? 'ghost_wisp' : 'stone_arch');
      props.push({ id: `gh_${i}`, kind, x: px + 0.5, y: py + 0.5 });
      if (kind !== 'ghost_wisp') markSolid(px, py);
    }
  } else if (landId === 'sea_drown') {
    // Entire seabed is underwater ('water' tiles — Alicia only!)
    for (let i = 0; i < 54; i++) {
      const px = 3 + Math.floor(rng() * (size - 6));
      const py = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(px - spawn.x, py - spawn.y) < 4.5) continue;
      const kind = i % 4 === 0 ? 'kelp' : (i % 4 === 1 ? 'coral_reef' : (i % 4 === 2 ? 'shipwreck' : 'jellyfish'));
      props.push({ id: `sd_${i}`, kind, x: px + 0.5, y: py + 0.5 });
      if (kind === 'coral_reef' || kind === 'shipwreck') markSolid(px, py);
    }
  }

  // Return Waypoint at spawn
  props.push({ id: `${landId}_wp`, kind: 'waypoint_pad', x: spawn.x - 1.2, y: spawn.y - 1.2, label: '🌀 Waypoint', interact: 'world_map' });

  // Monster rosters per land
  const landRosters = {
    hero_fail: {
      count: 20,
      drones: ['purple', 'purple', 'purple', 'blue', 'blue', 'red'],
      bugs: ['scuttle_bug', 'scuttle_bug', 'stag_bug'],
      paintedRatio: 0.22
    },
    grave_yard_dig: {
      count: 22,
      drones: ['purple', 'blue', 'blue', 'red', 'red', 'yellow'],
      bugs: ['scuttle_bug', 'stag_bug', 'stag_bug', 'mantis_bug'],
      paintedRatio: 0.22
    },
    blood_spike: {
      count: 24,
      drones: ['blue', 'red', 'red', 'yellow', 'yellow', 'silver'],
      bugs: ['stag_bug', 'mantis_bug', 'mantis_bug'],
      paintedRatio: 0.24
    },
    ghost_hant: {
      count: 24,
      drones: ['red', 'yellow', 'yellow', 'silver', 'silver'],
      bugs: ['stag_bug', 'mantis_bug', 'mantis_bug'],
      paintedRatio: 0.24
    },
    sea_drown: {
      count: 24,
      drones: ['blue', 'red', 'yellow', 'yellow', 'silver', 'silver'],
      bugs: ['stag_bug', 'mantis_bug', 'mantis_bug'],
      paintedRatio: 0.24
    }
  };

  const roster = landRosters[landId] || landRosters.hero_fail;

  function findOpenSpot(minDistFromSpawn = 7) {
    for (let attempt = 0; attempt < 90; attempt++) {
      const tx = 3 + Math.floor(rng() * (size - 6));
      const ty = 3 + Math.floor(rng() * (size - 6));
      if (Math.hypot(tx - spawn.x, ty - spawn.y) < minDistFromSpawn) continue;
      const tile = tiles[ty][tx];
      if (tile === 'wall' || tile === 'lava') continue;
      if (landId !== 'sea_drown' && tile === 'water') continue;
      if (solidSet.has(`${tx},${ty}`)) continue;
      if (monsters.some(m => Math.hypot(m.x - (tx + 0.5), m.y - (ty + 0.5)) < 2.6)) continue;
      return { x: tx + 0.5, y: ty + 0.5 };
    }
    return { x: size - 6.5, y: size - 6.5 };
  }

  // Spawn regular drones, painted-gold impostors, and cat-sized bugs
  for (let i = 0; i < roster.count; i++) {
    const spot = findOpenSpot(7);
    const isDrone = rng() < 0.64;
    if (isDrone) {
      const tierId = roster.drones[Math.floor(rng() * roster.drones.length)];
      const def = DRONE_TIERS_BY_ID[tierId];
      const paintedGold = rng() < roster.paintedRatio;
      monsters.push(createMonsterEntity(`${landId}_m_${i}`, 'drone', def, spot.x, spot.y, { paintedGold }));
    } else {
      const bugId = roster.bugs[Math.floor(rng() * roster.bugs.length)];
      const def = BUG_TYPES_BY_ID[bugId];
      monsters.push(createMonsterEntity(`${landId}_m_${i}`, 'bug', def, spot.x, spot.y));
    }
  }

  // Spawn exact remaining TRUE Gold Drones for this land (2 per land × 5 lands = 10 total!)
  const alreadyKilledHere = (save && save.goldDronesKilledByLand && save.goldDronesKilledByLand[landId]) || 0;
  const remainingGoldHere = Math.max(0, (land.goldDroneQuota || 0) - alreadyKilledHere);
  for (let g = 0; g < remainingGoldHere; g++) {
    const spot = findOpenSpot(14);
    monsters.push(createMonsterEntity(
      `${landId}_gold_${g}`,
      'drone',
      DRONE_TIERS_BY_ID.gold,
      spot.x,
      spot.y,
      { paintedGold: false }
    ));
  }

  return { land, size, tiles, props, portals, monsters, solidSet, spawn };
}

export function isTileWalkable(map, wx, wy, hero) {
  if (!map) return false;
  const tx = Math.floor(wx);
  const ty = Math.floor(wy);
  if (tx < 1 || ty < 1 || tx >= map.size - 1 || ty >= map.size - 1) return false;
  const tile = map.tiles[ty] && map.tiles[ty][tx];
  if (!tile || tile === 'wall' || tile === 'lava') return false;
  if (tile === 'water' && (!hero || !hero.canEnterWater)) return false;
  if (map.solidSet && map.solidSet.has(`${tx},${ty}`)) return false;
  return true;
}
