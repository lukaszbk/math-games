import { WAR_RULES } from './config.js';

export const BARN_WORLD = {
  width: 1040,
  height: 660,
  bounds: { minX: 70, maxX: 970, minY: 120, maxY: 600 },
  stageRect: { x: 140, y: 80, width: 760, height: 225 },
  bloodCircle: { x: 350, y: 195, radius: 66, grade: 1, label: 'Blood Circle', sub: '1st Grade (+ / −)' },
  fireCircle: { x: 690, y: 195, radius: 66, grade: 3, label: 'Fire Circle', sub: '3rd Grade (×)' },
  prizesSpot: { x: 165, y: 455, radius: 54, label: 'Big Prizes & Photos' },
  warDoor: { x: 520, y: 585, width: 220, height: 64, label: 'JOIN WAR!' },
  spawn: { x: 520, y: 430 }
};

export const WAR_WORLD = {
  width: 2400,
  height: 2800,
  barnCenter: { x: 1200, y: 2490 },
  barnSafeRadius: WAR_RULES.barnSafeRadius, // 245px - monsters NEVER cross inside!
  barnDoor: { x: 1200, y: 2510, radius: 72 },
  leftZone: {
    id: 'grade1',
    minX: 110,
    maxX: 880,
    minY: 1960,
    maxY: 2660,
    label: '1st Grade Battlefield (1+1 to 10+10)'
  },
  rightZone: {
    id: 'grade3',
    minX: 1520,
    maxX: 2290,
    minY: 1960,
    maxY: 2660,
    label: '3rd Grade Battlefield (1×1 to 12×12)'
  },
  hall: {
    minX: 985,
    maxX: 1415,
    startY: 2220,
    endY: 365,
    lengthPx: 1855
  },
  palace: {
    minX: 900,
    maxX: 1500,
    minY: 70,
    maxY: 365,
    queenX: 1200,
    queenY: 195,
    queenRadius: 72
  },
  spawn: { x: 1200, y: 2350 }
};

export function createHallObstacles() {
  // 18 distinct obstacles spanning the really long 1,855px hallway from y=2140 up to y=430!
  return [
    { id: 'obs_01', kind: 'slime', x: 1100, y: 2130, w: 120, h: 42 },
    { id: 'obs_02', kind: 'spikes', x: 1200, y: 2040, w: 280, h: 32, period: 2.8, phase: 0.0 },
    { id: 'obs_03', kind: 'boulder', x: 1060, y: 1945, r: 24, minX: 1025, maxX: 1375, speed: 150, dir: 1 },
    { id: 'obs_04', kind: 'pillar', x: 1110, y: 1850, w: 135, h: 38, minX: 1000, maxX: 1265, speed: 95, dir: 1 },
    { id: 'obs_05', kind: 'laser', x: 1200, y: 1755, w: 390, h: 18, period: 2.6, phase: 1.1 },
    { id: 'obs_06', kind: 'slime', x: 1280, y: 1665, w: 150, h: 44 },
    { id: 'obs_07', kind: 'boulder', x: 1340, y: 1570, r: 25, minX: 1025, maxX: 1375, speed: 185, dir: -1 },
    { id: 'obs_08', kind: 'spikes', x: 1200, y: 1475, w: 340, h: 32, period: 2.5, phase: 0.7 },
    { id: 'obs_09', kind: 'pillar', x: 1255, y: 1380, w: 140, h: 38, minX: 1000, maxX: 1260, speed: 125, dir: -1 },
    { id: 'obs_10', kind: 'laser', x: 1200, y: 1285, w: 390, h: 18, period: 2.4, phase: 0.2 },
    { id: 'obs_11', kind: 'slime', x: 1095, y: 1190, w: 165, h: 44 },
    { id: 'obs_12', kind: 'boulder', x: 1045, y: 1095, r: 26, minX: 1025, maxX: 1375, speed: 210, dir: 1 },
    { id: 'obs_13', kind: 'spikes', x: 1200, y: 1000, w: 350, h: 32, period: 2.3, phase: 1.5 },
    { id: 'obs_14', kind: 'pillar', x: 1060, y: 905, w: 145, h: 38, minX: 1000, maxX: 1255, speed: 140, dir: 1 },
    { id: 'obs_15', kind: 'laser', x: 1200, y: 810, w: 390, h: 18, period: 2.2, phase: 0.9 },
    { id: 'obs_16', kind: 'boulder', x: 1345, y: 715, r: 26, minX: 1025, maxX: 1375, speed: 225, dir: -1 },
    { id: 'obs_17', kind: 'slime', x: 1210, y: 615, w: 220, h: 46 },
    { id: 'obs_18', kind: 'spikes', x: 1200, y: 500, w: 370, h: 34, period: 2.1, phase: 0.4 }
  ];
}

const GRADE1_MONSTER_TYPES = [
  { kind: 'slime_goblin', name: 'Slime Gobbler', color: '#4ADE80', accent: '#166534' },
  { kind: 'shadow_bat', name: 'Night Flutter', color: '#A78BFA', accent: '#4C1D95' },
  { kind: 'moss_imp', name: 'Bramble Imp', color: '#34D399', accent: '#065F46' }
];

const GRADE3_MONSTER_TYPES = [
  { kind: 'ember_fiend', name: 'Ember Fiend', color: '#FB923C', accent: '#9A3412' },
  { kind: 'storm_beast', name: 'Storm Beast', color: '#38BDF8', accent: '#075985' },
  { kind: 'dark_knight', name: 'Shadow Knight', color: '#F43F5E', accent: '#881337' }
];

const GUARD_MONSTER_TYPES = [
  { kind: 'palace_guard', name: 'Palace Sentinel', color: '#C084FC', accent: '#581C87' }
];

/**
 * Ensures every war monster stays strictly outside the Barn Safe Zone!
 */
export function enforceMonsterBarnBuffer(monster) {
  const bx = WAR_WORLD.barnCenter.x;
  const by = WAR_WORLD.barnCenter.y;
  const minSafeDist = WAR_WORLD.barnSafeRadius + 70; // 315px buffer so monsters never get close to the barn
  const dx = monster.x - bx;
  const dy = monster.y - by;
  const dist = Math.hypot(dx, dy);
  if (dist < minSafeDist) {
    const angle = dist > 0.001 ? Math.atan2(dy, dx) : (monster.zone === 'grade1' ? Math.PI : 0);
    monster.x = bx + Math.cos(angle) * minSafeDist;
    monster.y = by + Math.sin(angle) * minSafeDist;
    monster.vx = -monster.vx;
    monster.vy = -monster.vy;
  }
  if (monster.zone === 'grade1') {
    if (monster.x > WAR_WORLD.leftZone.maxX) {
      monster.x = WAR_WORLD.leftZone.maxX;
      monster.vx = -Math.abs(monster.vx);
    }
    if (monster.x < WAR_WORLD.leftZone.minX) {
      monster.x = WAR_WORLD.leftZone.minX;
      monster.vx = Math.abs(monster.vx);
    }
    if (monster.y < WAR_WORLD.leftZone.minY) {
      monster.y = WAR_WORLD.leftZone.minY;
      monster.vy = Math.abs(monster.vy);
    }
    if (monster.y > WAR_WORLD.leftZone.maxY) {
      monster.y = WAR_WORLD.leftZone.maxY;
      monster.vy = -Math.abs(monster.vy);
    }
  } else if (monster.zone === 'grade3') {
    if (monster.x < WAR_WORLD.rightZone.minX) {
      monster.x = WAR_WORLD.rightZone.minX;
      monster.vx = Math.abs(monster.vx);
    }
    if (monster.x > WAR_WORLD.rightZone.maxX) {
      monster.x = WAR_WORLD.rightZone.maxX;
      monster.vx = -Math.abs(monster.vx);
    }
    if (monster.y < WAR_WORLD.rightZone.minY) {
      monster.y = WAR_WORLD.rightZone.minY;
      monster.vy = Math.abs(monster.vy);
    }
    if (monster.y > WAR_WORLD.rightZone.maxY) {
      monster.y = WAR_WORLD.rightZone.maxY;
      monster.vy = -Math.abs(monster.vy);
    }
  }
  return monster;
}

export function createInitialWarMonsters() {
  const monsters = [];
  let seq = 1;

  // 7 monsters on the LEFT (1st Grade Addition 1+1..10+10)
  const leftSpots = [
    [760, 2240],
    [620, 2460],
    [480, 2180],
    [350, 2380],
    [220, 2120],
    [540, 2580],
    [280, 2560]
  ];
  leftSpots.forEach(([x, y], i) => {
    const spec = GRADE1_MONSTER_TYPES[i % GRADE1_MONSTER_TYPES.length];
    const m = {
      id: `m_g1_${seq++}`,
      zone: 'grade1',
      grade: 1,
      kind: spec.kind,
      name: spec.name,
      color: spec.color,
      accent: spec.accent,
      x,
      y,
      radius: 34,
      vx: (i % 2 === 0 ? 1 : -1) * (24 + (i % 3) * 9),
      vy: (i % 3 === 0 ? 1 : -1) * (18 + (i % 2) * 10),
      alive: true,
      respawnAt: 0,
      bobPhase: i * 1.1
    };
    enforceMonsterBarnBuffer(m);
    monsters.push(m);
  });

  // 7 monsters on the RIGHT (3rd Grade Multiplication 1x1..12x12)
  const rightSpots = [
    [1640, 2240],
    [1780, 2460],
    [1920, 2180],
    [2050, 2380],
    [2180, 2120],
    [1860, 2580],
    [2120, 2560]
  ];
  rightSpots.forEach(([x, y], i) => {
    const spec = GRADE3_MONSTER_TYPES[i % GRADE3_MONSTER_TYPES.length];
    const m = {
      id: `m_g3_${seq++}`,
      zone: 'grade3',
      grade: 3,
      kind: spec.kind,
      name: spec.name,
      color: spec.color,
      accent: spec.accent,
      x,
      y,
      radius: 34,
      vx: (i % 2 === 0 ? -1 : 1) * (26 + (i % 3) * 10),
      vy: (i % 3 === 0 ? -1 : 1) * (20 + (i % 2) * 10),
      alive: true,
      respawnAt: 0,
      bobPhase: i * 0.9 + 0.5
    };
    enforceMonsterBarnBuffer(m);
    monsters.push(m);
  });

  // 4 Palace Guards spaced along the long hallway (2 x 1st-grade left alcoves, 2 x 3rd-grade right alcoves)
  const hallGuards = [
    { x: 1030, y: 1700, grade: 1 },
    { x: 1370, y: 1330, grade: 3 },
    { x: 1030, y: 955, grade: 1 },
    { x: 1370, y: 560, grade: 3 }
  ];
  hallGuards.forEach((g, i) => {
    const spec = GUARD_MONSTER_TYPES[0];
    monsters.push({
      id: `m_hall_${seq++}`,
      zone: 'hall',
      grade: g.grade,
      kind: spec.kind,
      name: g.grade === 1 ? '1st-Grade Guard' : '3rd-Grade Guard',
      color: g.grade === 1 ? '#60A5FA' : spec.color,
      accent: spec.accent,
      x: g.x,
      y: g.y,
      radius: 32,
      vx: 0,
      vy: 0,
      alive: true,
      respawnAt: 0,
      bobPhase: i * 1.4
    });
  });

  return monsters;
}

export function clampWarPlayerPosition(x, y) {
  // Player can move freely in lower battlefield (y >= 1910), inside the long central hall (985..1415, y 355..2240),
  // or inside the Queen's Palace throne room (900..1500, y 95..380).
  const clampedY = Math.max(95, Math.min(2690, y));

  if (clampedY >= 1910) {
    return {
      x: Math.max(70, Math.min(2330, x)),
      y: clampedY
    };
  }
  if (clampedY <= 365) {
    return {
      x: Math.max(WAR_WORLD.palace.minX + 36, Math.min(WAR_WORLD.palace.maxX - 36, x)),
      y: clampedY
    };
  }
  return {
    x: Math.max(WAR_WORLD.hall.minX + 28, Math.min(WAR_WORLD.hall.maxX - 28, x)),
    y: clampedY
  };
}

export function clampBarnPlayerPosition(x, y) {
  return {
    x: Math.max(BARN_WORLD.bounds.minX, Math.min(BARN_WORLD.bounds.maxX, x)),
    y: Math.max(BARN_WORLD.bounds.minY, Math.min(BARN_WORLD.bounds.maxY, y))
  };
}

export function isObstacleDangerousAt(obs, timeSec) {
  if (obs.kind === 'spikes') {
    const cycle = ((timeSec + (obs.phase || 0)) % obs.period) / obs.period;
    return cycle < 0.52;
  }
  if (obs.kind === 'laser') {
    const cycle = ((timeSec + (obs.phase || 0)) % obs.period) / obs.period;
    return cycle < 0.48;
  }
  return true;
}

export function updateHallObstacles(obstacles, dt) {
  for (const obs of obstacles) {
    if (obs.kind === 'boulder') {
      obs.x += obs.dir * obs.speed * dt;
      if (obs.x >= obs.maxX) {
        obs.x = obs.maxX;
        obs.dir = -1;
      } else if (obs.x <= obs.minX) {
        obs.x = obs.minX;
        obs.dir = 1;
      }
    } else if (obs.kind === 'pillar') {
      obs.x += obs.dir * obs.speed * dt;
      if (obs.x >= obs.maxX) {
        obs.x = obs.maxX;
        obs.dir = -1;
      } else if (obs.x <= obs.minX) {
        obs.x = obs.minX;
        obs.dir = 1;
      }
    }
  }
}

export function checkPlayerObstacleHit(player, obstacles, timeSec) {
  // Jumping cleanly clears all obstacles!
  if (player.z > 22) return null;

  const px = player.x;
  const py = player.y;
  const pr = 20;

  for (const obs of obstacles) {
    if (!isObstacleDangerousAt(obs, timeSec)) continue;

    if (obs.kind === 'boulder') {
      if (Math.hypot(px - obs.x, py - obs.y) < obs.r + pr - 4) {
        return obs;
      }
    } else {
      const halfW = obs.w / 2;
      const halfH = obs.h / 2;
      if (
        px + pr > obs.x - halfW + 4 &&
        px - pr < obs.x + halfW - 4 &&
        py + pr > obs.y - halfH + 4 &&
        py - pr < obs.y + halfH - 4
      ) {
        return obs;
      }
    }
  }
  return null;
}

export function findMonsterAtPoint(monsters, worldX, worldY, extraPadding = 16) {
  for (let i = monsters.length - 1; i >= 0; i--) {
    const m = monsters[i];
    if (!m.alive) continue;
    const dist = Math.hypot(worldX - m.x, worldY - m.y);
    if (dist <= m.radius + extraPadding) {
      return m;
    }
  }
  return null;
}

export function isPointOnQueenMonster(worldX, worldY, extraPadding = 22) {
  return Math.hypot(worldX - WAR_WORLD.palace.queenX, worldY - WAR_WORLD.palace.queenY) <= WAR_WORLD.palace.queenRadius + extraPadding;
}

export function getHallProgressMeters(playerY) {
  const totalDist = WAR_WORLD.hall.startY - WAR_WORLD.palace.queenY;
  const remaining = Math.max(0, playerY - WAR_WORLD.palace.queenY);
  const meters = Math.round((remaining / totalDist) * 500);
  return meters;
}
