import { HEROES } from './config.js';
import {
  drawCombatFxList,
  drawIsoBug,
  drawIsoCatHero,
  drawIsoDrone,
  drawIsoGomaBoss,
  drawIsoLootDrop
} from './sprites.js';

export const TILE_W = 84;
export const TILE_H = 42;
export const ELEV_SCALE = 18;

export function isoToScreen(wx, wy, wz = 0, camX = 0, camY = 0, viewW = 960, viewH = 600) {
  return {
    x: (wx - wy) * (TILE_W / 2) - camX + viewW / 2,
    y: (wx + wy) * (TILE_H / 2) - camY + viewH / 2 - wz * ELEV_SCALE
  };
}

export function screenToIso(sx, sy, camX = 0, camY = 0, viewW = 960, viewH = 600) {
  const dx = sx - viewW / 2 + camX;
  const dy = sy - viewH / 2 + camY;
  const halfW = TILE_W / 2;
  const halfH = TILE_H / 2;
  return {
    wx: (dx / halfW + dy / halfH) / 2,
    wy: (dy / halfH - dx / halfW) / 2
  };
}

const BIOME_PALETTES = {
  barn: {
    ground: ['#5B4631', '#654D36'],
    safe_floor: ['#6D5137', '#785A3D'],
    path: ['#8B7355', '#7E674C'],
    water: ['#0E7490', '#155E75'],
    wall: ['#3B2818', '#2E1E12'],
    bridge: ['#92400E', '#78350F'],
    lip: '#2B1D12'
  },
  hero_fail: {
    ground: ['#36532B', '#3E5E31'],
    path: ['#78716C', '#6B6560'],
    water: ['#0284C7', '#0369A1'],
    wall: ['#292524', '#1C1917'],
    bridge: ['#9A7B56', '#856947'],
    lip: '#1E2D18'
  },
  grave_yard_dig: {
    ground: ['#2A3142', '#31394D'],
    path: ['#47434B', '#3E3A42'],
    water: ['#1E3A5F', '#172E4D'],
    wall: ['#181B24', '#11131A'],
    bridge: ['#57534E', '#44403C'],
    lip: '#141824'
  },
  blood_spike: {
    ground: ['#3D1E22', '#472227'],
    path: ['#573539', '#4C2E32'],
    lava: ['#DC2626', '#EA580C'],
    wall: ['#230D10', '#180709'],
    bridge: ['#78716C', '#635D59'],
    lip: '#1E0A0C'
  },
  ghost_hant: {
    ground: ['#282042', '#30264F'],
    path: ['#483D69', '#3F355C'],
    water: ['#312E81', '#1E1B4B'],
    wall: ['#171129', '#100C1D'],
    bridge: ['#5B4F7D', '#4C416B'],
    lip: '#140E24'
  },
  sea_drown: {
    ground: ['#0D5C75', '#106A85'],
    water: ['#0B4F6C', '#0E5C7D'],
    path: ['#147A96', '#116B85'],
    wall: ['#062C3D', '#041E2B'],
    bridge: ['#155E75', '#0E7490'],
    lip: '#052736'
  },
  goma_cave: {
    ground: ['#2D1638', '#351A42'],
    path: ['#4A2459', '#3F1E4D'],
    wall: ['#17091F', '#100516'],
    lip: '#16081F'
  }
};

function drawIsoDiamondTile(ctx, sx, sy, topColor, lipColor, strokeColor = 'rgba(0,0,0,0.16)') {
  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  const lip = 6;

  // 3D beveled front edges
  ctx.fillStyle = lipColor;
  ctx.beginPath();
  ctx.moveTo(sx - hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh + lip);
  ctx.lineTo(sx - hw, sy + lip);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx, sy + hh + lip);
  ctx.lineTo(sx + hw, sy + lip);
  ctx.closePath();
  ctx.fill();

  // Top isometric diamond
  ctx.fillStyle = topColor;
  ctx.beginPath();
  ctx.moveTo(sx, sy - hh);
  ctx.lineTo(sx + hw, sy);
  ctx.lineTo(sx, sy + hh);
  ctx.lineTo(sx - hw, sy);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function drawProp(ctx, prop, sx, sy, timeSec) {
  ctx.save();
  ctx.translate(sx, sy);

  switch (prop.kind) {
    case 'barn_house': {
      // Cozy isometric wooden Barn with pitched red roof!
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 74, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      // Left wall
      ctx.fillStyle = '#991B1B';
      ctx.beginPath();
      ctx.moveTo(-64, -10);
      ctx.lineTo(0, 22);
      ctx.lineTo(0, -34);
      ctx.lineTo(-64, -64);
      ctx.closePath();
      ctx.fill();
      // Right wall
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.moveTo(64, -10);
      ctx.lineTo(0, 22);
      ctx.lineTo(0, -34);
      ctx.lineTo(64, -64);
      ctx.closePath();
      ctx.fill();
      // Glowing warm barn doorway
      ctx.fillStyle = '#FDE68A';
      ctx.beginPath();
      ctx.moveTo(-26, 9);
      ctx.lineTo(-8, 18);
      ctx.lineTo(-8, -14);
      ctx.lineTo(-26, -23);
      ctx.closePath();
      ctx.fill();
      // White X-cross barn trim
      ctx.strokeStyle = '#FEF3C7';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-26, 9);
      ctx.lineTo(-8, -14);
      ctx.moveTo(-8, 18);
      ctx.lineTo(-26, -23);
      ctx.stroke();
      // Pitched isometric roof
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.moveTo(-72, -62);
      ctx.lineTo(0, -104);
      ctx.lineTo(72, -62);
      ctx.lineTo(0, -28);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#451A03';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      break;
    }
    case 'trading_table': {
      // Ornate Barn Trading Table with weapons & gold coins on top!
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 38, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Table legs
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-26, -8, 5, 16);
      ctx.fillRect(21, -8, 5, 16);
      ctx.fillRect(-3, 2, 6, 14);
      // Isometric wooden tabletop
      ctx.fillStyle = '#92400E';
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(36, -8);
      ctx.lineTo(0, 8);
      ctx.lineTo(-36, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Displayed gleaming wares on the table (gold pile + blue/yellow blades)
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-12, -9, 5, 0, Math.PI * 2);
      ctx.arc(-7, -7, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#60A5FA';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(2, -13);
      ctx.lineTo(18, -5);
      ctx.stroke();
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-4, -3);
      ctx.lineTo(12, -14);
      ctx.stroke();
      break;
    }
    case 'campfire': {
      // Diablo II Rogue Encampment Campfire!
      ctx.fillStyle = 'rgba(251, 146, 60, 0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 34 + Math.sin(timeSec * 8) * 3, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      // Crossed logs
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(12, -4);
      ctx.moveTo(-12, -4);
      ctx.lineTo(12, 4);
      ctx.stroke();
      // Animated dancing flames
      const fH = 22 + Math.sin(timeSec * 14) * 4;
      ctx.fillStyle = '#EA580C';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.quadraticCurveTo(0, -fH - 6, 9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-5, 0);
      ctx.quadraticCurveTo(0, -fH + 4, 5, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'waypoint_pad': {
      // Glowing Diablo II stone Waypoint pad
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 17 + Math.sin(timeSec * 5) * 2, 8.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.fill();
      break;
    }
    case 'hay_bale': {
      ctx.fillStyle = '#D97706';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-12, -12, 24, 15);
      ctx.strokeRect(-12, -12, 24, 15);
      break;
    }
    case 'hero_statue': {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-12, -8, 24, 12);
      ctx.strokeRect(-12, -8, 24, 12);
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.moveTo(-8, -8);
      ctx.lineTo(-5, -38);
      ctx.lineTo(6, -34);
      ctx.lineTo(9, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'stone_arch': {
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-18, -36, 8, 38);
      ctx.fillRect(10, -36, 8, 38);
      ctx.fillRect(-22, -44, 44, 10);
      ctx.strokeRect(-22, -44, 44, 10);
      break;
    }
    case 'banner_ruin': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -34);
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(0, -33);
      ctx.lineTo(16 + Math.sin(timeSec * 5) * 2.5, -26);
      ctx.lineTo(0, -18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'dug_grave': {
      // Freshly dug rectangular cemetery grave pit + dirt mound!
      ctx.fillStyle = '#1C1410';
      ctx.strokeStyle = '#44352A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(18, -1);
      ctx.lineTo(0, 8);
      ctx.lineTo(-18, -1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#574031';
      ctx.beginPath();
      ctx.ellipse(-14, -10, 9, 5, -0.3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'tombstone': {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-9, 3);
      ctx.lineTo(-9, -18);
      ctx.arc(0, -18, 9, Math.PI, 0);
      ctx.lineTo(9, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(0, -9);
      ctx.moveTo(-4, -16);
      ctx.lineTo(4, -16);
      ctx.stroke();
      break;
    }
    case 'iron_fence': {
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2.4;
      for (let i = -12; i <= 12; i += 6) {
        ctx.beginPath();
        ctx.moveTo(i, 3);
        ctx.lineTo(i, -20);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-14, -12);
      ctx.lineTo(14, -12);
      ctx.stroke();
      break;
    }
    case 'brazier': {
      ctx.fillStyle = '#334155';
      ctx.fillRect(-5, -14, 10, 16);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(0, -18, 6 + Math.sin(timeSec * 12) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, -19, 3, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'blood_spike':
    case 'blood_spike_tall': {
      const h = prop.kind === 'blood_spike_tall' ? 54 : 36;
      ctx.fillStyle = 'rgba(0,0,0,0.44)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 16, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      const spGrad = ctx.createLinearGradient(0, -h, 0, 4);
      spGrad.addColorStop(0, '#FCA5A5');
      spGrad.addColorStop(0.35, '#DC2626');
      spGrad.addColorStop(1, '#450A0A');
      ctx.fillStyle = spGrad;
      ctx.strokeStyle = '#1C0508';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, 3);
      ctx.lineTo(0, -h);
      ctx.lineTo(12, 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'haunted_tree': {
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 18, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6D28D9';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.quadraticCurveTo(-5, -18, 0, -34);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, -22);
      ctx.lineTo(-18, -36);
      ctx.moveTo(2, -26);
      ctx.lineTo(19, -40);
      ctx.stroke();
      ctx.fillStyle = 'rgba(167, 139, 250, 0.25)';
      ctx.beginPath();
      ctx.arc(0, -38, 18, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'ghost_wisp': {
      const floatY = -22 + Math.sin(timeSec * 3.5 + prop.x) * 6;
      ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
      ctx.beginPath();
      ctx.arc(0, floatY, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E9D5FF';
      ctx.beginPath();
      ctx.arc(0, floatY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'kelp': {
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      for (let k = -1; k <= 1; k++) {
        const sway = Math.sin(timeSec * 2.8 + k + prop.x) * 6;
        ctx.beginPath();
        ctx.moveTo(k * 6, 4);
        ctx.quadraticCurveTo(k * 6 + sway, -14, k * 6 - sway * 0.5, -34);
        ctx.stroke();
      }
      break;
    }
    case 'coral_reef': {
      ctx.fillStyle = '#F43F5E';
      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(-8, -4, 9, 0, Math.PI * 2);
      ctx.arc(6, -8, 11, 0, Math.PI * 2);
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'shipwreck': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 4.5;
      for (let i = -14; i <= 14; i += 9) {
        ctx.beginPath();
        ctx.moveTo(i, 4);
        ctx.quadraticCurveTo(i + 4, -14, i - 2, -26);
        ctx.stroke();
      }
      break;
    }
    case 'jellyfish': {
      const jy = -26 + Math.sin(timeSec * 2.6 + prop.y) * 6;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.beginPath();
      ctx.arc(0, jy, 9, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.7)';
      ctx.lineWidth = 1.4;
      for (let t = -5; t <= 5; t += 5) {
        ctx.beginPath();
        ctx.moveTo(t, jy);
        ctx.lineTo(t + Math.sin(timeSec * 5 + t) * 2, jy + 13);
        ctx.stroke();
      }
      break;
    }
    case 'egg_sac': {
      const pulse = 1 + Math.sin(timeSec * 4 + prop.x) * 0.08;
      ctx.fillStyle = '#581C87';
      ctx.strokeStyle = '#E879F9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -10, 13 * pulse, 17 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'stalagmite': {
      ctx.fillStyle = '#3B0764';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-12, 4);
      ctx.lineTo(0, -34);
      ctx.lineTo(12, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    default:
      break;
  }

  // Interactive prop label
  if (prop.label) {
    ctx.font = 'bold 11px system-ui, sans-serif';
    const tw = ctx.measureText(prop.label).width;
    const bw = tw + 14;
    const bh = 20;
    const ly = prop.kind === 'barn_house' ? -114 : -38;
    ctx.fillStyle = 'rgba(9, 11, 18, 0.86)';
    ctx.fillRect(-bw / 2, ly - bh / 2, bw, bh);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.3;
    ctx.strokeRect(-bw / 2, ly - bh / 2, bw, bh);
    ctx.fillStyle = '#FEF08A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(prop.label, 0, ly);
  }

  ctx.restore();
}

function drawPortal(ctx, portal, sx, sy, timeSec) {
  ctx.save();
  ctx.translate(sx, sy);
  const color = portal.isBossPortal ? '#F43F5E' : (portal.targetLandId === 'sea_drown' ? '#06B6D4' : '#38BDF8');
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.25 + Math.sin(timeSec * 5) * 0.1;
  ctx.beginPath();
  ctx.ellipse(0, -18, 22, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.ellipse(0, -18, 17, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -18, 9 + Math.sin(timeSec * 7) * 2, 16, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (portal.label) {
    ctx.font = 'bold 12px system-ui, sans-serif';
    const tw = ctx.measureText(portal.label).width;
    const bw = tw + 16;
    ctx.fillStyle = 'rgba(10, 12, 22, 0.90)';
    ctx.fillRect(-bw / 2, -68, bw, 22);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-bw / 2, -68, bw, 22);
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(portal.label, 0, -57);
  }
  ctx.restore();
}

/**
 * Renders the full 2:1 Diablo II Isometric World with viewport tile culling,
 * painter's-algorithm depth sorting, animated sprites, and clickable hitboxes.
 */
export function renderIsometricWorld(ctx, viewW, viewH, {
  map,
  player,
  hero,
  equippedWeapon,
  lootDrops = [],
  fxList = [],
  combat = null,
  camX = 0,
  camY = 0,
  timeSec = 0
} = {}) {
  if (!map || !ctx) return { monsterHitboxes: [], lootHitboxes: [], propHitboxes: [], portalHitboxes: [] };
  const landId = map.land.id;
  const pal = BIOME_PALETTES[landId] || BIOME_PALETTES.hero_fail;

  // Atmospheric biome backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, viewH);
  bg.addColorStop(0, map.land.bgTop || '#111827');
  bg.addColorStop(1, map.land.bgBottom || '#030712');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, viewW, viewH);

  // 1. Render visible isometric tiles (viewport culled for smooth 60fps on 36x36 lands!)
  const margin = TILE_W * 1.6;
  for (let ty = 0; ty < map.size; ty++) {
    for (let tx = 0; tx < map.size; tx++) {
      const p = isoToScreen(tx + 0.5, ty + 0.5, 0, camX, camY, viewW, viewH);
      if (p.x < -margin || p.x > viewW + margin || p.y < -margin || p.y > viewH + margin) continue;

      const tile = map.tiles[ty][tx];
      const checker = (tx + ty) & 1;
      const shades = pal[tile] || pal.ground;
      const topColor = Array.isArray(shades) ? shades[checker] : shades;
      drawIsoDiamondTile(ctx, p.x, p.y, topColor, pal.lip);

      // Animated water caustics (streams & Sea Drown!)
      if (tile === 'water') {
        const wave = Math.sin(timeSec * 2.8 + tx * 0.9 + ty * 0.7) * 0.14 + 0.18;
        ctx.strokeStyle = `rgba(125, 211, 252, ${wave.toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x - 14, p.y - 2);
        ctx.quadraticCurveTo(p.x, p.y - 6 + Math.sin(timeSec * 3 + tx) * 2, p.x + 14, p.y - 2);
        ctx.stroke();
      } else if (tile === 'lava') {
        const glow = Math.sin(timeSec * 3.5 + tx + ty) * 0.25 + 0.45;
        ctx.fillStyle = `rgba(253, 224, 71, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 2. Collect all depth-sorted entities (painter's algorithm by wx + wy)
  const renderQueue = [];
  const monsterHitboxes = [];
  const lootHitboxes = [];
  const propHitboxes = [];
  const portalHitboxes = [];

  for (const prop of map.props) {
    renderQueue.push({
      depth: prop.x + prop.y,
      draw: () => {
        const p = isoToScreen(prop.x, prop.y, 0, camX, camY, viewW, viewH);
        if (p.x < -120 || p.x > viewW + 120 || p.y < -140 || p.y > viewH + 140) return;
        drawProp(ctx, prop, p.x, p.y, timeSec);
        if (prop.interact) {
          propHitboxes.push({ prop, x: p.x - 42, y: p.y - 54, w: 84, h: 66 });
        }
      }
    });
  }

  for (const portal of map.portals) {
    renderQueue.push({
      depth: portal.x + portal.y,
      draw: () => {
        const p = isoToScreen(portal.x, portal.y, 0, camX, camY, viewW, viewH);
        drawPortal(ctx, portal, p.x, p.y, timeSec);
        portalHitboxes.push({ portal, x: p.x - 36, y: p.y - 72, w: 72, h: 80 });
      }
    });
  }

  // Companion hero cats relaxing near the Barn campfire!
  if (landId === 'barn') {
    const others = HEROES.filter(h => h.id !== hero.id);
    others.forEach((other, idx) => {
      const ox = 8.0 + idx * 3.0;
      const oy = 8.2;
      renderQueue.push({
        depth: ox + oy,
        draw: () => {
          const p = isoToScreen(ox, oy, 0, camX, camY, viewW, viewH);
          drawIsoCatHero(ctx, p.x, p.y, {
            hero: other,
            facing: idx === 0 ? 1 : -1,
            timeSec,
            nameLabel: `${other.name}${other.canEnterWater ? ' 🌊' : ''}`
          });
        }
      });
    });
  }

  for (const drop of lootDrops) {
    renderQueue.push({
      depth: drop.x + drop.y - 0.1,
      draw: () => {
        const p = isoToScreen(drop.x, drop.y, 0, camX, camY, viewW, viewH);
        if (p.x < -90 || p.x > viewW + 90 || p.y < -90 || p.y > viewH + 90) return;
        const box = drawIsoLootDrop(ctx, p.x, p.y, { drop, timeSec });
        lootHitboxes.push({ drop, x: box.x, y: box.y, w: box.w, h: box.h });
      }
    });
  }

  for (const m of map.monsters) {
    if (!m.alive) continue;
    renderQueue.push({
      depth: m.x + m.y,
      draw: () => {
        const p = isoToScreen(m.x, m.y, 0, camX, camY, viewW, viewH);
        if (p.x < -100 || p.x > viewW + 100 || p.y < -120 || p.y > viewH + 100) return;
        const isTarget = Boolean(combat && combat.monster && combat.monster.id === m.id);
        const hitFlash = m.hitFlashUntil > timeSec;
        let box;
        if (m.kind === 'boss') {
          box = drawIsoGomaBoss(ctx, p.x, p.y, { boss: m, timeSec, hitFlash, isTarget });
        } else if (m.kind === 'bug') {
          box = drawIsoBug(ctx, p.x, p.y, { monster: m, timeSec, hitFlash, isTarget });
        } else {
          box = drawIsoDrone(ctx, p.x, p.y, { monster: m, timeSec, hitFlash, isTarget });
        }
        monsterHitboxes.push({ monster: m, x: box.x, y: box.y, w: box.w, h: box.h, eyeX: box.eyeX, eyeY: box.eyeY });
      }
    });
  }

  // Player Hero Cat
  const pTile = map.tiles[Math.floor(player.y)] && map.tiles[Math.floor(player.y)][Math.floor(player.x)];
  const isSwimming = pTile === 'water';
  renderQueue.push({
    depth: player.x + player.y,
    draw: () => {
      const p = isoToScreen(player.x, player.y, 0, camX, camY, viewW, viewH);
      drawIsoCatHero(ctx, p.x, p.y, {
        hero,
        facing: player.facing,
        walkPhase: player.walkPhase,
        isMoving: player.isMoving,
        isSwimming,
        attackProg: player.attackProg || 0,
        equippedWeapon,
        shieldActive: Boolean(combat && combat.shieldCharges > 0),
        timeSec
      });
    }
  });

  renderQueue.sort((a, b) => a.depth - b.depth);
  for (const item of renderQueue) item.draw();

  // 3. Weapon projectiles, eye impact rings, and floating numbers
  drawCombatFxList(ctx, fxList, timeSec);

  // 4. Underwater rising bubbles in Sea Drown
  if (landId === 'sea_drown') {
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const bx = ((i * 137 + timeSec * 14) % viewW);
      const by = viewH - ((i * 93 + timeSec * 42) % viewH);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(bx, by, 3 + (i % 4), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 5. Subtle Diablo II atmospheric vignette
  const vig = ctx.createRadialGradient(viewW / 2, viewH / 2, Math.min(viewW, viewH) * 0.34, viewW / 2, viewH / 2, Math.max(viewW, viewH) * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, viewW, viewH);

  return { monsterHitboxes, lootHitboxes, propHitboxes, portalHitboxes };
}

/**
 * Renders the translucent isometric Diablo II corner Minimap.
 */
export function renderMinimap(ctx, width, height, { map, player, lootDrops = [] } = {}) {
  if (!ctx || !map) return;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(9, 11, 18, 0.78)';
  ctx.fillRect(0, 0, width, height);

  const scale = (Math.min(width, height) - 16) / map.size;
  const ox = (width - map.size * scale) / 2;
  const oy = (height - map.size * scale) / 2;

  for (let y = 0; y < map.size; y++) {
    for (let x = 0; x < map.size; x++) {
      const t = map.tiles[y][x];
      if (t === 'wall') continue;
      ctx.fillStyle = t === 'water'
        ? '#0284C7'
        : (t === 'lava' ? '#DC2626' : (t === 'path' || t === 'bridge' ? '#94A3B8' : '#334155'));
      ctx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
    }
  }

  for (const m of map.monsters) {
    if (!m.alive) continue;
    ctx.fillStyle = m.kind === 'boss' ? '#F43F5E' : (m.isTrueGoldDrone ? '#FACC15' : '#EF4444');
    ctx.beginPath();
    ctx.arc(ox + m.x * scale, oy + m.y * scale, m.kind === 'boss' ? 4 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const d of lootDrops) {
    ctx.fillStyle = d.rarity === 'orange' ? '#FB923C' : '#FDE047';
    ctx.fillRect(ox + d.x * scale - 1.5, oy + d.y * scale - 1.5, 3, 3);
  }

  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(ox + player.x * scale, oy + player.y * scale, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  ctx.stroke();
}
