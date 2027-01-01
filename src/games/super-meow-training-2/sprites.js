import { GOMA_BOSS, RARITIES, WEAPON_TYPES_BY_ID } from './config.js';

function drawPillRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawDiabloLabel(ctx, cx, cy, text, textColor = '#F8FAFC', borderColor = 'rgba(148,163,184,0.55)', bg = 'rgba(9,11,18,0.86)') {
  ctx.save();
  ctx.font = 'bold 12px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(text).width;
  const padX = 8;
  const boxW = tw + padX * 2;
  const boxH = 20;
  const bx = cx - boxW / 2;
  const by = cy - boxH / 2;

  ctx.fillStyle = bg;
  drawPillRect(ctx, bx, by, boxW, boxH, 5);
  ctx.fill();
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
  return { x: bx, y: by, w: boxW, h: boxH };
}

function drawHeldWeapon(ctx, weapon, attackProg, timeSec) {
  const wtId = (weapon && weapon.weaponTypeId) || 'cat_sword';
  const rar = (weapon && RARITIES[weapon.rarity]) || RARITIES.white;
  const wt = WEAPON_TYPES_BY_ID[wtId] || { color: '#E2E8F0' };

  ctx.save();
  const swingAngle = attackProg > 0 ? Math.sin(attackProg * Math.PI) * 1.35 : Math.sin(timeSec * 2.5) * 0.06;
  ctx.rotate(-0.35 + swingAngle);

  // Rarity glow behind weapon for Blue / Yellow / Orange
  if (weapon && weapon.rarity && weapon.rarity !== 'white') {
    ctx.save();
    ctx.globalAlpha = weapon.rarity === 'orange' ? 0.55 + Math.sin(timeSec * 7) * 0.2 : 0.35;
    ctx.fillStyle = rar.color;
    ctx.beginPath();
    ctx.arc(14, -4, weapon.rarity === 'orange' ? 14 : 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  switch (wtId) {
    case 'claw_blades': {
      ctx.strokeStyle = rar.id === 'white' ? '#E2E8F0' : rar.color;
      ctx.lineWidth = 2.4;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(2, i * 3);
        ctx.quadraticCurveTo(14, i * 4 - 4, 21, i * 5 - 1);
        ctx.stroke();
      }
      break;
    }
    case 'laser_wand': {
      ctx.strokeStyle = '#7C3AED';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(18, -10);
      ctx.stroke();
      ctx.fillStyle = rar.id === 'white' ? '#38BDF8' : rar.color;
      ctx.beginPath();
      ctx.arc(20, -11, 4.5 + Math.sin(timeSec * 8) * 1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'fishbone_bow': {
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(6, -2, 13, -1.2, 1.2);
      ctx.stroke();
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(11, -14);
      ctx.lineTo(11, 10);
      ctx.stroke();
      break;
    }
    case 'thunder_hammer': {
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 3);
      ctx.lineTo(17, -11);
      ctx.stroke();
      ctx.fillStyle = rar.id === 'white' ? '#94A3B8' : rar.color;
      ctx.fillRect(13, -19, 11, 12);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(13, -19, 11, 12);
      break;
    }
    case 'yarn_whip': {
      ctx.strokeStyle = rar.id === 'white' ? '#F472B6' : rar.color;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(10, -12, 18, 8, 26, -6 + Math.sin(timeSec * 10) * 4);
      ctx.stroke();
      break;
    }
    case 'shadow_daggers': {
      ctx.fillStyle = rar.id === 'white' ? '#C4B5FD' : rar.color;
      ctx.beginPath();
      ctx.moveTo(2, -2);
      ctx.lineTo(18, -8);
      ctx.lineTo(6, 3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'tide_trident': {
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.lineTo(20, -12);
      ctx.stroke();
      ctx.strokeStyle = rar.id === 'white' ? '#38BDF8' : rar.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(15, -15);
      ctx.lineTo(23, -19);
      ctx.moveTo(20, -12);
      ctx.lineTo(27, -15);
      ctx.moveTo(21, -8);
      ctx.lineTo(28, -10);
      ctx.stroke();
      break;
    }
    default: { // cat_sword
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-2, 2);
      ctx.lineTo(5, -3);
      ctx.stroke();
      ctx.fillStyle = rar.id === 'white' ? wt.color : rar.color;
      ctx.beginPath();
      ctx.moveTo(4, -5);
      ctx.lineTo(24, -17);
      ctx.lineTo(22, -10);
      ctx.lineTo(7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws Misty (blue-ish-gray), Fang (gray), or Alicia (white) in isometric 3/4 view
 * with animated stride/swim, tail swish, blinking eyes, weapon in paw, and shields.
 */
export function drawIsoCatHero(ctx, sx, sy, {
  hero,
  facing = 1,
  walkPhase = 0,
  isMoving = false,
  isSwimming = false,
  attackProg = 0,
  equippedWeapon = null,
  shieldActive = false,
  timeSec = 0,
  nameLabel = null
} = {}) {
  ctx.save();
  ctx.translate(sx, sy);

  // Ground shadow or water ripple ring
  if (isSwimming) {
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.lineWidth = 2;
    const rPulse = 18 + Math.sin(timeSec * 6) * 3;
    ctx.beginPath();
    ctx.ellipse(0, 4, rPulse, rPulse * 0.45, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(4, 8, 18, 0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 21, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Heroic subtle aura ring for Diablo II clarity
  ctx.strokeStyle = hero.cloakHex || '#F59E0B';
  ctx.globalAlpha = 0.28;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, 23, 10.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const bob = isSwimming
    ? Math.sin(timeSec * 4.5) * 4 - 4
    : (isMoving ? Math.abs(Math.sin(walkPhase)) * 4.5 : Math.sin(timeSec * 2.8) * 1.3);
  ctx.translate(0, -14 - bob);

  // Active shield dome (Ice Shard / Pearl Shield / Iron Pelt)
  if (shieldActive) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -6, 30 + Math.sin(timeSec * 6) * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.scale(facing >= 0 ? 1 : -1, 1);

  // Swishing tail
  const tailSwing = Math.sin(timeSec * (isMoving ? 10 : 4.2)) * 0.35;
  ctx.save();
  ctx.translate(-14, 2);
  ctx.rotate(-0.45 + tailSwing);
  ctx.strokeStyle = hero.coatDark;
  ctx.lineWidth = 7.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-13, -9, -9, -22);
  ctx.stroke();
  ctx.strokeStyle = hero.coatHex;
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.restore();

  // Flowing RPG cloak behind shoulders
  ctx.fillStyle = hero.cloakHex || '#3B82F6';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.quadraticCurveTo(-22, 4 + Math.sin(timeSec * 7) * 2, -16, 13);
  ctx.lineTo(4, 10);
  ctx.closePath();
  ctx.fill();

  // Animated 4 paws
  const stride = isMoving ? Math.sin(walkPhase) * 6 : 0;
  const drawLeg = (lx, ly, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 4.8, 6.2, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  drawLeg(-8 - stride * 0.6, 12, hero.coatDark);
  drawLeg(7 + stride * 0.6, 12, hero.coatDark);
  drawLeg(-4 + stride * 0.8, 13, hero.coatLight);
  drawLeg(10 - stride * 0.8, 13, hero.coatLight);

  // Torso (3/4 isometric cat body)
  const bodyGrad = ctx.createLinearGradient(-14, -10, 14, 12);
  bodyGrad.addColorStop(0, hero.coatLight);
  bodyGrad.addColorStop(0.55, hero.coatHex);
  bodyGrad.addColorStop(1, hero.coatDark);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = hero.coatDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 1, 14.5, 11.5, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Chest fluff
  ctx.fillStyle = hero.coatLight;
  ctx.beginPath();
  ctx.ellipse(7, 2, 6, 7.5, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Head
  ctx.save();
  ctx.translate(6, -15);
  // Ears
  ctx.fillStyle = hero.coatHex;
  ctx.strokeStyle = hero.coatDark;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-10, -6);
  ctx.lineTo(-12, -21);
  ctx.lineTo(-1, -11);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hero.earInnerHex;
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.lineTo(-10.5, -17);
  ctx.lineTo(-3, -11);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = hero.coatHex;
  ctx.beginPath();
  ctx.moveTo(2, -11);
  ctx.lineTo(10, -21);
  ctx.lineTo(11, -6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hero.earInnerHex;
  ctx.beginPath();
  ctx.moveTo(4, -10);
  ctx.lineTo(9, -17);
  ctx.lineTo(9.5, -8);
  ctx.closePath();
  ctx.fill();

  // Face circle
  const headGrad = ctx.createRadialGradient(-3, -4, 2, 0, 0, 14);
  headGrad.addColorStop(0, hero.coatLight);
  headGrad.addColorStop(0.7, hero.coatHex);
  headGrad.addColorStop(1, hero.coatDark);
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 12.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = hero.coatDark;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Forehead stripes for Misty & Fang
  if (hero.id !== 'alicia') {
    ctx.strokeStyle = hero.stripeHex;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-3, -11);
    ctx.lineTo(-2, -6);
    ctx.moveTo(1, -11.5);
    ctx.lineTo(1, -6.5);
    ctx.moveTo(5, -10.5);
    ctx.lineTo(4, -6);
    ctx.stroke();
  }

  // Expressive blinking eyes
  const isBlinking = Math.sin(timeSec * 0.9) > 0.97;
  if (isBlinking) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-4, -1);
    ctx.lineTo(1, -1);
    ctx.moveTo(5, -1);
    ctx.lineTo(10, -1);
    ctx.stroke();
  } else {
    [[-1.5, -1], [7.2, -1]].forEach(([ex, ey]) => {
      ctx.fillStyle = hero.eyeHex;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.1, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.ellipse(ex + 0.5, ey, 1.4, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.7, ey - 1.2, 1.0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Nose & cute heroic smirk
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.moveTo(2.2, 2.8);
  ctx.lineTo(5.2, 2.8);
  ctx.lineTo(3.7, 4.8);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0.8, 6.0);
  ctx.quadraticCurveTo(3.7, 7.8, 6.6, 5.8);
  ctx.stroke();
  ctx.restore();

  // Equipped weapon held in front paw!
  if (equippedWeapon) {
    ctx.save();
    ctx.translate(11, 2);
    drawHeldWeapon(ctx, equippedWeapon, attackProg, timeSec);
    ctx.restore();
  }

  ctx.restore(); // undo facing flip

  if (nameLabel) {
    drawDiabloLabel(ctx, 0, -44, nameLabel, '#FEF08A', 'rgba(250, 204, 21, 0.5)');
  }

  ctx.restore();
}

/**
 * Draws a hovering Drone (half the size of a cat-sized bug!) with metallic shading,
 * gyro ring, glowing central weak-spot EYE, painted-gold sheen for impostors,
 * and STRICT Hanna label rules (NO label on TRUE Gold Drones!).
 */
export function drawIsoDrone(ctx, sx, sy, {
  monster,
  timeSec = 0,
  hitFlash = false,
  isTarget = false
} = {}) {
  const hoverY = Math.sin(timeSec * 4.4 + (monster.wanderPhase || 0)) * 4.5;
  const isGoldLook = monster.isTrueGoldDrone || monster.paintedGold;
  const hullColor = isGoldLook ? '#F59E0B' : monster.color;
  const hullLight = isGoldLook ? '#FEF08A' : monster.light;
  const hullDark = isGoldLook ? '#92400E' : monster.dark;
  const r = 11.5; // Half the size of cat-sized bugs (~23px half-width)!

  ctx.save();
  ctx.translate(sx, sy);

  // Ground hover shadow
  ctx.fillStyle = 'rgba(4, 8, 18, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 12, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -18 + hoverY);

  // True Gold Drone subtle majestic sparkle halo (NO text label!)
  if (monster.isTrueGoldDrone) {
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r + 5 + Math.sin(timeSec * 6) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Thruster plasma cone underneath
  ctx.fillStyle = isGoldLook ? 'rgba(251, 191, 36, 0.55)' : 'rgba(56, 189, 248, 0.5)';
  ctx.beginPath();
  ctx.moveTo(-5, r - 2);
  ctx.lineTo(5, r - 2);
  ctx.lineTo(0, r + 8 + Math.sin(timeSec * 22) * 2.5);
  ctx.closePath();
  ctx.fill();

  // Spinning gyro ring
  ctx.save();
  ctx.rotate(Math.sin(timeSec * 3.5) * 0.25);
  ctx.strokeStyle = hullLight;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 1, r + 5.5, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Metallic spherical drone hull
  const grad = ctx.createRadialGradient(-4, -4, 1.5, 0, 0, r);
  grad.addColorStop(0, hitFlash ? '#FFFFFF' : hullLight);
  grad.addColorStop(0.6, hitFlash ? '#FCA5A5' : hullColor);
  grad.addColorStop(1, hullDark);
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cute subtle paint drip sheen on Painted Gold impostor drones!
  if (monster.paintedGold) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.72)';
    ctx.beginPath();
    ctx.arc(-5, -4, 2.2, 0, Math.PI * 2);
    ctx.arc(-5, 0, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Prominent glowing central WEAK-SPOT EYE!
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, 5.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hitFlash ? '#FFFFFF' : (isGoldLook ? '#FEF08A' : monster.eye);
  ctx.beginPath();
  ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0.8, 0, 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-1.1, -1.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Target reticle around weak-spot eye during combat!
  if (isTarget) {
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    const tr = 9.5 + Math.sin(timeSec * 8) * 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, tr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // STRICT HANNA RULE: Real Gold Drones have NO overhead label!
  // All other drones (including Painted Gold impostors!) show their REAL drone label!
  if (monster.showLabel && monster.labelText) {
    const labelColor = monster.color === '#CBD5E1' ? '#F1F5F9' : monster.light || '#F8FAFC';
    drawDiabloLabel(ctx, 0, -24, monster.labelText, labelColor, monster.color);
  }

  // Tiny HP bar only when damaged
  if (monster.hp < monster.maxHp) {
    const bw = 34;
    const pct = Math.max(0, monster.hp / monster.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(-bw / 2, -16, bw, 4);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-bw / 2, -16, bw * pct, 4);
  }

  ctx.restore();
  return { x: sx - 20, y: sy - 42, w: 40, h: 48, eyeX: sx, eyeY: sy - 18 + hoverY };
}

/**
 * Draws a cat-sized Bug monster (2× larger than drones!) with 6 articulated legs,
 * glossy segmented carapace, mandibles, and prominent glowing WEAK-SPOT EYE!
 */
export function drawIsoBug(ctx, sx, sy, {
  monster,
  timeSec = 0,
  hitFlash = false,
  isTarget = false
} = {}) {
  const scurry = Math.sin(timeSec * 9 + (monster.wanderPhase || 0));
  ctx.save();
  ctx.translate(sx, sy);

  // Ground shadow (cat-sized!)
  ctx.fillStyle = 'rgba(4, 8, 18, 0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 24, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, -10 + Math.abs(scurry) * 1.6);

  // 6 Articulated scurrying legs (3 per side)
  ctx.strokeStyle = monster.dark;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let side of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      const legKick = Math.sin(timeSec * 10 + i * 1.4 + side) * 3.5;
      ctx.beginPath();
      ctx.moveTo(side * 10, i * 4);
      ctx.lineTo(side * 20, i * 5 - 3 + legKick);
      ctx.lineTo(side * 24, i * 6 + 6 + legKick);
      ctx.stroke();
    }
  }

  // Glossy segmented chitinous body (cat-sized!)
  const bodyGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 22);
  bodyGrad.addColorStop(0, hitFlash ? '#FFFFFF' : monster.accent);
  bodyGrad.addColorStop(0.55, hitFlash ? '#FCA5A5' : monster.color);
  bodyGrad.addColorStop(1, monster.dark);
  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Carapace ridge line & wing shimmer
  ctx.strokeStyle = 'rgba(255,255,255,0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-16, -2);
  ctx.quadraticCurveTo(0, -8, 16, -2);
  ctx.stroke();

  // Distinct horns for Stag Bug / scythes for Mantis Bug
  if (monster.typeId === 'stag_bug') {
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, -10);
    ctx.quadraticCurveTo(-16, -22, -6, -24);
    ctx.moveTo(8, -10);
    ctx.quadraticCurveTo(16, -22, 6, -24);
    ctx.stroke();
  } else if (monster.typeId === 'mantis_bug') {
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-26, -15);
    ctx.lineTo(-19, -2);
    ctx.moveTo(14, -4);
    ctx.lineTo(26, -15);
    ctx.lineTo(19, -2);
    ctx.stroke();
  }

  // Prominent glowing central WEAK-SPOT EYE on brow!
  const eyeY = -4;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 8.2, 6.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hitFlash ? '#FFFFFF' : monster.eye;
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 6.2, 5.0, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 2.2, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-2.2, eyeY - 1.8, 1.6, 0, Math.PI * 2);
  ctx.fill();

  if (isTarget) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, eyeY, 12 + Math.sin(timeSec * 8) * 1.8, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (monster.showLabel && monster.labelText) {
    drawDiabloLabel(ctx, 0, -32, monster.labelText, '#FEF08A', monster.color);
  }

  if (monster.hp < monster.maxHp) {
    const bw = 44;
    const pct = Math.max(0, monster.hp / monster.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.75)';
    ctx.fillRect(-bw / 2, -22, bw, 5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-bw / 2, -22, bw * pct, 5);
  }

  ctx.restore();
  return { x: sx - 28, y: sy - 44, w: 56, h: 52, eyeX: sx, eyeY: sy - 14 };
}

/**
 * Draws Goma — the Colossal 100-Shot Queen Monster Boss!
 */
export function drawIsoGomaBoss(ctx, sx, sy, {
  boss,
  timeSec = 0,
  hitFlash = false,
  isTarget = false
} = {}) {
  const phase = GOMA_BOSS.phases.find(p => boss.hp >= p.minHp) || GOMA_BOSS.phases[GOMA_BOSS.phases.length - 1];
  const breathe = Math.sin(timeSec * 3.2) * 3.5;

  ctx.save();
  ctx.translate(sx, sy);

  // Huge shadow & phase aura ring
  ctx.fillStyle = 'rgba(4, 2, 12, 0.56)';
  ctx.beginPath();
  ctx.ellipse(0, 14, 58, 25, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = phase.color;
  ctx.globalAlpha = 0.45 + Math.sin(timeSec * 5) * 0.2;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 14, 66 + Math.sin(timeSec * 4) * 4, 29, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.translate(0, -28 + breathe);

  // Beating iridescent insect wings
  const wingFlap = Math.sin(timeSec * 14) * 0.22;
  for (let side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ctx.rotate(-0.35 + wingFlap);
    ctx.fillStyle = 'rgba(232, 121, 249, 0.26)';
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(38, -18, 34, 13, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 8 Armored arachnid/beetle legs
  ctx.strokeStyle = '#3B0764';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const ang = -0.7 + i * 0.46;
      const kick = Math.sin(timeSec * 7 + i * 1.2 + side) * 4;
      ctx.beginPath();
      ctx.moveTo(side * 24, i * 6 - 6);
      ctx.lineTo(side * (48 + Math.cos(ang) * 8), i * 8 - 14 + kick);
      ctx.lineTo(side * 58, i * 10 + 18 + kick);
      ctx.stroke();
    }
  }

  // Massive Queen carapace
  const grad = ctx.createRadialGradient(-10, -14, 6, 0, 0, 48);
  grad.addColorStop(0, hitFlash ? '#FFFFFF' : '#E879F9');
  grad.addColorStop(0.5, hitFlash ? '#FCA5A5' : '#7E22CE');
  grad.addColorStop(1, '#2E1065');
  ctx.fillStyle = grad;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 44, 31, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Royal golden jagged Queen Crown!
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -24);
  ctx.lineTo(-16, -44);
  ctx.lineTo(-7, -30);
  ctx.lineTo(0, -49);
  ctx.lineTo(7, -30);
  ctx.lineTo(16, -44);
  ctx.lineTo(22, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Giant Blazing Sovereign Weak-Spot Eye!
  const eyeY = -4;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = hitFlash ? '#FFFFFF' : phase.color;
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 13.5, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 7, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(0, eyeY, 2.8, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (isTarget) {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, eyeY, 22 + Math.sin(timeSec * 9) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Boss nameplate & 100-shot HP bar
  drawDiabloLabel(ctx, 0, -68, `👑 ${boss.name} (${boss.hp}/${boss.maxHp})`, '#FEF08A', '#F43F5E', 'rgba(30, 8, 42, 0.92)');
  const bw = 120;
  const pct = Math.max(0, boss.hp / boss.maxHp);
  ctx.fillStyle = 'rgba(0,0,0,0.82)';
  ctx.fillRect(-bw / 2, -54, bw, 7);
  ctx.fillStyle = phase.color;
  ctx.fillRect(-bw / 2, -54, bw * pct, 7);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 1;
  ctx.strokeRect(-bw / 2, -54, bw, 7);

  ctx.restore();
  return { x: sx - 58, y: sy - 92, w: 116, h: 115, eyeX: sx, eyeY: sy - 32 + breathe };
}

/**
 * Draws a dropped Gold pile or Weapon on the isometric ground with a clickable Diablo II
 * floating nameplate in exact Hanna rarity color (Gold, White, Blue, Yellow, Orange).
 */
export function drawIsoLootDrop(ctx, sx, sy, { drop, timeSec = 0 } = {}) {
  const age = Math.max(0, timeSec - (drop.spawnedAt || 0));
  const bounce = age < 0.45 ? Math.abs(Math.sin((age / 0.45) * Math.PI)) * 22 : 0;

  ctx.save();
  ctx.translate(sx, sy);

  // Ground glint
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, 3, 11, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const isGold = drop.kind === 'gold';
  const rar = isGold ? null : (RARITIES[drop.rarity] || RARITIES.white);
  const labelColor = isGold ? '#FBBF24' : rar.color;
  const borderColor = isGold ? '#D97706' : rar.border;

  // Orange Unique vertical beam of light (classic Diablo II/III legendary pillar!)
  if (!isGold && drop.rarity === 'orange') {
    const beamGrad = ctx.createLinearGradient(0, -110, 0, 0);
    beamGrad.addColorStop(0, 'rgba(251, 146, 60, 0)');
    beamGrad.addColorStop(1, 'rgba(251, 146, 60, 0.45)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(-7, -110, 14, 110);
  }

  ctx.translate(0, -bounce);

  if (isGold) {
    // Gleaming gold coin stack
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(-3 + i * 3, 1 - i * 2.2, 5.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(2, -4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Glowing weapon orb/hilt on ground
    ctx.fillStyle = rar.color;
    ctx.globalAlpha = 0.28 + Math.sin(timeSec * 6) * 0.1;
    ctx.beginPath();
    ctx.arc(0, -3, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.strokeStyle = rar.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7, 2);
    ctx.lineTo(8, -9);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(8, -9, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const labelBox = drawDiabloLabel(
    ctx,
    0,
    -24,
    drop.label,
    labelColor,
    borderColor,
    isGold ? 'rgba(34, 24, 6, 0.90)' : rar.bg
  );

  ctx.restore();
  return {
    x: sx + labelBox.x,
    y: sy - bounce + labelBox.y,
    w: labelBox.w,
    h: labelBox.h
  };
}

/**
 * Draws weapon projectiles, eye-hit bursts, skill VFX, and floating combat text.
 */
export function drawCombatFxList(ctx, fxList, timeSec) {
  for (const fx of fxList) {
    const t = Math.min(1, Math.max(0, (timeSec - fx.startTime) / fx.duration));
    if (t >= 1) continue;
    const alpha = 1 - t;

    ctx.save();
    if (fx.kind === 'projectile') {
      const cx = fx.fromX + (fx.toX - fx.fromX) * t;
      const cy = fx.fromY + (fx.toY - fx.fromY) * t - Math.sin(t * Math.PI) * (fx.arc || 14);
      if (fx.style === 'laser_beam') {
        ctx.strokeStyle = fx.color || '#C084FC';
        ctx.lineWidth = 5 * alpha + 1.5;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(fx.fromX, fx.fromY);
        ctx.lineTo(fx.toX, fx.toY);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (fx.style === 'whip_lash') {
        ctx.strokeStyle = fx.color || '#F472B6';
        ctx.lineWidth = 3.5;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(fx.fromX, fx.fromY);
        ctx.quadraticCurveTo((fx.fromX + fx.toX) / 2, (fx.fromY + fx.toY) / 2 - 36, cx, cy);
        ctx.stroke();
      } else {
        ctx.fillStyle = fx.color || '#FACC15';
        ctx.beginPath();
        ctx.arc(cx, cy, fx.style === 'hammer_slam' ? 10 : 6.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    } else if (fx.kind === 'eye_burst') {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = fx.color || '#FACC15';
      ctx.lineWidth = fx.isCrit ? 4 : 2.5;
      ctx.beginPath();
      ctx.arc(fx.x, fx.y, 8 + t * (fx.isCrit ? 46 : 26), 0, Math.PI * 2);
      ctx.stroke();
      if (fx.isCrit) {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 0.6;
          ctx.beginPath();
          ctx.moveTo(fx.x + Math.cos(a) * (10 + t * 14), fx.y + Math.sin(a) * (10 + t * 14));
          ctx.lineTo(fx.x + Math.cos(a) * (20 + t * 38), fx.y + Math.sin(a) * (20 + t * 38));
          ctx.stroke();
        }
      }
    } else if (fx.kind === 'float_text') {
      ctx.globalAlpha = Math.min(1, alpha * 1.4);
      ctx.font = fx.big ? '900 18px system-ui, sans-serif' : '800 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000000';
      ctx.fillText(fx.text, fx.x + 1.5, fx.y - t * 44 + 1.5);
      ctx.fillStyle = fx.color || '#FEF08A';
      ctx.fillText(fx.text, fx.x, fx.y - t * 44);
    }
    ctx.restore();
  }
}
