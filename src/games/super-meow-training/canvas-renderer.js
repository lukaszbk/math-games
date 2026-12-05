import { BARN_WORLD, WAR_WORLD, isObstacleDangerousAt } from './world-map.js';

function drawRoundedRect(ctx, x, y, w, h, r) {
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

/**
 * Draws Misty (grayish blue), Fang (gray tabby), or Alicia (white) with
 * expressive walk/run/jump animation and optional Mirror Force crystal shield.
 */
export function drawCatHero(ctx, player, catProfile, timeSec, mirrorShieldActive = false) {
  const { x, y, z, facing, moving, speedMode, invulnUntil } = player;
  const isJumping = z > 2;
  const blinkHurt = invulnUntil > timeSec && Math.floor(timeSec * 16) % 2 === 0;

  ctx.save();
  ctx.translate(x, y);

  // Ground shadow shrinks as cat jumps higher
  const shadowScale = Math.max(0.42, 1 - z / 130);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 25 * shadowScale, 10 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dust trail when running
  if (moving && speedMode === 'run' && !isJumping) {
    for (let i = 0; i < 3; i++) {
      const puffPhase = ((timeSec * 8 + i * 0.33) % 1);
      const px = -facing * (20 + puffPhase * 28);
      const py = 14 - puffPhase * 10;
      ctx.fillStyle = `rgba(254, 243, 199, ${(1 - puffPhase) * 0.65})`;
      ctx.beginPath();
      ctx.arc(px, py, 5 + puffPhase * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lift by jump altitude z + gentle walking bob
  const strideFreq = speedMode === 'run' ? 16 : 9;
  const walkBob = moving && !isJumping ? Math.abs(Math.sin(timeSec * strideFreq)) * (speedMode === 'run' ? 6 : 3.5) : 0;
  ctx.translate(0, -z - walkBob);

  if (blinkHurt) {
    ctx.globalAlpha = 0.52;
  }

  // Mirror Force shimmering octagonal barrier
  if (mirrorShieldActive) {
    ctx.save();
    ctx.rotate(timeSec * 0.8);
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 3.5;
    ctx.fillStyle = 'rgba(192, 132, 252, 0.20)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rr = 44 + Math.sin(timeSec * 6 + i) * 2.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr - 10);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr - 10);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Flip horizontally according to facing direction
  ctx.save();
  ctx.scale(facing >= 0 ? 1 : -1, 1);

  // Tail swishing behind
  const tailWag = Math.sin(timeSec * (moving ? 10 : 4)) * 0.35;
  ctx.save();
  ctx.translate(-18, -2);
  ctx.rotate(-0.4 + tailWag);
  ctx.strokeStyle = catProfile.coatDark;
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-16, -12, -12, -28);
  ctx.stroke();
  ctx.strokeStyle = catProfile.coatHex;
  ctx.lineWidth = 7;
  ctx.stroke();
  // Tail stripes for Misty & Fang
  if (catProfile.id !== 'alicia') {
    ctx.strokeStyle = catProfile.stripeHex;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(-14, -13);
    ctx.moveTo(-12, -19);
    ctx.lineTo(-17, -21);
    ctx.stroke();
  }
  ctx.restore();

  // Legs (animated stride or tucked jump)
  const legSwing = moving && !isJumping ? Math.sin(timeSec * strideFreq) * (speedMode === 'run' ? 9 : 5) : 0;
  const drawPaw = (px, py) => {
    ctx.fillStyle = catProfile.coatDark;
    ctx.beginPath();
    ctx.ellipse(px, py, 6.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = catProfile.coatLight;
    ctx.beginPath();
    ctx.ellipse(px + 1, py - 1, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  if (isJumping) {
    drawPaw(-14, 10);
    drawPaw(14, 6);
  } else {
    drawPaw(-11 - legSwing * 0.7, 13);
    drawPaw(10 + legSwing * 0.7, 13);
  }

  // Body
  ctx.fillStyle = catProfile.coatHex;
  ctx.strokeStyle = catProfile.coatDark;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -1, 21, 16, isJumping ? -0.18 : 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft chest fluff
  ctx.fillStyle = catProfile.coatLight;
  ctx.beginPath();
  ctx.ellipse(8, 1, 10, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Fang's tabby back stripes
  if (catProfile.id === 'fang') {
    ctx.strokeStyle = catProfile.stripeHex;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-9, -14);
    ctx.lineTo(-6, -4);
    ctx.moveTo(-2, -16);
    ctx.lineTo(0, -5);
    ctx.stroke();
  }

  // Head
  ctx.save();
  ctx.translate(6, -21);
  // Ears
  const drawEar = (ex, tilt) => {
    ctx.save();
    ctx.translate(ex, -10);
    ctx.rotate(tilt);
    ctx.fillStyle = catProfile.coatHex;
    ctx.strokeStyle = catProfile.coatDark;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-7, 4);
    ctx.lineTo(0, -12);
    ctx.lineTo(7, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = catProfile.earInnerHex;
    ctx.beginPath();
    ctx.moveTo(-3.5, 2);
    ctx.lineTo(0, -6);
    ctx.lineTo(3.5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawEar(-8, -0.22);
  drawEar(8, 0.22);

  // Head circle
  ctx.fillStyle = catProfile.coatHex;
  ctx.strokeStyle = catProfile.coatDark;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, 16.5, 14.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Forehead tabby mark for Fang & Misty
  if (catProfile.id !== 'alicia') {
    ctx.strokeStyle = catProfile.stripeHex;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-4, -10);
    ctx.lineTo(-2, -6);
    ctx.moveTo(0, -11);
    ctx.lineTo(0, -6);
    ctx.moveTo(4, -10);
    ctx.lineTo(2, -6);
    ctx.stroke();
  }

  // Eyes
  const drawEye = (ex) => {
    ctx.fillStyle = catProfile.eyeHex;
    ctx.beginPath();
    ctx.ellipse(ex, -1, 3.8, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(ex + 0.7, -1, 1.8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(ex - 0.8, -2.5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  };
  drawEye(-4.5);
  drawEye(6.5);

  // Cute pink nose & smile
  ctx.fillStyle = '#F472B6';
  ctx.beginPath();
  ctx.moveTo(-0.5, 3);
  ctx.lineTo(3.5, 3);
  ctx.lineTo(1.5, 5.8);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-1, 6.2, 2.5, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(4, 6.2, 2.5, 0.1, Math.PI - 0.1);
  ctx.stroke();

  // Whiskers
  ctx.strokeStyle = catProfile.id === 'alicia' ? '#94A3B8' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(10, 3);
  ctx.lineTo(21, 1);
  ctx.moveTo(10, 5.5);
  ctx.lineTo(21, 6.5);
  ctx.moveTo(-9, 3);
  ctx.lineTo(-19, 1.5);
  ctx.moveTo(-9, 5.5);
  ctx.lineTo(-19, 6.5);
  ctx.stroke();

  ctx.restore(); // head
  ctx.restore(); // facing

  // Floating name pill above cat
  ctx.font = '800 12px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  const labelW = ctx.measureText(catProfile.name).width + 18;
  drawRoundedRect(ctx, -labelW / 2, -62, labelW, 20, 10);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(catProfile.name, 0, -48);

  ctx.restore();
}

export function renderBarnScene(ctx, width, height, { player, catProfile, timeSec, ripples, saveProgress }) {
  ctx.clearRect(0, 0, width, height);

  // Fit BARN_WORLD cleanly inside viewport while preserving aspect ratio
  const scale = Math.min(width / BARN_WORLD.width, height / BARN_WORLD.height);
  const offsetX = (width - BARN_WORLD.width * scale) / 2;
  const offsetY = (height - BARN_WORLD.height * scale) / 2;

  // Warm outer wooden backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#3F1D14');
  bgGrad.addColorStop(1, '#26110B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);

  // Barn Interior Wood Plank Floor
  const floorGrad = ctx.createLinearGradient(0, 80, 0, BARN_WORLD.height);
  floorGrad.addColorStop(0, '#7C3F1E');
  floorGrad.addColorStop(0.5, '#A15B2E');
  floorGrad.addColorStop(1, '#854621');
  ctx.fillStyle = floorGrad;
  ctx.fillRect(24, 24, BARN_WORLD.width - 48, BARN_WORLD.height - 48);

  // Wood plank lines
  ctx.strokeStyle = 'rgba(67, 29, 10, 0.35)';
  ctx.lineWidth = 2;
  for (let py = 100; py < BARN_WORLD.height - 24; py += 44) {
    ctx.beginPath();
    ctx.moveTo(24, py);
    ctx.lineTo(BARN_WORLD.width - 24, py);
    ctx.stroke();
  }

  // Barn Red Timber Walls
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(0, 0, BARN_WORLD.width, 82);
  ctx.fillRect(0, 0, 34, BARN_WORLD.height);
  ctx.fillRect(BARN_WORLD.width - 34, 0, 34, BARN_WORLD.height);
  ctx.fillRect(0, BARN_WORLD.height - 26, BARN_WORLD.width, 26);

  // Barn Roof Rafters & Hanging Warm Lanterns
  ctx.fillStyle = '#451A03';
  ctx.fillRect(0, 0, BARN_WORLD.width, 18);
  [180, 520, 860].forEach((lx, i) => {
    const glow = 0.28 + Math.sin(timeSec * 3 + i) * 0.06;
    const lg = ctx.createRadialGradient(lx, 46, 4, lx, 46, 75);
    lg.addColorStop(0, `rgba(253, 224, 71, ${glow + 0.35})`);
    lg.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(lx, 46, 75, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(lx, 44, 10, 0, Math.PI * 2);
    ctx.fill();
  });

  // Top Barn Banner
  drawRoundedRect(ctx, 270, 14, 500, 44, 14);
  ctx.fillStyle = '#FEF3C7';
  ctx.fill();
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#7C2D12';
  ctx.font = '900 18px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🐾 SUPER MEOW TRIANING BARN STAGE 🐾', 520, 42);

  // Decorative Hay Bales on corners
  const drawHayBale = (hx, hy) => {
    drawRoundedRect(ctx, hx, hy, 88, 56, 10);
    ctx.fillStyle = '#EAB308';
    ctx.fill();
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(hx + 24, hy);
    ctx.lineTo(hx + 24, hy + 56);
    ctx.moveTo(hx + 64, hy);
    ctx.lineTo(hx + 64, hy + 56);
    ctx.stroke();
  };
  drawHayBale(46, 120);
  drawHayBale(906, 120);
  drawHayBale(906, 480);

  // ================= STAGE AT THE END OF THE BARN =================
  const st = BARN_WORLD.stageRect;
  // Stage shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, st.x - 6, st.y + 12, st.width + 12, st.height + 12, 18);
  ctx.fill();

  // Stage wooden platform
  const stageGrad = ctx.createLinearGradient(st.x, st.y, st.x, st.y + st.height);
  stageGrad.addColorStop(0, '#5C2C14');
  stageGrad.addColorStop(1, '#3E1C0C');
  drawRoundedRect(ctx, st.x, st.y, st.width, st.height, 16);
  ctx.fillStyle = stageGrad;
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Stage steps in front
  drawRoundedRect(ctx, 430, st.y + st.height - 6, 180, 26, 8);
  ctx.fillStyle = '#B45309';
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Stage curtains on sides
  ctx.fillStyle = '#991B1B';
  drawRoundedRect(ctx, st.x - 10, st.y - 4, 42, st.height + 6, 10);
  ctx.fill();
  drawRoundedRect(ctx, st.x + st.width - 32, st.y - 4, 42, st.height + 6, 10);
  ctx.fill();

  // --- BLOOD CIRCLE (1st Grade Test: 4:30, 65 Add/Sub Questions) ---
  const bc = BARN_WORLD.bloodCircle;
  ctx.save();
  ctx.translate(bc.x, bc.y);
  const bloodGlow = ctx.createRadialGradient(0, 0, 12, 0, 0, bc.radius + 26);
  bloodGlow.addColorStop(0, 'rgba(220, 38, 38, 0.72)');
  bloodGlow.addColorStop(0.65, 'rgba(153, 27, 27, 0.48)');
  bloodGlow.addColorStop(1, 'rgba(153, 27, 27, 0)');
  ctx.fillStyle = bloodGlow;
  ctx.beginPath();
  ctx.arc(0, 0, bc.radius + 26, 0, Math.PI * 2);
  ctx.fill();

  // Rotating crimson magic ring
  ctx.save();
  ctx.rotate(timeSec * 0.9);
  ctx.strokeStyle = '#F87171';
  ctx.lineWidth = 4.5;
  ctx.setLineDash([14, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, bc.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();

  ctx.fillStyle = 'rgba(127, 29, 29, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, bc.radius - 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Floating crimson droplets
  for (let i = 0; i < 6; i++) {
    const a = timeSec * 1.3 + (i / 6) * Math.PI * 2;
    const rx = Math.cos(a) * (bc.radius - 16);
    const ry = Math.sin(a) * (bc.radius - 16);
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 15px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🩸 BLOOD CIRCLE', 0, -8);
  ctx.fillStyle = '#FECACA';
  ctx.font = '800 12px "Avenir Next", Nunito, sans-serif';
  ctx.fillText('1st Grade (+ / −)', 0, 10);
  ctx.fillText('65 Qs • 4:30', 0, 26);
  ctx.restore();

  // --- FIRE CIRCLE (3rd Grade Test: 4:00, 100 Mult Questions -> 3 Abilities) ---
  const fc = BARN_WORLD.fireCircle;
  ctx.save();
  ctx.translate(fc.x, fc.y);
  const fireGlow = ctx.createRadialGradient(0, 0, 14, 0, 0, fc.radius + 30);
  fireGlow.addColorStop(0, 'rgba(251, 146, 60, 0.82)');
  fireGlow.addColorStop(0.6, 'rgba(234, 88, 12, 0.45)');
  fireGlow.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = fireGlow;
  ctx.beginPath();
  ctx.arc(0, 0, fc.radius + 30, 0, Math.PI * 2);
  ctx.fill();

  // Flickering flame petals around ring
  for (let i = 0; i < 12; i++) {
    const a = -timeSec * 1.4 + (i / 12) * Math.PI * 2;
    const flick = Math.sin(timeSec * 9 + i * 2) * 5;
    const fx = Math.cos(a) * (fc.radius + flick * 0.4);
    const fy = Math.sin(a) * (fc.radius + flick * 0.4);
    ctx.fillStyle = i % 2 === 0 ? '#FACC15' : '#F97316';
    ctx.beginPath();
    ctx.arc(fx, fy, 7 + (flick > 0 ? 2 : 0), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(154, 52, 18, 0.88)';
  ctx.beginPath();
  ctx.arc(0, 0, fc.radius - 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 15px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔥 FIRE CIRCLE', 0, -8);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 12px "Avenir Next", Nunito, sans-serif';
  ctx.fillText('3rd Grade (×)', 0, 10);
  ctx.fillText('100 Qs • 4:00', 0, 26);
  ctx.restore();

  // --- BIG PRIZES & REALISTIC PHOTOS PEDESTAL ---
  const ps = BARN_WORLD.prizesSpot;
  ctx.save();
  ctx.translate(ps.x, ps.y);
  drawRoundedRect(ctx, -78, -44, 156, 88, 16);
  ctx.fillStyle = 'rgba(30, 27, 75, 0.86)';
  ctx.fill();
  ctx.strokeStyle = '#F472B6';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 13px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏆 PRIZES & PHOTOS', 0, -12);
  ctx.fillStyle = '#FBCFE8';
  ctx.font = '800 12px "Avenir Next", Nunito, sans-serif';
  ctx.fillText(`⚡ Abilities: ${saveProgress.unlockedAbilities.length}/3`, 0, 9);
  ctx.fillText(saveProgress.realisticPicturesUnlocked ? '📸 Real Photos: OPEN!' : '📸 Real Photos: 🔒', 0, 28);
  ctx.restore();

  // --- BARN EXIT DOORS TO JOIN WAR ---
  const wd = BARN_WORLD.warDoor;
  const pulse = 1 + Math.sin(timeSec * 4) * 0.03;
  ctx.save();
  ctx.translate(wd.x, wd.y);
  ctx.scale(pulse, pulse);
  drawRoundedRect(ctx, -wd.width / 2, -wd.height / 2, wd.width, wd.height, 16);
  const doorGrad = ctx.createLinearGradient(0, -32, 0, 32);
  doorGrad.addColorStop(0, '#DC2626');
  doorGrad.addColorStop(1, '#7F1D1D');
  ctx.fillStyle = doorGrad;
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 20px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⚔️ JOIN WAR! ⚔️', 0, 2);
  ctx.fillStyle = '#FEF08A';
  ctx.font = '700 11px "Avenir Next", Nunito, sans-serif';
  ctx.fillText('Walk here or tap to enter the War!', 0, 20);
  ctx.restore();

  // Tap ripples
  drawTapRipples(ctx, ripples, timeSec);

  // Player Cat Hero
  drawCatHero(ctx, player, catProfile, timeSec, false);

  ctx.restore();

  return { scale, offsetX, offsetY };
}

function drawTapRipples(ctx, ripples, timeSec) {
  for (const r of ripples) {
    const age = timeSec - r.createdAt;
    if (age < 0 || age > 0.7) continue;
    const t = age / 0.7;
    const radius = 10 + t * 34;
    ctx.save();
    ctx.strokeStyle = r.action === 'jump'
      ? `rgba(56, 189, 248, ${1 - t})`
      : (r.action === 'run' ? `rgba(250, 204, 21, ${1 - t})` : `rgba(255, 255, 255, ${1 - t})`);
    ctx.lineWidth = r.action === 'jump' ? 4 : 3;
    ctx.beginPath();
    ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = '900 12px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(255, 255, 255, ${1 - t})`;
    const txt = r.action === 'jump' ? 'JUMP! ✨' : (r.action === 'run' ? 'RUN! 💨' : '🐾');
    ctx.fillText(txt, r.x, r.y - 12 - t * 18);
    ctx.restore();
  }
}

function drawWarMonster(ctx, m, timeSec) {
  if (!m.alive) return;
  const bob = Math.sin(timeSec * 4 + m.bobPhase) * 4;
  ctx.save();
  ctx.translate(m.x, m.y + bob);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(0, 28 - bob, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pulsing tap ring
  ctx.strokeStyle = m.grade === 1 ? 'rgba(74, 222, 128, 0.75)' : 'rgba(251, 146, 60, 0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius + 4 + Math.sin(timeSec * 5 + m.bobPhase) * 2.5, 0, Math.PI * 2);
  ctx.stroke();

  // Spiky horns / wings depending on monster type
  ctx.fillStyle = m.accent;
  ctx.beginPath();
  ctx.moveTo(-22, -16);
  ctx.lineTo(-30, -34);
  ctx.lineTo(-10, -24);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(22, -16);
  ctx.lineTo(30, -34);
  ctx.lineTo(10, -24);
  ctx.closePath();
  ctx.fill();

  // Monster body
  ctx.fillStyle = m.color;
  ctx.strokeStyle = m.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius - 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Fierce eyes
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.ellipse(-10, -4, 6, 5, -0.2, 0, Math.PI * 2);
  ctx.ellipse(10, -4, 6, 5, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(-9, -4, 2.8, 0, Math.PI * 2);
  ctx.arc(9, -4, 2.8, 0, Math.PI * 2);
  ctx.fill();

  // Zig-zag toothy grin
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-12, 10);
  ctx.lineTo(-6, 17);
  ctx.lineTo(0, 10);
  ctx.lineTo(6, 17);
  ctx.lineTo(12, 10);
  ctx.closePath();
  ctx.fill();

  // Grade pill badge
  const badgeTxt = m.grade === 1 ? '1st (+)' : '3rd (×)';
  drawRoundedRect(ctx, -30, -52, 60, 18, 9);
  ctx.fillStyle = m.grade === 1 ? '#14532D' : '#7C2D12';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 11px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(badgeTxt, 0, -39);

  ctx.restore();
}

function drawQueenMonster(ctx, timeSec) {
  const qx = WAR_WORLD.palace.queenX;
  const qy = WAR_WORLD.palace.queenY;
  const hover = Math.sin(timeSec * 2.5) * 6;

  ctx.save();
  ctx.translate(qx, qy + hover);

  // Dark royal aura
  const aura = ctx.createRadialGradient(0, 0, 20, 0, 0, 125);
  aura.addColorStop(0, 'rgba(192, 38, 211, 0.55)');
  aura.addColorStop(0.6, 'rgba(88, 28, 135, 0.28)');
  aura.addColorStop(1, 'rgba(88, 28, 135, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 125, 0, Math.PI * 2);
  ctx.fill();

  // Bat-dragon cape wings
  ctx.fillStyle = '#4C1D95';
  ctx.strokeStyle = '#F0ABFC';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-28, -10);
  ctx.quadraticCurveTo(-92, -55, -82, 24);
  ctx.lineTo(-28, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(28, -10);
  ctx.quadraticCurveTo(92, -55, 82, 24);
  ctx.lineTo(28, 30);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Main monstrous royal body
  ctx.fillStyle = '#581C87';
  ctx.strokeStyle = '#E879F9';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(0, 8, 56, 62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Golden spiked Queen Crown
  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = '#A16207';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-36, -42);
  ctx.lineTo(-28, -82);
  ctx.lineTo(-10, -56);
  ctx.lineTo(0, -90);
  ctx.lineTo(10, -56);
  ctx.lineTo(28, -82);
  ctx.lineTo(36, -42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing magenta eyes
  ctx.fillStyle = '#FDE047';
  ctx.beginPath();
  ctx.ellipse(-18, -10, 11, 8, -0.18, 0, Math.PI * 2);
  ctx.ellipse(18, -10, 11, 8, 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(-16, -10, 5, 0, Math.PI * 2);
  ctx.arc(16, -10, 5, 0, Math.PI * 2);
  ctx.fill();

  // Fierce grin
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-24, 16);
  ctx.lineTo(-12, 28);
  ctx.lineTo(0, 16);
  ctx.lineTo(12, 28);
  ctx.lineTo(24, 16);
  ctx.closePath();
  ctx.fill();

  // Boss banner
  drawRoundedRect(ctx, -118, -124, 236, 28, 12);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 14px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('👑 QUEEN MONSTER — TAP TO QUIZ!', 0, -105);

  ctx.restore();
}

function drawHallObstacle(ctx, obs, timeSec) {
  const active = isObstacleDangerousAt(obs, timeSec);
  ctx.save();
  if (obs.kind === 'spikes') {
    const x0 = obs.x - obs.w / 2;
    const y0 = obs.y - obs.h / 2;
    drawRoundedRect(ctx, x0, y0, obs.w, obs.h, 6);
    ctx.fillStyle = active ? '#450A0A' : '#334155';
    ctx.fill();
    ctx.strokeStyle = active ? '#EF4444' : '#64748B';
    ctx.lineWidth = 2;
    ctx.stroke();

    const count = Math.floor(obs.w / 24);
    for (let i = 0; i < count; i++) {
      const sx = x0 + 12 + i * 24;
      ctx.fillStyle = active ? '#F87171' : '#94A3B8';
      ctx.beginPath();
      if (active) {
        ctx.moveTo(sx - 8, y0 + obs.h - 4);
        ctx.lineTo(sx, y0 - 8);
        ctx.lineTo(sx + 8, y0 + obs.h - 4);
      } else {
        ctx.arc(sx, obs.y, 4, 0, Math.PI * 2);
      }
      ctx.closePath();
      ctx.fill();
    }
  } else if (obs.kind === 'boulder') {
    ctx.save();
    ctx.translate(obs.x, obs.y);
    ctx.rotate(timeSec * 4 * obs.dir);
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, obs.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Rolling spikes/cracks
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-obs.r + 5, 0);
    ctx.lineTo(obs.r - 5, 0);
    ctx.moveTo(0, -obs.r + 5);
    ctx.lineTo(0, obs.r - 5);
    ctx.stroke();
    ctx.restore();
  } else if (obs.kind === 'slime') {
    const x0 = obs.x - obs.w / 2;
    const y0 = obs.y - obs.h / 2;
    drawRoundedRect(ctx, x0, y0, obs.w, obs.h, 20);
    ctx.fillStyle = 'rgba(168, 85, 247, 0.78)';
    ctx.fill();
    ctx.strokeStyle = '#D8B4FE';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Bubbling slime dots
    for (let i = 0; i < 4; i++) {
      const bx = x0 + 22 + (i * (obs.w - 44)) / 3;
      const by = obs.y + Math.sin(timeSec * 4 + i * 1.7) * 6;
      const br = 4 + Math.abs(Math.sin(timeSec * 3 + i)) * 3.5;
      ctx.fillStyle = '#F3E8FF';
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (obs.kind === 'laser') {
    const x0 = obs.x - obs.w / 2;
    // Emitters on hall walls
    ctx.fillStyle = '#334155';
    ctx.fillRect(x0 - 10, obs.y - 12, 16, 24);
    ctx.fillRect(x0 + obs.w - 6, obs.y - 12, 16, 24);
    if (active) {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.45)';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(x0, obs.y);
      ctx.lineTo(x0 + obs.w, obs.y);
      ctx.stroke();

      ctx.strokeStyle = '#FFE4E6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, obs.y);
      ctx.lineTo(x0 + obs.w, obs.y);
      ctx.stroke();
    } else {
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.22)';
      ctx.setLineDash([8, 10]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, obs.y);
      ctx.lineTo(x0 + obs.w, obs.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (obs.kind === 'pillar') {
    const x0 = obs.x - obs.w / 2;
    const y0 = obs.y - obs.h / 2;
    drawRoundedRect(ctx, x0, y0, obs.w, obs.h, 8);
    ctx.fillStyle = '#1E293B';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.font = '800 11px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JUMP! 3× TAP', obs.x, obs.y + 4);
  }
  ctx.restore();
}

export function renderWarScene(
  ctx,
  width,
  height,
  { player, catProfile, monsters, obstacles, timeSec, ripples, activeAbilityFx, mirrorShieldActive, blasts }
) {
  // Camera smoothly centered on player, clamped to WAR_WORLD
  const camX = Math.max(0, Math.min(WAR_WORLD.width - width, player.x - width / 2));
  const camY = Math.max(0, Math.min(WAR_WORLD.height - height, player.y - height / 2));

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.translate(-camX, -camY);

  // ================= 1. LEFT BATTLEFIELD (1st Grade Meadow) =================
  const leftGrad = ctx.createLinearGradient(0, 1900, 1050, 2750);
  leftGrad.addColorStop(0, '#166534');
  leftGrad.addColorStop(1, '#14532D');
  ctx.fillStyle = leftGrad;
  ctx.fillRect(40, 1900, 1160, 860);

  // Soft grass tufts
  ctx.fillStyle = 'rgba(134, 239, 172, 0.16)';
  for (let gx = 100; gx < 1000; gx += 120) {
    for (let gy = 1980; gy < 2680; gy += 110) {
      ctx.beginPath();
      ctx.arc(gx + ((gy / 11) % 30), gy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Left Zone Signpost
  drawRoundedRect(ctx, 260, 1930, 420, 44, 14);
  ctx.fillStyle = 'rgba(20, 83, 45, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#DCFCE7';
  ctx.font = '900 17px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🌿 1ST GRADE WAR ZONE (1+1 to 10+10)', 470, 1958);

  // ================= 2. RIGHT BATTLEFIELD (3rd Grade Volcanic Ridge) =================
  const rightGrad = ctx.createLinearGradient(1200, 1900, 2360, 2750);
  rightGrad.addColorStop(0, '#7C2D12');
  rightGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = rightGrad;
  ctx.fillRect(1200, 1900, 1160, 860);

  // Volcanic ember stone circles
  ctx.fillStyle = 'rgba(251, 146, 60, 0.14)';
  for (let gx = 1480; gx < 2300; gx += 125) {
    for (let gy = 1980; gy < 2680; gy += 110) {
      ctx.beginPath();
      ctx.arc(gx + ((gy / 13) % 28), gy, 20, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Right Zone Signpost
  drawRoundedRect(ctx, 1710, 1930, 440, 44, 14);
  ctx.fillStyle = 'rgba(124, 45, 18, 0.92)';
  ctx.fill();
  ctx.strokeStyle = '#FB923C';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#FFEDD5';
  ctx.font = '900 17px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔥 3RD GRADE WAR ZONE (1×1 to 12×12)', 1930, 1958);

  // ================= 3. REALLY LONG OBSTACLE HALL TO QUEEN'S PALACE =================
  const hall = WAR_WORLD.hall;
  ctx.fillStyle = '#1E1B4B';
  ctx.fillRect(hall.minX, hall.endY, hall.maxX - hall.minX, hall.startY - hall.endY);

  // Stone wall borders
  ctx.fillStyle = '#312E81';
  ctx.fillRect(hall.minX - 24, hall.endY, 24, hall.startY - hall.endY);
  ctx.fillRect(hall.maxX, hall.endY, 24, hall.startY - hall.endY);

  // Royal purple runner carpet down the entire 1,855px hallway!
  ctx.fillStyle = '#581C87';
  ctx.fillRect(1115, hall.endY, 170, hall.startY - hall.endY);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.strokeRect(1115, hall.endY, 170, hall.startY - hall.endY);

  // Flickering torches + distance markers every 220px along the long hall
  for (let ty = hall.startY - 120; ty >= hall.endY + 80; ty -= 220) {
    const fl = 0.75 + Math.sin(timeSec * 8 + ty) * 0.25;
    [hall.minX - 10, hall.maxX + 10].forEach(tx => {
      const tg = ctx.createRadialGradient(tx, ty, 2, tx, ty, 38);
      tg.addColorStop(0, `rgba(251, 191, 36, ${fl})`);
      tg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(tx, ty, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(tx, ty, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Hall entrance arch banner
  drawRoundedRect(ctx, 1005, 2195, 390, 42, 12);
  ctx.fillStyle = 'rgba(30, 27, 75, 0.94)';
  ctx.fill();
  ctx.strokeStyle = '#C084FC';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#F5D0FE';
  ctx.font = '900 15px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('⬆️ LONG HALL TO QUEEN MONSTER’S PALACE ⬆️', 1200, 2221);

  // ================= 4. QUEEN MONSTER'S PALACE (TOP MIDDLE) =================
  const pal = WAR_WORLD.palace;
  const palGrad = ctx.createRadialGradient(1200, 200, 30, 1200, 200, 340);
  palGrad.addColorStop(0, '#581C87');
  palGrad.addColorStop(1, '#1E1B4B');
  drawRoundedRect(ctx, pal.minX, pal.minY, pal.maxX - pal.minX, pal.maxY - pal.minY, 34);
  ctx.fillStyle = palGrad;
  ctx.fill();
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Palace crystal spires
  [930, 1040, 1360, 1470].forEach(sx => {
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.moveTo(sx - 18, 95);
    ctx.lineTo(sx, 36);
    ctx.lineTo(sx + 18, 95);
    ctx.closePath();
    ctx.fill();
  });

  // ================= 5. BARN SAFE ZONE (BOTTOM MIDDLE) =================
  const bc = WAR_WORLD.barnCenter;
  const safeGlow = ctx.createRadialGradient(bc.x, bc.y, 40, bc.x, bc.y, WAR_WORLD.barnSafeRadius);
  safeGlow.addColorStop(0, 'rgba(254, 240, 138, 0.35)');
  safeGlow.addColorStop(0.85, 'rgba(250, 204, 21, 0.14)');
  safeGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
  ctx.fillStyle = safeGlow;
  ctx.beginPath();
  ctx.arc(bc.x, bc.y, WAR_WORLD.barnSafeRadius, 0, Math.PI * 2);
  ctx.fill();

  // Protective golden ward ring showing monsters can't get close!
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.arc(bc.x, bc.y, WAR_WORLD.barnSafeRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cute Red Barn Building Exterior
  ctx.save();
  ctx.translate(bc.x, bc.y + 18);
  // Roof
  ctx.fillStyle = '#450A0A';
  ctx.beginPath();
  ctx.moveTo(-98, -32);
  ctx.lineTo(-64, -76);
  ctx.lineTo(0, -96);
  ctx.lineTo(64, -76);
  ctx.lineTo(98, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FDE047';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Barn wall
  drawRoundedRect(ctx, -84, -34, 168, 92, 8);
  ctx.fillStyle = '#B91C1C';
  ctx.fill();
  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Barn cross-braced double doors
  drawRoundedRect(ctx, -34, 0, 68, 56, 6);
  ctx.fillStyle = '#7F1D1D';
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 56);
  ctx.moveTo(34, 0);
  ctx.lineTo(-34, 56);
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 13px "Avenir Next", Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🏠 BARN SAFE ZONE (Tap to Enter)', 0, 76);
  ctx.restore();

  // ================= 6. OBSTACLES, MONSTERS, QUEEN, BLASTS, CAT =================
  for (const obs of obstacles) {
    drawHallObstacle(ctx, obs, timeSec);
  }

  for (const m of monsters) {
    drawWarMonster(ctx, m, timeSec);
  }

  drawQueenMonster(ctx, timeSec);

  // Blast sparks from defeated monsters
  for (const b of blasts) {
    const age = timeSec - b.createdAt;
    if (age < 0 || age > 0.75) continue;
    const t = age / 0.75;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.strokeStyle = b.color || '#FACC15';
    ctx.globalAlpha = 1 - t;
    ctx.lineWidth = 5 * (1 - t);
    ctx.beginPath();
    ctx.arc(0, 0, 14 + t * 65, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '900 18px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(b.label || 'POW! ✨', 0, -18 - t * 30);
    ctx.restore();
  }

  drawTapRipples(ctx, ripples, timeSec);
  drawCatHero(ctx, player, catProfile, timeSec, mirrorShieldActive);

  ctx.restore(); // end world camera

  // ================= 7. MINIMAP (TOP RIGHT) =================
  drawWarMinimap(ctx, width, player, monsters);

  // ================= 8. FULL-SCREEN ABILITY CINEMATICS =================
  if (activeAbilityFx) {
    drawAbilityCinematicOverlay(ctx, width, height, activeAbilityFx, catProfile, timeSec);
  }

  return { camX, camY };
}

function drawWarMinimap(ctx, viewWidth, player, monsters) {
  const mw = 114;
  const mh = 132;
  const mx = viewWidth - mw - 12;
  const my = 12;
  const sx = mw / WAR_WORLD.width;
  const sy = mh / WAR_WORLD.height;

  ctx.save();
  drawRoundedRect(ctx, mx, my, mw, mh, 12);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Left (1st), Right (3rd), Hall, Palace
  ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
  ctx.fillRect(mx + 2, my + 1900 * sy, 1180 * sx, 860 * sy);
  ctx.fillStyle = 'rgba(249, 115, 22, 0.4)';
  ctx.fillRect(mx + 1200 * sx, my + 1900 * sy, 1180 * sx, 860 * sy);
  ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
  ctx.fillRect(mx + WAR_WORLD.hall.minX * sx, my + WAR_WORLD.hall.endY * sy, (WAR_WORLD.hall.maxX - WAR_WORLD.hall.minX) * sx, (WAR_WORLD.hall.startY - WAR_WORLD.hall.endY) * sy);
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(mx + WAR_WORLD.palace.queenX * sx, my + WAR_WORLD.palace.queenY * sy, 5, 0, Math.PI * 2);
  ctx.fill();

  // Barn safe dot
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(mx + WAR_WORLD.barnCenter.x * sx - 5, my + WAR_WORLD.barnCenter.y * sy - 4, 10, 8);

  // Live monsters
  for (const m of monsters) {
    if (!m.alive) continue;
    ctx.fillStyle = m.grade === 1 ? '#86EFAC' : '#FDBA74';
    ctx.beginPath();
    ctx.arc(mx + m.x * sx, my + m.y * sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(mx + player.x * sx, my + player.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

/**
 * Full-screen cinematic animations for the 3 Big Prize Abilities!
 * Also reused for the Ability Demo player inside the Barn!
 */
export function drawAbilityCinematicOverlay(ctx, width, height, fx, catProfile, timeSec) {
  const age = timeSec - fx.startedAt;
  const dur = fx.durationSec || 2.2;
  if (age < 0 || age > dur) return;
  const p = Math.min(1, age / dur);

  ctx.save();

  if (fx.id === 'silk_song') {
    // SILK SONG: Play pieces of silk stretched tightly close together like a harp!
    const alpha = p < 0.15 ? p / 0.15 : (p > 0.8 ? (1 - p) / 0.2 : 1);
    ctx.fillStyle = `rgba(30, 10, 48, ${0.42 * alpha})`;
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const stringCount = 11;
    const spacing = Math.min(20, width * 0.025); // close together like Hanna described!
    const startX = cx - ((stringCount - 1) * spacing) / 2;

    for (let i = 0; i < stringCount; i++) {
      const sx = startX + i * spacing;
      const pluckDelay = i * 0.055;
      const plucked = Math.max(0, p - pluckDelay);
      const vib = plucked > 0 ? Math.sin(plucked * 70) * Math.exp(-plucked * 5) * 16 : 0;

      ctx.strokeStyle = i % 2 === 0 ? `rgba(255, 255, 255, ${0.95 * alpha})` : `rgba(249, 168, 212, ${0.95 * alpha})`;
      ctx.lineWidth = plucked > 0 && plucked < 0.25 ? 4 : 2.4;
      ctx.beginPath();
      ctx.moveTo(sx, 40);
      ctx.quadraticCurveTo(sx + vib, cy, sx, height - 40);
      ctx.stroke();
    }

    // Expanding luminous silk music waves
    for (let w = 0; w < 3; w++) {
      const wt = Math.max(0, p - w * 0.16);
      if (wt <= 0) continue;
      ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - wt) * 0.85})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, wt * Math.max(width, height) * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Musical notes dancing outward
    ctx.font = '900 32px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ['♪', '♫', '✨', '♪', '♫'].forEach((sym, i) => {
      const a = (i / 5) * Math.PI * 2 + p * 3.5;
      const rr = 60 + p * 180;
      ctx.fillStyle = `rgba(253, 242, 248, ${alpha})`;
      ctx.fillText(sym, cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    });

    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '900 28px "Avenir Next", Nunito, sans-serif';
    ctx.fillText('🎻 SILK SONG!!', cx, 78);
  } else if (fx.id === 'scare_of_the_wind') {
    // SCARE OF THE WIND: Close eyes, hold up magical needle, 2 tornados get closer and closer,
    // slash needle right through the gap between the 2 tornados and cut EVERYTHING in the room!
    const cx = width / 2;
    const cy = height / 2;
    const fadeOut = p > 0.82 ? (1 - p) / 0.18 : 1;

    // Mind's-eye dark wind backdrop
    ctx.fillStyle = `rgba(8, 24, 48, ${0.72 * fadeOut})`;
    ctx.fillRect(0, 0, width, height);

    // Phase 1 (0..0.58): Two tornados spiral closer & closer while cat closes eyes holding magical needle
    const convergeT = Math.min(1, p / 0.56);
    const gapHalf = (width * 0.34) * (1 - convergeT * 0.84) + 26;

    const drawTornado = (tx, dir) => {
      ctx.save();
      ctx.translate(tx, cy);
      for (let ring = 0; ring < 14; ring++) {
        const yOff = -150 + ring * 23;
        const rWidth = 18 + (14 - ring) * 5.2;
        const wobble = Math.sin(timeSec * 14 * dir + ring * 0.9) * 10;
        ctx.strokeStyle = ring % 2 === 0
          ? `rgba(186, 230, 253, ${0.88 * fadeOut})`
          : `rgba(56, 189, 248, ${0.72 * fadeOut})`;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(wobble, yOff, rWidth, 10, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };
    drawTornado(cx - gapHalf, 1);
    drawTornado(cx + gapHalf, -1);

    // Cat silhouette with closed eyes (─ ‿ ─) holding glowing magical needle aloft
    ctx.save();
    ctx.translate(cx, cy + 54);
    ctx.fillStyle = catProfile ? catProfile.coatHex : '#7A93B8';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears
    ctx.beginPath();
    ctx.moveTo(-26, -18);
    ctx.lineTo(-18, -46);
    ctx.lineTo(-4, -30);
    ctx.moveTo(26, -18);
    ctx.lineTo(18, -46);
    ctx.lineTo(4, -30);
    ctx.fill();
    ctx.stroke();
    // Peaceful closed eyes
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(-11, -2, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, -2, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();

    // Glowing magical needle held up!
    const slashAngle = p < 0.56 ? 0 : Math.min(1, (p - 0.56) / 0.16) * 1.4;
    ctx.save();
    ctx.translate(0, -34);
    ctx.rotate(slashAngle);
    ctx.strokeStyle = '#FFFFFF';
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.lineTo(0, -108);
    ctx.stroke();
    // Needle eye
    ctx.beginPath();
    ctx.ellipse(0, 4, 5, 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Phase 2 (0.56..1.0): MASSIVE ROOM-CUTTING SLASH right through the gap between the 2 tornados!
    if (p >= 0.56) {
      const st = Math.min(1, (p - 0.56) / 0.25);
      const flashAlpha = (1 - Math.min(1, (p - 0.56) / 0.44));
      ctx.fillStyle = `rgba(224, 242, 254, ${flashAlpha * 0.48})`;
      ctx.fillRect(0, 0, width, height);

      // Vertical gap slash + sweeping room-wide X-cut arcs!
      ctx.strokeStyle = `rgba(255, 255, 255, ${fadeOut})`;
      ctx.lineWidth = 14 * (1 - st * 0.4);
      ctx.beginPath();
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, height);
      ctx.stroke();

      ctx.strokeStyle = `rgba(56, 189, 248, ${fadeOut})`;
      ctx.lineWidth = 24 * (1 - st * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, cy + 90);
      ctx.quadraticCurveTo(cx, cy - 110 * st, width, cy - 90);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, cy - 80);
      ctx.quadraticCurveTo(cx, cy + 110 * st, width, cy + 80);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(224, 242, 254, ${fadeOut})`;
    ctx.font = '900 26px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(p < 0.56 ? '🌪️ SCARE OF THE WIND — AIM FOR THE GAP...' : '🪡 SLASH!! CUT EVERYTHING IN THE ROOM!!', cx, 64);
  } else if (fx.id === 'mirror_force') {
    // MIRROR FORCE: Giant prism mirror reflects attack right back in a super strong way!
    const cx = width / 2;
    const cy = height / 2;
    const alpha = p > 0.78 ? (1 - p) / 0.22 : 1;

    ctx.fillStyle = `rgba(46, 16, 101, ${0.42 * alpha})`;
    ctx.fillRect(0, 0, width, height);

    // Giant gleaming octagonal mirror
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(p * 1.2);
    const rr = 75 + p * 75;
    ctx.fillStyle = `rgba(232, 121, 249, ${0.32 * alpha})`;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.95 * alpha})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Super-powered counter-beam shooting back!
    const beamW = width * Math.min(1, p * 1.6);
    const beamGrad = ctx.createLinearGradient(cx - beamW / 2, cy, cx + beamW / 2, cy);
    beamGrad.addColorStop(0, `rgba(250, 204, 21, ${alpha})`);
    beamGrad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    beamGrad.addColorStop(1, `rgba(232, 121, 249, ${alpha})`);
    ctx.fillStyle = beamGrad;
    ctx.fillRect(cx - beamW / 2, cy - 22, beamW, 44);

    ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
    ctx.font = '900 28px "Avenir Next", Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🪞⚡ MIRROR FORCE!! ATTACK REFLECTED!!', cx, 74);
  }

  ctx.restore();
}
