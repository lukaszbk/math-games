import { isSoundEnabled } from '../../shared/audio.js';

let ctx = null;

function ensureCtx() {
  if (!isSoundEnabled() || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) ctx = new C();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (_) {
    return null;
  }
}

function tone(freq, dur, type = 'triangle', vol = 0.11, delay = 0, endFreq = null) {
  const c = ensureCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq != null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t0 + dur);
    }
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  } catch (_) {}
}

export const SM2_SFX = {
  weaponHit(animStyle = 'slash_arc') {
    switch (animStyle) {
      case 'laser_beam':
        tone(1180, 0.14, 'sawtooth', 0.08, 0, 340);
        tone(880, 0.12, 'sine', 0.09, 0.03, 1520);
        break;
      case 'arrow_shot':
        tone(680, 0.08, 'triangle', 0.09, 0, 220);
        tone(960, 0.09, 'sine', 0.07, 0.05);
        break;
      case 'hammer_slam':
        tone(160, 0.22, 'sawtooth', 0.13, 0, 52);
        tone(240, 0.15, 'triangle', 0.10, 0.04, 80);
        break;
      case 'whip_lash':
        tone(420, 0.08, 'sawtooth', 0.07, 0, 1480);
        tone(1640, 0.06, 'triangle', 0.10, 0.07, 600);
        break;
      case 'tide_wave':
        tone(290, 0.18, 'sine', 0.10, 0, 580);
        tone(440, 0.20, 'triangle', 0.08, 0.06, 720);
        break;
      default:
        tone(520, 0.09, 'sawtooth', 0.08, 0, 190);
        tone(740, 0.10, 'triangle', 0.09, 0.04, 980);
        break;
    }
  },
  eyeCrit() {
    tone(784, 0.10, 'triangle', 0.12, 0);
    tone(1175, 0.14, 'sine', 0.12, 0.05);
    tone(1568, 0.22, 'triangle', 0.13, 0.10);
  },
  heroHurt() {
    tone(250, 0.14, 'sawtooth', 0.10, 0, 120);
    tone(180, 0.18, 'triangle', 0.10, 0.08, 95);
  },
  goldClink() {
    tone(1320, 0.08, 'sine', 0.09, 0);
    tone(1760, 0.12, 'sine', 0.10, 0.05);
  },
  lootDrop(rarity = 'white') {
    if (rarity === 'orange') {
      // Majestic Diablo II unique chord!
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
        tone(f, 0.34, 'triangle', 0.13, i * 0.055);
      });
    } else if (rarity === 'yellow') {
      [659.25, 880, 1174.66, 1318.5].forEach((f, i) => {
        tone(f, 0.22, 'sine', 0.11, i * 0.05);
      });
    } else if (rarity === 'blue') {
      tone(784, 0.14, 'sine', 0.09, 0);
      tone(1046.5, 0.18, 'triangle', 0.10, 0.06);
    } else {
      tone(540, 0.09, 'triangle', 0.07, 0);
    }
  },
  skillCast() {
    tone(440, 0.12, 'sine', 0.10, 0, 880);
    tone(660, 0.18, 'triangle', 0.11, 0.06, 1320);
  },
  portalWhoosh() {
    tone(220, 0.30, 'sine', 0.10, 0, 660);
    tone(330, 0.28, 'triangle', 0.08, 0.06, 880);
  },
  levelUp() {
    [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
      tone(f, 0.26, 'triangle', 0.13, i * 0.07);
    });
  },
  caveUnlock() {
    [130.8, 196.0, 261.6, 392.0, 523.25, 783.99].forEach((f, i) => {
      tone(f, 0.38, 'sawtooth', 0.09, i * 0.08);
    });
  },
  bossVictory() {
    [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5, 1567.98].forEach((f, i) => {
      tone(f, 0.32, 'triangle', 0.14, i * 0.085);
    });
  }
};
