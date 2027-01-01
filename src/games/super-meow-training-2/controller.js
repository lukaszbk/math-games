import { escapeHtml, launchConfetti } from '../../shared/dom.js';
import { SFX, isSoundEnabled } from '../../shared/audio.js';
import {
  AUTHOR_CREDIT,
  GAME_TITLE,
  GOMA_BOSS,
  HEROES,
  HUNTING_LAND_IDS,
  LANDS,
  ORANGE_UNIQUES,
  RARITIES,
  SKILL_TREES,
  WEAPON_TYPES_BY_ID,
  getHeroById,
  getHeroSkillList,
  getLandById
} from './config.js';
import { checkPuzzleAnswer, generateCombatPuzzle } from './math-engine.js';
import { getWeaponCombatBonuses, rollMonsterLoot } from './loot.js';
import {
  MAX_INVENTORY_SIZE,
  MYSTERY_BOX_PRICE,
  POTION_PRICE,
  REFRESH_STOCK_PRICE,
  addHeroXp,
  addWeaponToInventory,
  buyMerchantWeapon,
  buyMysteryBox,
  buyPotion,
  canUpgradeSkill,
  equipInventoryWeapon,
  getAvailableSkillPoints,
  getHeroComputedStats,
  getSkillRank,
  loadSuperMeow2Save,
  recordGoldDroneKill,
  refreshMerchantStock,
  restartAdventure,
  saveSuperMeow2Save,
  tradeWeaponForGold,
  upgradeSkill
} from './state.js';
import { buildLandMap, canEnterLand, isTileWalkable } from './world-gen.js';
import { isoToScreen, renderIsometricWorld, renderMinimap, screenToIso } from './iso-renderer.js';
import { SM2_SFX } from './sfx.js';

export function createSuperMeow2Controller({
  mountEl,
  confettiLayerEl,
  onExitToArcade,
  onToggleSound
}) {
  let active = false;
  let save = loadSuperMeow2Save();
  let map = null;
  let rafId = null;
  let lastFrameMs = 0;
  let timeSec = 0;

  let canvasEl = null;
  let ctx = null;
  let minimapEl = null;
  let minimapCtx = null;

  let camX = 0;
  let camY = 0;
  let hitboxes = { monsterHitboxes: [], lootHitboxes: [], propHitboxes: [], portalHitboxes: [] };

  let player = {
    x: 10,
    y: 12,
    targetX: 10,
    targetY: 12,
    facing: 1,
    walkPhase: 0,
    isMoving: false,
    attackProg: 0,
    hp: 85,
    mana: 60
  };

  let keysDown = new Set();
  let lootDrops = [];
  let fxList = [];
  let toastText = '';
  let toastUntil = 0;
  let returnPortal = null; // { landId, x, y }

  // Active combat state (Right-Half Split Screen!)
  let combat = null;
  // Active modal: null | 'heroes' | 'trading' | 'inventory' | 'skills' | 'map' | 'quest' | 'victory'
  let activeModal = null;
  let tradingTab = 'buy'; // 'buy' | 'trade'
  let skillBranchIdx = 0;
  let answerBuffer = '';
  let pendingTargetMonster = null;
  let pendingInteractProp = null;

  function persist() {
    saveSuperMeow2Save(save);
  }

  function getHero() {
    return getHeroById(save.selectedHeroId);
  }

  function getStats() {
    return getHeroComputedStats(save, save.selectedHeroId);
  }

  function showToast(msg, durationSec = 3.2) {
    toastText = msg;
    toastUntil = timeSec + durationSec;
    const el = mountEl && mountEl.querySelector('#sm2-toast');
    if (el) {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  function spawnFloatText(wx, wy, text, color = '#FEF08A', big = false) {
    if (!canvasEl) return;
    const p = isoToScreen(wx, wy, 0.8, camX, camY, canvasEl.width, canvasEl.height);
    fxList.push({
      kind: 'float_text',
      x: p.x,
      y: p.y - 26,
      text,
      color,
      big,
      startTime: timeSec,
      duration: big ? 1.45 : 1.05
    });
  }

  function enterLand(landId, customSpawn = null) {
    const hero = getHero();
    const check = canEnterLand(landId, hero, save);
    if (!check.ok) {
      SFX.oops();
      showToast(check.reason, 4.2);
      return false;
    }

    save.currentLandId = landId;
    if (!save.discoveredLands.includes(landId)) save.discoveredLands.push(landId);
    map = buildLandMap(landId, save);
    const sp = customSpawn || map.spawn;
    player.x = sp.x;
    player.y = sp.y;
    player.targetX = sp.x;
    player.targetY = sp.y;
    player.isMoving = false;
    lootDrops = [];
    fxList = [];
    combat = null;
    pendingTargetMonster = null;
    pendingInteractProp = null;

    const stats = getStats();
    if (landId === 'barn') {
      player.hp = stats.maxHp;
      player.mana = stats.maxMana;
    }

    const screenOrigin = isoToScreen(player.x, player.y, 0, 0, 0, 0, 0);
    camX = screenOrigin.x;
    camY = screenOrigin.y;
    SM2_SFX.portalWhoosh();
    persist();
    renderShell();
    showToast(`${map.land.icon} Entered ${map.land.name} — ${map.land.subtitle}`, 2.8);
    return true;
  }

  function getActiveSkillsForHero() {
    const heroId = save.selectedHeroId;
    return getHeroSkillList(heroId)
      .filter(s => s.type === 'active')
      .slice(0, 4)
      .map(s => Object.assign({}, s, { rank: getSkillRank(save, heroId, s.id) }));
  }

  function startCombat(monster) {
    if (!monster || !monster.alive) return;
    combat = {
      monster,
      hitIndex: 0,
      streak: 0,
      recentPrompts: [],
      puzzle: null,
      shieldCharges: 0,
      berserkCharges: 0,
      guidingCharges: 0,
      unbreakableUsed: false,
      hintRevealed: false,
      feedback: null,
      cooldowns: {}
    };
    answerBuffer = '';
    nextCombatPuzzle(0);
    renderShell();
  }

  function nextCombatPuzzle(difficultyOffset = 0) {
    if (!combat || !combat.monster) return;
    const isFinalBlow = combat.monster.hp <= 1;
    const puz = generateCombatPuzzle({
      monster: combat.monster,
      hitIndex: combat.hitIndex,
      totalHits: combat.monster.maxHp,
      isFinalBlow,
      difficultyOffset,
      recentPrompts: combat.recentPrompts.slice(-6)
    });
    combat.puzzle = puz;
    combat.recentPrompts.push(puz.prompt);
    combat.hintRevealed = false;
    answerBuffer = '';
  }

  function spawnWeaponVfx(isCrit = false) {
    if (!canvasEl || !combat || !combat.monster) return;
    const w = save.equippedWeapon;
    const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || { animStyle: 'slash_arc', color: '#FACC15' };
    const p1 = isoToScreen(player.x, player.y, 0.5, camX, camY, canvasEl.width, canvasEl.height);
    const p2 = isoToScreen(combat.monster.x, combat.monster.y, 0.5, camX, camY, canvasEl.width, canvasEl.height);
    player.attackProg = 1.0;
    combat.monster.hitFlashUntil = timeSec + 0.22;

    fxList.push({
      kind: 'projectile',
      style: wt.animStyle,
      color: isCrit ? '#FACC15' : wt.color,
      fromX: p1.x,
      fromY: p1.y - 16,
      toX: p2.x,
      toY: p2.y - 18,
      arc: wt.animStyle === 'arrow_shot' ? 28 : 12,
      startTime: timeSec,
      duration: 0.26
    });
    fxList.push({
      kind: 'eye_burst',
      x: p2.x,
      y: p2.y - 18,
      color: isCrit ? '#FACC15' : '#38BDF8',
      isCrit,
      startTime: timeSec + 0.08,
      duration: 0.42
    });
  }

  function applyHitsToMonster(hits, { isCrit = false, sourceLabel = '' } = {}) {
    if (!combat || !combat.monster) return;
    const m = combat.monster;
    const prevHp = m.hp;
    // Keep Goma at 1 HP before the true Final Blow puzzle so the 100th shot is always earned!
    if (m.kind === 'boss' && prevHp > 1 && prevHp - hits <= 0) {
      m.hp = 1;
    } else {
      m.hp = Math.max(0, m.hp - hits);
    }

    spawnWeaponVfx(isCrit);
    spawnFloatText(
      m.x,
      m.y,
      isCrit ? `👁️ EYE CRIT! -${prevHp - m.hp}!` : `${sourceLabel ? sourceLabel + ' ' : ''}-${prevHp - m.hp} HIT!`,
      isCrit ? '#FACC15' : '#38BDF8',
      isCrit
    );

    if (m.hp <= 0) {
      handleMonsterDefeated(m);
    } else {
      combat.hitIndex = Math.min(m.maxHp - 1, m.maxHp - m.hp);
      nextCombatPuzzle(0);
      renderCombatPanelOnly();
      updateBottomHud();
    }
  }

  function handleMonsterDefeated(m) {
    m.alive = false;
    save.stats.monstersSlain += 1;
    const stats = getStats();
    const heroId = save.selectedHeroId;

    // XP + Level Up
    const xpMult = heroId === 'alicia' ? 1 + getSkillRank(save, 'alicia', 'radiant_blessing') * 0.2 : 1;
    const xpGain = Math.round((m.xp || 30) * xpMult);
    const lvlRes = addHeroXp(save, xpGain);
    if (lvlRes.levelsGained > 0) {
      SM2_SFX.levelUp();
      const newStats = getStats();
      player.hp = newStats.maxHp;
      player.mana = newStats.maxMana;
      showToast(`⭐ LEVEL UP! Lv.${lvlRes.newLevel} — +${lvlRes.levelsGained} Skill Point(s) ready in 🌳 Skills!`, 4.5);
    }

    // Alicia Ocean Breath heal in Sea Drown
    if (heroId === 'alicia' && save.currentLandId === 'sea_drown') {
      const ob = getSkillRank(save, 'alicia', 'ocean_breath');
      if (ob > 0) player.hp = Math.min(stats.maxHp, player.hp + ob * 4);
    }

    // Boss Goma Victory!
    if (m.kind === 'boss') {
      SM2_SFX.bossVictory();
      if (confettiLayerEl) launchConfetti(confettiLayerEl, 85);
      combat = null;
      activeModal = 'victory';
      persist();
      renderShell();
      return;
    }

    // Painted Gold impostor gag toast vs True Gold Drone quest tracking!
    if (m.paintedGold) {
      showToast(`🎨 Ha! That was a Painted Gold impostor — really a ${m.name}! (+12 bonus Gold)`, 3.6);
    } else if (m.isTrueGoldDrone) {
      const gRes = recordGoldDroneKill(save, save.currentLandId);
      if (gRes.newlyUnlockedCave) {
        SM2_SFX.caveUnlock();
        if (confettiLayerEl) launchConfetti(confettiLayerEl, 55);
        showToast('🕳️ ALL 10 GOLD DRONES SLAIN! GOMA’S QUEEN CAVE HAS APPEARED AT THE BARN!', 6.0);
      } else {
        showToast(`🏆 TRUE GOLD DRONE SLAIN! (${save.goldDronesKilled} / ${GOMA_BOSS.requiredGoldDrones})`, 4.0);
      }
    }

    // Roll Diablo II Ground Loot Drops (Gold or Weapon with White/Blue/Yellow/Orange label!)
    const drops = rollMonsterLoot({
      monster: m,
      magicFind: stats.magicFind,
      goldBonusMult: stats.goldMult,
      claimedUniqueIds: save.claimedUniqueIds
    });
    drops.forEach((d, idx) => {
      const angle = idx * 2.2 + 0.5;
      const dropObj = Object.assign({}, d, {
        x: m.x + Math.cos(angle) * 0.75,
        y: m.y + Math.sin(angle) * 0.75,
        spawnedAt: timeSec
      });
      if (dropObj.kind === 'weapon' && dropObj.weapon && dropObj.weapon.uniqueId) {
        if (!save.claimedUniqueIds.includes(dropObj.weapon.uniqueId)) {
          save.claimedUniqueIds.push(dropObj.weapon.uniqueId);
          save.stats.orangeFound = save.claimedUniqueIds.length;
        }
      }
      lootDrops.push(dropObj);
      SM2_SFX.lootDrop(dropObj.rarity);
      if (dropObj.rarity === 'orange') {
        showToast(`🔥 1-OF-1 ORANGE UNIQUE DROPPED: ${dropObj.label}! Click its label to pick it up!`, 5.5);
      }
    });

    combat = null;
    persist();
    renderShell();
  }

  function submitCombatAnswer(rawVal) {
    if (!combat || !combat.puzzle) return;
    const puz = combat.puzzle;
    const m = combat.monster;
    const heroId = save.selectedHeroId;
    const stats = getStats();
    const wBonuses = getWeaponCombatBonuses(save.equippedWeapon, m);

    save.stats.puzzlesAttempted += 1;
    const isCorrect = checkPuzzleAnswer(puz, rawVal);

    if (isCorrect) {
      save.stats.puzzlesSolved += 1;
      combat.streak += 1;

      // Reduce skill cooldowns
      const cdStep = 1 + (wBonuses.cdReduce || 0);
      Object.keys(combat.cooldowns).forEach(k => {
        combat.cooldowns[k] = Math.max(0, (combat.cooldowns[k] || 0) - cdStep);
      });

      // Focus Mana gain
      const eagleRank = heroId === 'misty' ? getSkillRank(save, 'misty', 'eagle_eye') : 0;
      const manaGain = 12 + (wBonuses.manaPerHit || 0) + eagleRank * 4;
      player.mana = Math.min(stats.maxMana, player.mana + manaGain);

      // Weapon & skill gold / heal perks
      const blessRank = heroId === 'alicia' ? getSkillRank(save, 'alicia', 'radiant_blessing') : 0;
      const hitGold = (wBonuses.goldPerHit || 0) + blessRank * 4;
      if (hitGold > 0) {
        save.gold += hitGold;
        save.stats.goldEarned += hitGold;
      }
      let hitHeal = wBonuses.healPerHit || 0;
      if (save.equippedWeapon.weaponTypeId === 'tide_trident' && combat.streak % 3 === 0) hitHeal += 4;
      if (hitHeal > 0) player.hp = Math.min(stats.maxHp, player.hp + hitHeal);

      // Eye-Crit & Bonus Hit calculation
      let critChance = wBonuses.critChance;
      if (heroId === 'misty') critChance += getSkillRank(save, 'misty', 'static_fur') * 0.08;
      if (heroId === 'fang') {
        critChance += getSkillRank(save, 'fang', 'blade_mastery') * 0.10;
        if (m.kind === 'bug' || m.kind === 'boss') critChance += getSkillRank(save, 'fang', 'eye_breaker') * 0.15;
      }
      const forcedCrit = combat.berserkCharges > 0 || combat.guidingCharges > 0;
      if (combat.berserkCharges > 0) combat.berserkCharges -= 1;
      if (combat.guidingCharges > 0) combat.guidingCharges -= 1;

      const isCrit = forcedCrit || Math.random() < critChance;
      let hits = 1;
      if (isCrit && m.hp > 1) hits += 1;
      if (wBonuses.streakStep > 0 && combat.streak % wBonuses.streakStep === 0 && m.hp > 1) hits += 1;
      if (heroId === 'fang' && getSkillRank(save, 'fang', 'heavy_cleave') > 0 && combat.streak % 3 === 0 && m.hp > 1) hits += 1;

      if (isCrit) SM2_SFX.eyeCrit();
      else SM2_SFX.weaponHit(wBonuses.weaponType.animStyle);

      combat.feedback = {
        ok: true,
        text: isCrit
          ? `👁️ CRITICAL EYE STRIKE! (${hits} hits!)${hitGold ? ` +${hitGold} Gold` : ''} — ${puz.explanation}`
          : `⚔️ Direct Eye Hit!${hitGold ? ` +${hitGold} Gold` : ''} — ${puz.explanation}`
      };

      persist();
      applyHitsToMonster(hits, { isCrit });
      return;
    }

    // Wrong answer -> Monster counter-attacks!
    combat.streak = 0;
    SM2_SFX.heroHurt();

    // Check Shield / Dodge / Block
    if (combat.shieldCharges > 0) {
      combat.shieldCharges -= 1;
      combat.feedback = {
        ok: false,
        text: `🛡️ Shield absorbed the counter-attack! Hint: ${puz.hint}`
      };
      answerBuffer = '';
      renderCombatPanelOnly();
      return;
    }

    const dodgeChance = heroId === 'alicia' ? getSkillRank(save, 'alicia', 'silent_step') * 0.12 : 0;
    const blockChance = heroId === 'fang' ? getSkillRank(save, 'fang', 'stone_fur') * 0.12 : 0;
    if (Math.random() < dodgeChance + blockChance) {
      combat.feedback = {
        ok: false,
        text: `💨 Dodged / Blocked the monster’s strike! Hint: ${puz.hint}`
      };
      answerBuffer = '';
      renderCombatPanelOnly();
      return;
    }

    const rawDmg = Math.max(4, Math.round(7 + (m.tier || 1) * 2.2) - stats.damageReduction);
    player.hp = Math.max(0, player.hp - rawDmg);
    spawnFloatText(player.x, player.y, `-${rawDmg} HP`, '#F87171', false);

    if (player.hp <= 0) {
      const unbRank = heroId === 'fang' ? getSkillRank(save, 'fang', 'unbreakable') : 0;
      if (unbRank > 0 && !combat.unbreakableUsed) {
        combat.unbreakableUsed = true;
        player.hp = 1 + (unbRank - 1) * 15;
        combat.feedback = {
          ok: false,
          text: `🏰 UNBREAKABLE saved Fang at ${player.hp} HP! Answer: ${puz.explanation}`
        };
        answerBuffer = '';
        renderCombatPanelOnly();
        updateBottomHud();
        return;
      }
      // Safe Diablo II Town Respawn in the Barn!
      showToast('🏥 Knocked out! Returned safely to the Barn with full HP!', 4.2);
      enterLand('barn');
      return;
    }

    combat.feedback = {
      ok: false,
      text: `💥 Took ${rawDmg} damage! ${puz.hint}`
    };
    answerBuffer = '';
    persist();
    renderCombatPanelOnly();
    updateBottomHud();
  }

  function castActiveSkill(skillId) {
    if (!combat || !combat.monster) {
      showToast('⚔️ Click a monster to use combat skills!', 2.2);
      return;
    }
    const heroId = save.selectedHeroId;
    const rank = getSkillRank(save, heroId, skillId);
    if (rank <= 0) {
      showToast('🌳 Unlock this skill in the Skill Tree first!', 2.4);
      return;
    }
    const def = getHeroSkillList(heroId).find(s => s.id === skillId);
    if (!def) return;
    const cd = combat.cooldowns[skillId] || 0;
    if (cd > 0) {
      showToast(`⏳ ${def.name} recharges in ${cd} hit(s)!`, 2.0);
      return;
    }
    if (player.mana < def.manaCost) {
      showToast(`💙 Need ${def.manaCost} Focus Mana (solve puzzles to recharge)!`, 2.2);
      return;
    }

    player.mana -= def.manaCost;
    combat.cooldowns[skillId] = def.cooldown;
    SM2_SFX.skillCast();
    const stats = getStats();

    switch (skillId) {
      case 'spark_bolt':
        combat.feedback = { ok: true, text: `⚡ Spark Bolt shocked the monster’s eye!` };
        applyHitsToMonster(rank >= 3 ? 2 : 1, { isCrit: true, sourceLabel: '⚡' });
        return;
      case 'thunder_nova':
        combat.shieldCharges += 1;
        combat.feedback = { ok: true, text: `🌩️ Thunder Nova blasted the eye and stunned the monster!` };
        applyHitsToMonster(rank >= 3 ? 3 : 2, { isCrit: true, sourceLabel: '🌩️' });
        return;
      case 'ice_shard':
        combat.shieldCharges += rank >= 3 ? 3 : 2;
        combat.feedback = { ok: true, text: `🧊 Ice Shard froze the monster! Next ${combat.shieldCharges} mistakes deal 0 damage!` };
        break;
      case 'blizzard_purr':
        combat.shieldCharges += 1;
        combat.feedback = { ok: true, text: `🌨️ Blizzard Purr struck for +2 hits & raised a frost shield!` };
        applyHitsToMonster(2, { isCrit: true, sourceLabel: '🌨️' });
        return;
      case 'arcane_insight':
        nextCombatPuzzle(-2.5);
        combat.feedback = { ok: true, text: `📜 Arcane Insight simplified this puzzle!` };
        break;
      case 'whirlwind_paw':
        combat.feedback = { ok: true, text: `🌀 Whirlwind Paw spun straight into the weak-spot eye!` };
        applyHitsToMonster(rank >= 3 ? 3 : 2, { isCrit: true, sourceLabel: '🌀' });
        return;
      case 'berserk_roar':
        combat.berserkCharges += 3;
        combat.feedback = { ok: true, text: `🦁 Berserk Roar! Next 3 correct answers deal guaranteed Eye-Crits!` };
        break;
      case 'battle_howl': {
        const heal = 30 + (rank - 1) * 10;
        player.hp = Math.min(stats.maxHp, player.hp + heal);
        combat.shieldCharges += 1;
        combat.feedback = { ok: true, text: `📣 Battle Howl healed +${heal} HP & raised an Iron Shield!` };
        break;
      }
      case 'tidal_surge': {
        player.hp = Math.min(stats.maxHp, player.hp + 10);
        combat.feedback = { ok: true, text: `🌊 Tidal Surge crashed into the eye & healed +10 HP!` };
        applyHitsToMonster(rank >= 3 ? 2 : 1, { isCrit: true, sourceLabel: '🌊' });
        return;
      }
      case 'abyssal_vortex':
        combat.feedback = { ok: true, text: `🌀 Abyssal Vortex dealt 3 massive eye hits!` };
        applyHitsToMonster(3, { isCrit: true, sourceLabel: '🌊' });
        return;
      case 'guiding_ray':
        combat.guidingCharges += 2;
        combat.feedback = { ok: true, text: `🔦 Guiding Ray locked onto the eye! Next 2 answers are guaranteed Crits!` };
        break;
      case 'shadow_strike':
        combat.feedback = { ok: true, text: `⚡ Shadow Strike hit from behind for +2 hits!` };
        applyHitsToMonster(2, { isCrit: true, sourceLabel: '⚡' });
        return;
      case 'pearl_shield':
        combat.shieldCharges += rank >= 3 ? 3 : 2;
        combat.feedback = { ok: true, text: `🦪 Pearl Shield absorbs the next ${combat.shieldCharges} mistakes!` };
        break;
      default:
        break;
    }

    renderCombatPanelOnly();
    updateBottomHud();
  }

  function drinkPotion() {
    if (save.potions <= 0) {
      showToast('🧪 Out of Health Potions! Buy more at the Barn Trading Table.', 2.5);
      return;
    }
    const stats = getStats();
    if (player.hp >= stats.maxHp) {
      showToast('❤️ Your Life Orb is already full!', 1.8);
      return;
    }
    save.potions -= 1;
    const heal = Math.round(stats.maxHp * 0.55);
    player.hp = Math.min(stats.maxHp, player.hp + heal);
    SFX.correct(false);
    spawnFloatText(player.x, player.y, `+${heal} HP`, '#4ADE80', false);
    persist();
    updateBottomHud();
  }

  function castTownPortal() {
    if (combat) combat = null;
    if (save.currentLandId === 'barn') {
      if (returnPortal) {
        const dest = returnPortal;
        returnPortal = null;
        enterLand(dest.landId, { x: dest.x, y: dest.y });
      } else {
        activeModal = 'map';
        renderShell();
      }
      return;
    }
    returnPortal = { landId: save.currentLandId, x: player.x, y: player.y };
    enterLand('barn');
    showToast('🌀 Town Portal opened! Press [T] again in the Barn to return to your spot!', 3.6);
  }

  function pickupLoot(dropIndex) {
    const d = lootDrops[dropIndex];
    if (!d) return;
    if (d.kind === 'gold') {
      save.gold += d.amount;
      save.stats.goldEarned += d.amount;
      lootDrops.splice(dropIndex, 1);
      SM2_SFX.goldClink();
      spawnFloatText(d.x, d.y, `+${d.amount} Gold!`, '#FBBF24', false);
      persist();
      updateTopAndBottomHud();
      return;
    }
    const res = addWeaponToInventory(save, d.weapon);
    if (!res.ok) {
      SFX.oops();
      showToast(res.reason, 3.6);
      return;
    }
    lootDrops.splice(dropIndex, 1);
    SM2_SFX.lootDrop(d.rarity);
    const rarLabel = (RARITIES[d.rarity] && RARITIES[d.rarity].label) || 'Normal';
    showToast(`🎒 Picked up [${rarLabel}] ${d.label}! Open 🎒 Gear to equip or trade at the Barn!`, 3.6);
    persist();
    updateTopAndBottomHud();
  }

  // ================= MAIN 60FPS GAME LOOP =================
  function tick(nowMs) {
    if (!active) return;
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    timeSec += dt;

    if (toastUntil > 0 && timeSec > toastUntil) {
      toastUntil = 0;
      const el = mountEl && mountEl.querySelector('#sm2-toast');
      if (el) el.classList.add('hidden');
    }

    if (player.attackProg > 0) {
      player.attackProg = Math.max(0, player.attackProg - dt * 3.8);
    }

    // Movement when not in combat or modal
    if (!combat && !activeModal && map) {
      const hero = getHero();
      const stats = getStats();
      const spd = stats.moveSpeed;

      // Keyboard WASD / Arrows (isometric screen-aligned directions)
      let kx = 0;
      let ky = 0;
      if (keysDown.has('w') || keysDown.has('arrowup')) { kx -= 1; ky -= 1; }
      if (keysDown.has('s') || keysDown.has('arrowdown')) { kx += 1; ky += 1; }
      if (keysDown.has('a') || keysDown.has('arrowleft')) { kx -= 1; ky += 1; }
      if (keysDown.has('d') || keysDown.has('arrowright')) { kx += 1; ky -= 1; }

      if (kx !== 0 || ky !== 0) {
        const len = Math.hypot(kx, ky);
        const nx = player.x + (kx / len) * spd * dt;
        const ny = player.y + (ky / len) * spd * dt;
        player.targetX = nx;
        player.targetY = ny;
        pendingTargetMonster = null;
        pendingInteractProp = null;
        if (isTileWalkable(map, nx, ny, hero)) {
          player.x = nx;
          player.y = ny;
          player.isMoving = true;
          player.walkPhase += dt * 13;
          player.facing = (kx - ky) >= 0 ? 1 : -1;
        }
      } else {
        const dx = player.targetX - player.x;
        const dy = player.targetY - player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.12) {
          const step = Math.min(dist, spd * dt);
          const nx = player.x + (dx / dist) * step;
          const ny = player.y + (dy / dist) * step;
          if (isTileWalkable(map, nx, ny, hero)) {
            player.x = nx;
            player.y = ny;
            player.isMoving = true;
            player.walkPhase += dt * 13;
            player.facing = (dx - dy) >= 0 ? 1 : -1;
          } else {
            // Try sliding along one axis
            if (isTileWalkable(map, nx, player.y, hero)) player.x = nx;
            else if (isTileWalkable(map, player.x, ny, hero)) player.y = ny;
            else {
              const tTile = map.tiles[Math.floor(ny)] && map.tiles[Math.floor(ny)][Math.floor(nx)];
              if (tTile === 'water' && !hero.canEnterWater) {
                showToast('🌊 Only Alicia can swim in water! Switch hero at the Barn Campfire.', 2.8);
              }
              player.targetX = player.x;
              player.targetY = player.y;
              player.isMoving = false;
            }
          }
        } else {
          player.isMoving = false;
        }
      }

      // Check pending monster engagement
      if (pendingTargetMonster && pendingTargetMonster.alive) {
        if (Math.hypot(pendingTargetMonster.x - player.x, pendingTargetMonster.y - player.y) < 3.4) {
          const tgt = pendingTargetMonster;
          pendingTargetMonster = null;
          player.isMoving = false;
          startCombat(tgt);
        }
      }

      // Check pending prop interaction
      if (pendingInteractProp) {
        if (Math.hypot(pendingInteractProp.x - player.x, pendingInteractProp.y - player.y) < 2.6) {
          const prop = pendingInteractProp;
          pendingInteractProp = null;
          triggerPropInteract(prop);
        }
      }

      // Auto-pickup Gold when walking right over it
      for (let i = lootDrops.length - 1; i >= 0; i--) {
        if (lootDrops[i].kind === 'gold' && Math.hypot(lootDrops[i].x - player.x, lootDrops[i].y - player.y) < 0.95) {
          pickupLoot(i);
        }
      }

      // Gentle ambient monster idle wandering
      for (const m of map.monsters) {
        if (!m.alive || m.kind === 'boss') continue;
        const speed = m.kind === 'drone' ? 0.55 : 0.4;
        const tx = m.homeX + Math.cos(timeSec * 0.5 + m.wanderPhase) * 1.4;
        const ty = m.homeY + Math.sin(timeSec * 0.45 + m.wanderPhase) * 1.4;
        m.x += (tx - m.x) * dt * speed;
        m.y += (ty - m.y) * dt * speed;
      }
    }

    // Smooth camera tracking (midpoint between hero & monster during Split-Screen Combat!)
    if (map && canvasEl && ctx) {
      let focusX = player.x;
      let focusY = player.y;
      if (combat && combat.monster) {
        focusX = (player.x + combat.monster.x) / 2;
        focusY = (player.y + combat.monster.y) / 2;
      }
      const targetCam = isoToScreen(focusX, focusY, 0, 0, 0, 0, 0);
      camX += (targetCam.x - camX) * Math.min(1, dt * 8);
      camY += (targetCam.y - camY) * Math.min(1, dt * 8);

      // Clean expired FX
      fxList = fxList.filter(f => (timeSec - f.startTime) < f.duration);

      hitboxes = renderIsometricWorld(ctx, canvasEl.width, canvasEl.height, {
        map,
        player,
        hero: getHero(),
        equippedWeapon: save.equippedWeapon,
        lootDrops,
        fxList,
        combat,
        camX,
        camY,
        timeSec
      });

      if (minimapCtx && minimapEl) {
        renderMinimap(minimapCtx, minimapEl.width, minimapEl.height, { map, player, lootDrops });
      }
    }

    rafId = requestAnimationFrame(tick);
  }

  function triggerPropInteract(prop) {
    if (!prop || !prop.interact) return;
    SFX.tap();
    if (prop.interact === 'trading_table') {
      tradingTab = 'buy';
      activeModal = 'trading';
      renderShell();
    } else if (prop.interact === 'hero_switcher') {
      activeModal = 'heroes';
      renderShell();
    } else if (prop.interact === 'world_map') {
      activeModal = 'map';
      renderShell();
    } else if (prop.interact === 'return_barn') {
      enterLand('barn');
    }
  }

  function handleCanvasPointer(e) {
    if (!canvasEl || !map || combat || activeModal) return;
    const rect = canvasEl.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvasEl.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvasEl.height / rect.height);

    // 1. Check Loot Drop ground labels first!
    for (let i = hitboxes.lootHitboxes.length - 1; i >= 0; i--) {
      const hb = hitboxes.lootHitboxes[i];
      if (sx >= hb.x && sx <= hb.x + hb.w && sy >= hb.y && sy <= hb.y + hb.h) {
        const idx = lootDrops.indexOf(hb.drop);
        if (idx >= 0) pickupLoot(idx);
        return;
      }
    }

    // 2. Check Monsters!
    for (let i = hitboxes.monsterHitboxes.length - 1; i >= 0; i--) {
      const hb = hitboxes.monsterHitboxes[i];
      if (sx >= hb.x && sx <= hb.x + hb.w && sy >= hb.y && sy <= hb.y + hb.h) {
        SFX.tap();
        const m = hb.monster;
        if (Math.hypot(m.x - player.x, m.y - player.y) < 3.6) {
          startCombat(m);
        } else {
          pendingTargetMonster = m;
          player.targetX = m.x;
          player.targetY = m.y;
        }
        return;
      }
    }

    // 3. Check Portals!
    for (const hb of hitboxes.portalHitboxes) {
      if (sx >= hb.x && sx <= hb.x + hb.w && sy >= hb.y && sy <= hb.y + hb.h) {
        enterLand(hb.portal.targetLandId);
        return;
      }
    }

    // 4. Check Barn / Waypoint Interactive Props!
    for (const hb of hitboxes.propHitboxes) {
      if (sx >= hb.x && sx <= hb.x + hb.w && sy >= hb.y && sy <= hb.y + hb.h) {
        if (Math.hypot(hb.prop.x - player.x, hb.prop.y - player.y) < 3.2) {
          triggerPropInteract(hb.prop);
        } else {
          pendingInteractProp = hb.prop;
          player.targetX = hb.prop.x;
          player.targetY = hb.prop.y + 1.4;
        }
        return;
      }
    }

    // 5. Move Hero Cat to clicked isometric ground tile
    const iso = screenToIso(sx, sy, camX, camY, canvasEl.width, canvasEl.height);
    pendingTargetMonster = null;
    pendingInteractProp = null;
    const hero = getHero();
    const tx = Math.floor(iso.wx);
    const ty = Math.floor(iso.wy);
    const clickedTile = map.tiles[ty] && map.tiles[ty][tx];
    if (clickedTile === 'water' && !hero.canEnterWater) {
      SFX.oops();
      showToast('🌊 Only Alicia can go into the water! Switch to Alicia at the Barn Campfire.', 3.2);
      return;
    }
    player.targetX = iso.wx;
    player.targetY = iso.wy;
  }

  // ================= UI RENDERING =================
  function buildCombatPanelHTML() {
    if (!combat || !combat.monster || !combat.puzzle) return '';
    const m = combat.monster;
    const puz = combat.puzzle;
    const hpPct = Math.round((m.hp / m.maxHp) * 100);
    const w = save.equippedWeapon;
    const rar = RARITIES[w.rarity] || RARITIES.white;
    const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || { icon: '🗡️', name: 'Weapon' };
    const heroId = save.selectedHeroId;
    const hasEagleEye = heroId === 'misty' && getSkillRank(save, 'misty', 'eagle_eye') > 0;
    const activeSkills = getActiveSkillsForHero().filter(s => s.rank > 0);
    const bossPhase = m.kind === 'boss'
      ? (GOMA_BOSS.phases.find(p => m.hp >= p.minHp) || GOMA_BOSS.phases[GOMA_BOSS.phases.length - 1])
      : null;

    const displayName = m.isTrueGoldDrone
      ? '✨ Radiant Gold Drone (Unlabelled!)'
      : (m.paintedGold ? `🎨 ${m.name} (Painted Gold!)` : m.name);

    return `
      <aside class="sm2-combat-panel" aria-label="Combat Math Panel">
        <div class="sm2-combat-header">
          <div>
            <div class="sm2-combat-kicker">
              ${puz.isFinalBlow ? '<span class="sm2-final-blow-badge">⚡ FINAL BLOW PUZZLE!</span>' : `<span class="sm2-diff-badge">Difficulty ${puz.difficulty.toFixed(1)} / 10</span>`}
              <span class="sm2-cat-badge">${escapeHtml(puz.categoryLabel)}</span>
            </div>
            <h3 class="sm2-monster-title">${escapeHtml(displayName)}</h3>
            ${bossPhase ? `<div class="sm2-boss-phase" style="color:${bossPhase.color}">${escapeHtml(bossPhase.name)}</div>` : ''}
          </div>
          <button type="button" class="sm2-mini-btn" data-sm2-action="retreat">🏃 Retreat</button>
        </div>

        <div class="sm2-monster-hp-wrap">
          <div class="sm2-monster-hp-meta">
            <span>👁️ Weak-Spot Eye Target</span>
            <strong>${m.hp} / ${m.maxHp} Shots Left</strong>
          </div>
          <div class="sm2-monster-hp-track">
            <div class="sm2-monster-hp-fill" style="width:${hpPct}%"></div>
          </div>
        </div>

        <div class="sm2-weapon-strip">
          <span style="color:${rar.color}; font-weight:800;">${wt.icon} ${escapeHtml(w.name)}</span>
          ${combat.shieldCharges > 0 ? `<span class="sm2-buff-pill">🛡️ Shield ×${combat.shieldCharges}</span>` : ''}
          ${combat.berserkCharges > 0 ? `<span class="sm2-buff-pill">🦁 Crit ×${combat.berserkCharges}</span>` : ''}
          ${combat.guidingCharges > 0 ? `<span class="sm2-buff-pill">🔦 Eye-Lock ×${combat.guidingCharges}</span>` : ''}
          ${combat.streak >= 2 ? `<span class="sm2-streak-pill">🔥 ${combat.streak} Streak</span>` : ''}
        </div>

        <div class="sm2-puzzle-card ${puz.isFinalBlow ? 'final-blow' : ''}">
          <div class="sm2-puzzle-prompt">${escapeHtml(puz.prompt)}</div>
          ${puz.subPrompt ? `<div class="sm2-puzzle-sub">${escapeHtml(puz.subPrompt)}</div>` : ''}
          ${combat.hintRevealed ? `<div class="sm2-puzzle-hint">💡 ${escapeHtml(puz.hint)}</div>` : ''}
          ${hasEagleEye && !combat.hintRevealed ? `<button type="button" class="sm2-hint-btn" data-sm2-action="reveal-hint">👁️ Eagle Eye Hint</button>` : ''}
        </div>

        ${combat.feedback ? `
          <div class="sm2-combat-feedback ${combat.feedback.ok ? 'ok' : 'err'}">
            ${escapeHtml(combat.feedback.text)}
          </div>
        ` : ''}

        ${puz.inputType === 'choice' ? `
          <div class="sm2-choices-grid">
            ${puz.choices.map((c, idx) => `
              <button type="button" class="sm2-choice-btn" data-sm2-action="submit-choice" data-val="${escapeHtml(c.value)}">
                <span class="sm2-choice-key">${idx + 1}</span>
                <span>${escapeHtml(c.label)}</span>
              </button>
            `).join('')}
          </div>
        ` : `
          <div class="sm2-numpad-wrap">
            <div class="sm2-answer-display" id="sm2-answer-display">${escapeHtml(answerBuffer || 'Type answer…')}</div>
            <div class="sm2-keypad-grid">
              ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `
                <button type="button" class="sm2-key-btn" data-sm2-action="key-digit" data-digit="${n}">${n}</button>
              `).join('')}
              <button type="button" class="sm2-key-btn util" data-sm2-action="key-back">⌫</button>
              <button type="button" class="sm2-key-btn" data-sm2-action="key-digit" data-digit="0">0</button>
              <button type="button" class="sm2-key-btn strike" data-sm2-action="key-submit">⚔️ Strike!</button>
            </div>
          </div>
        `}

        ${activeSkills.length > 0 ? `
          <div class="sm2-combat-skills">
            ${activeSkills.map((s, idx) => {
              const cd = combat.cooldowns[s.id] || 0;
              const canCast = cd === 0 && player.mana >= s.manaCost;
              return `
                <button type="button" class="sm2-cskill-btn ${canCast ? 'ready' : 'locked'}" data-sm2-action="cast-skill" data-skill-id="${escapeHtml(s.id)}">
                  <span>[${idx + 1}] ${s.icon} ${escapeHtml(s.name)}</span>
                  <small>${cd > 0 ? `CD ${cd}` : `${s.manaCost} MP`}</small>
                </button>
              `;
            }).join('')}
          </div>
        ` : ''}
      </aside>
    `;
  }

  function buildModalHTML() {
    if (!activeModal) return '';
    const hero = getHero();

    if (activeModal === 'heroes') {
      return `
        <div class="sm2-modal-backdrop" data-sm2-action="close-modal">
          <div class="sm2-modal" data-sm2-stop="1">
            <div class="sm2-modal-head">
              <h2>🐱 Choose Your Hero Cat</h2>
              <button type="button" class="sm2-close-btn" data-sm2-action="close-modal">✕</button>
            </div>
            <p class="sm2-modal-sub">All 3 heroes share your Barn Gold, Weapons, &amp; Gold Drone progress — each has their own Diablo II Skill Tree! <strong>Only Alicia can swim in water &amp; enter Sea Drown!</strong></p>
            <div class="sm2-hero-grid">
              ${HEROES.map(h => {
                const isSel = h.id === save.selectedHeroId;
                const branches = SKILL_TREES[h.id].map(b => `${b.icon} ${b.name}`).join(' • ');
                return `
                  <div class="sm2-hero-card ${isSel ? 'selected' : ''}">
                    <img src="${escapeHtml(h.avatar)}" alt="${escapeHtml(h.name)}" class="sm2-hero-avatar" />
                    <h3>${escapeHtml(h.name)}</h3>
                    <div class="sm2-hero-tag">${escapeHtml(h.colorLabel)} • ${escapeHtml(h.archetype)}</div>
                    ${h.canEnterWater ? '<div class="sm2-water-badge">🌊 Can Swim &amp; Enter Sea Drown!</div>' : ''}
                    <p>${escapeHtml(h.tagline)}</p>
                    <div class="sm2-hero-trees">${escapeHtml(branches)}</div>
                    <button type="button" class="sm2-primary-btn" data-sm2-action="pick-hero" data-hero-id="${escapeHtml(h.id)}">
                      ${isSel ? '✓ Active Hero' : `Play as ${escapeHtml(h.name)}`}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (activeModal === 'trading') {
      return `
        <div class="sm2-modal-backdrop" data-sm2-action="close-modal">
          <div class="sm2-modal wide" data-sm2-stop="1">
            <div class="sm2-modal-head">
              <h2>🛒 Barn Trading Table</h2>
              <div class="sm2-gold-pill">🪙 ${save.gold} Gold</div>
              <button type="button" class="sm2-close-btn" data-sm2-action="close-modal">✕</button>
            </div>
            <div class="sm2-tabs">
              <button type="button" class="sm2-tab-btn ${tradingTab === 'buy' ? 'active' : ''}" data-sm2-action="trading-tab" data-tab="buy">🛍️ Buy Weapons &amp; Supplies</button>
              <button type="button" class="sm2-tab-btn ${tradingTab === 'trade' ? 'active' : ''}" data-sm2-action="trading-tab" data-tab="trade">💰 Trade Backpack for Gold (${save.inventory.length})</button>
            </div>

            ${tradingTab === 'buy' ? `
              <div class="sm2-supply-row">
                <button type="button" class="sm2-supply-btn" data-sm2-action="buy-potion">🧪 Health Potion (${POTION_PRICE} Gold) • Belt: ${save.potions}/20</button>
                <button type="button" class="sm2-supply-btn gamble" data-sm2-action="buy-mystery">🎲 Mystery Weapon Box (${MYSTERY_BOX_PRICE} Gold — Chance at 1-of-1 Orange!)</button>
                <button type="button" class="sm2-supply-btn" data-sm2-action="refresh-stock">🔄 New Table Stock (${REFRESH_STOCK_PRICE} Gold)</button>
              </div>
              <div class="sm2-item-grid">
                ${save.merchantStock.map((w, idx) => {
                  const rar = RARITIES[w.rarity] || RARITIES.white;
                  const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || { icon: '🗡️', name: 'Weapon' };
                  return `
                    <div class="sm2-item-card sm2-rarity-${w.rarity}">
                      <div class="sm2-item-top">
                        <span class="sm2-item-icon">${wt.icon}</span>
                        <div>
                          <div class="sm2-item-name" style="color:${rar.color}">${escapeHtml(w.name)}</div>
                          <div class="sm2-item-rar">${escapeHtml(rar.label)} • ${escapeHtml(wt.name)}</div>
                        </div>
                      </div>
                      <div class="sm2-item-affixes">
                        ${(w.affixes || []).length > 0 ? w.affixes.map(a => `<span>• ${escapeHtml(a.label)}</span>`).join('') : `<span>${escapeHtml(wt.perkLabel)}</span>`}
                      </div>
                      <button type="button" class="sm2-buy-btn" data-sm2-action="buy-weapon" data-idx="${idx}">
                        🪙 Buy for ${w.buyPrice} Gold
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : `
              ${save.inventory.length === 0 ? `<p class="sm2-empty">Your backpack is empty! Slay monsters to find weapons to trade for Gold.</p>` : `
                <div class="sm2-item-grid">
                  ${save.inventory.map((w, idx) => {
                    const rar = RARITIES[w.rarity] || RARITIES.white;
                    const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || { icon: '🗡️', name: 'Weapon' };
                    return `
                      <div class="sm2-item-card sm2-rarity-${w.rarity}">
                        <div class="sm2-item-top">
                          <span class="sm2-item-icon">${wt.icon}</span>
                          <div>
                            <div class="sm2-item-name" style="color:${rar.color}">${escapeHtml(w.name)}</div>
                            <div class="sm2-item-rar">${escapeHtml(rar.label)} • ${escapeHtml(wt.name)}</div>
                          </div>
                        </div>
                        <div class="sm2-item-actions">
                          <button type="button" class="sm2-mini-btn" data-sm2-action="equip-weapon" data-idx="${idx}">⚔️ Equip</button>
                          <button type="button" class="sm2-buy-btn" data-sm2-action="trade-weapon" data-idx="${idx}">🪙 Trade +${w.tradeValue}g</button>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            `}
          </div>
        </div>
      `;
    }

    if (activeModal === 'inventory') {
      const eq = save.equippedWeapon;
      const eqRar = RARITIES[eq.rarity] || RARITIES.white;
      const eqWt = WEAPON_TYPES_BY_ID[eq.weaponTypeId] || { icon: '🗡️', name: 'Weapon', perkLabel: '' };
      return `
        <div class="sm2-modal-backdrop" data-sm2-action="close-modal">
          <div class="sm2-modal wide" data-sm2-stop="1">
            <div class="sm2-modal-head">
              <h2>🎒 Gear &amp; Weapons (${save.inventory.length}/${MAX_INVENTORY_SIZE})</h2>
              <div class="sm2-gold-pill">🔥 1-of-1 Orange Uniques: ${save.claimedUniqueIds.length}/${ORANGE_UNIQUES.length}</div>
              <button type="button" class="sm2-close-btn" data-sm2-action="close-modal">✕</button>
            </div>
            <div class="sm2-equipped-box sm2-rarity-${eq.rarity}">
              <div class="sm2-eq-label">EQUIPPED WEAPON</div>
              <div class="sm2-item-top">
                <span class="sm2-item-icon big">${eqWt.icon}</span>
                <div>
                  <div class="sm2-item-name" style="color:${eqRar.color}">${escapeHtml(eq.name)}</div>
                  <div class="sm2-item-rar">${escapeHtml(eqRar.label)} (${escapeHtml(eqRar.desc)}) • ${escapeHtml(eqWt.name)}</div>
                  <div class="sm2-item-lore">${escapeHtml(eq.lore || eqWt.perkLabel)}</div>
                </div>
              </div>
              <div class="sm2-item-affixes">
                <span>• ${escapeHtml(eqWt.perkLabel)}</span>
                ${(eq.affixes || []).map(a => `<span>• ${escapeHtml(a.label)}</span>`).join('')}
              </div>
            </div>

            <div class="sm2-rarity-legend">
              <span style="color:#F8FAFC">⬜ White: Normal</span>
              <span style="color:#60A5FA">🟦 Blue: Rare</span>
              <span style="color:#FACC15">🟨 Yellow: Really Rare</span>
              <span style="color:#FB923C">🟧 Orange: 1 of 1 Unique!</span>
            </div>

            ${save.inventory.length === 0 ? `<p class="sm2-empty">No spare weapons in backpack yet. Defeat drones &amp; bugs or visit the Barn Trading Table!</p>` : `
              <div class="sm2-item-grid">
                ${save.inventory.map((w, idx) => {
                  const rar = RARITIES[w.rarity] || RARITIES.white;
                  const wt = WEAPON_TYPES_BY_ID[w.weaponTypeId] || { icon: '🗡️', name: 'Weapon', perkLabel: '' };
                  return `
                    <div class="sm2-item-card sm2-rarity-${w.rarity}">
                      <div class="sm2-item-top">
                        <span class="sm2-item-icon">${wt.icon}</span>
                        <div>
                          <div class="sm2-item-name" style="color:${rar.color}">${escapeHtml(w.name)}</div>
                          <div class="sm2-item-rar">${escapeHtml(rar.label)} • ${escapeHtml(wt.name)}</div>
                        </div>
                      </div>
                      <div class="sm2-item-affixes">
                        ${(w.affixes || []).length > 0 ? w.affixes.map(a => `<span>• ${escapeHtml(a.label)}</span>`).join('') : `<span>• ${escapeHtml(wt.perkLabel)}</span>`}
                      </div>
                      <button type="button" class="sm2-primary-btn small" data-sm2-action="equip-weapon" data-idx="${idx}">⚔️ Equip Weapon</button>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      `;
    }

    if (activeModal === 'skills') {
      const branches = SKILL_TREES[hero.id] || SKILL_TREES.misty;
      const availPts = getAvailableSkillPoints(save, hero.id);
      const activeBranch = branches[skillBranchIdx] || branches[0];
      return `
        <div class="sm2-modal-backdrop" data-sm2-action="close-modal">
          <div class="sm2-modal wide" data-sm2-stop="1">
            <div class="sm2-modal-head">
              <h2>🌳 ${escapeHtml(hero.name)}’s Skill Tree</h2>
              <div class="sm2-gold-pill">⭐ Skill Points: ${availPts}</div>
              <button type="button" class="sm2-close-btn" data-sm2-action="close-modal">✕</button>
            </div>
            <div class="sm2-tabs">
              ${branches.map((b, idx) => `
                <button type="button" class="sm2-tab-btn ${idx === skillBranchIdx ? 'active' : ''}" data-sm2-action="skill-branch" data-idx="${idx}">
                  ${b.icon} ${escapeHtml(b.name)}
                </button>
              `).join('')}
            </div>
            <div class="sm2-tree-column">
              ${activeBranch.skills.map((s, idx) => {
                const rank = getSkillRank(save, hero.id, s.id);
                const check = canUpgradeSkill(save, hero.id, s.id);
                return `
                  ${idx > 0 ? '<div class="sm2-tree-arrow">⬇</div>' : ''}
                  <div class="sm2-skill-node ${rank > 0 ? 'unlocked' : ''}">
                    <div class="sm2-skill-icon">${s.icon}</div>
                    <div class="sm2-skill-info">
                      <div class="sm2-skill-title">
                        <strong>${escapeHtml(s.name)}</strong>
                        <span class="sm2-skill-type">${s.type === 'active' ? `Active • ${s.manaCost} MP` : 'Passive'}</span>
                        <span class="sm2-skill-rank">Rank ${rank} / ${s.maxRank}</span>
                      </div>
                      <p>${escapeHtml(s.desc)}</p>
                    </div>
                    <button type="button" class="sm2-upgrade-btn ${check.ok ? 'ready' : 'disabled'}" data-sm2-action="upgrade-skill" data-skill-id="${escapeHtml(s.id)}">
                      ${rank >= s.maxRank ? 'MAX' : '+1 Upgrade'}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (activeModal === 'map' || activeModal === 'quest') {
      return `
        <div class="sm2-modal-backdrop" data-sm2-action="close-modal">
          <div class="sm2-modal wide" data-sm2-stop="1">
            <div class="sm2-modal-head">
              <h2>🗺️ Waypoint World Map &amp; Gold Drone Hunt</h2>
              <div class="sm2-gold-pill">🏆 Gold Drones: ${save.goldDronesKilled} / ${GOMA_BOSS.requiredGoldDrones}</div>
              <button type="button" class="sm2-close-btn" data-sm2-action="close-modal">✕</button>
            </div>
            <p class="sm2-modal-sub">Watch closely! Fake <strong>Painted Gold</strong> drones have a label on top showing their real color. <strong>TRUE Gold Drones have NO label!</strong> Defeat all 10 across the 5 lands to open Goma’s Queen Cave!</p>
            <div class="sm2-land-grid">
              ${LANDS.map(l => {
                const check = canEnterLand(l.id, hero, save);
                const isHere = save.currentLandId === l.id;
                const killedHere = save.goldDronesKilledByLand[l.id] || 0;
                const quotaText = l.goldDroneQuota > 0
                  ? `🏆 Gold Drones: ${killedHere}/${l.goldDroneQuota}`
                  : (l.isSafeZone ? '🏠 Safe Zone & Trading Table' : (save.bossCaveUnlocked ? '👑 100-Shot Boss Ready!' : '🔒 Locked (Need 10/10 Gold Drones)'));
                return `
                  <div class="sm2-land-card ${isHere ? 'current' : ''} ${!check.ok ? 'locked' : ''}">
                    <div class="sm2-land-top">
                      <span class="sm2-land-icon">${l.icon}</span>
                      <div>
                        <h3>${escapeHtml(l.name)}</h3>
                        <div class="sm2-land-sub">${escapeHtml(l.subtitle)}</div>
                      </div>
                    </div>
                    <p>${escapeHtml(l.description)}</p>
                    <div class="sm2-land-foot">
                      <span class="sm2-land-quota">${quotaText}</span>
                      <button type="button" class="sm2-primary-btn small" data-sm2-action="warp-land" data-land-id="${escapeHtml(l.id)}" ${isHere ? 'disabled' : ''}>
                        ${isHere ? '📍 You Are Here' : (check.ok ? '🌀 Travel →' : '🔒 Locked')}
                      </button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (activeModal === 'victory') {
      const acc = save.stats.puzzlesAttempted > 0
        ? Math.round((save.stats.puzzlesSolved / save.stats.puzzlesAttempted) * 100)
        : 100;
      return `
        <div class="sm2-modal-backdrop">
          <div class="sm2-modal victory" data-sm2-stop="1">
            <div class="sm2-victory-crown">👑</div>
            <h2>GOMA, THE QUEEN MONSTER IS DEFEATED!!</h2>
            <p class="sm2-modal-sub">All 100 shots landed right in Goma’s Sovereign Eye! You conquered SUPER MEOW TRIANING 2!</p>
            <div class="sm2-victory-stats">
              <div><strong>${save.stats.puzzlesSolved}</strong><span>Math Puzzles Solved</span></div>
              <div><strong>${acc}%</strong><span>Accuracy</span></div>
              <div><strong>${save.stats.monstersSlain}</strong><span>Monsters Defeated</span></div>
              <div><strong>${save.claimedUniqueIds.length}/${ORANGE_UNIQUES.length}</strong><span>Orange Uniques</span></div>
              <div><strong>Lv.${save.heroLevel}</strong><span>Final Hero Level</span></div>
              <div><strong>${save.gomaVictories + 1}</strong><span>Total Queen Wins</span></div>
            </div>
            <button type="button" class="sm2-primary-btn big" data-sm2-action="restart-adventure">
              🔄 Restart New Adventure!
            </button>
          </div>
        </div>
      `;
    }

    return '';
  }

  function updateTopAndBottomHud() {
    if (!mountEl) return;
    const goldEl = mountEl.querySelector('#sm2-hud-gold');
    if (goldEl) goldEl.textContent = `🪙 ${save.gold}`;
    const qEl = mountEl.querySelector('#sm2-hud-quest');
    if (qEl) qEl.textContent = save.bossCaveUnlocked
      ? '🕳️ Goma’s Cave OPEN!'
      : `🏆 Gold Drones: ${save.goldDronesKilled}/${GOMA_BOSS.requiredGoldDrones}`;
    updateBottomHud();
  }

  function updateBottomHud() {
    if (!mountEl) return;
    const stats = getStats();
    const hpPct = Math.round((player.hp / Math.max(1, stats.maxHp)) * 100);
    const mpPct = Math.round((player.mana / Math.max(1, stats.maxMana)) * 100);
    const xpPct = Math.round((save.xp / Math.max(1, save.xpToNext)) * 100);

    const hpFill = mountEl.querySelector('#sm2-life-fill');
    const hpTxt = mountEl.querySelector('#sm2-life-txt');
    if (hpFill) hpFill.style.height = `${hpPct}%`;
    if (hpTxt) hpTxt.textContent = `${Math.round(player.hp)}/${stats.maxHp}`;

    const mpFill = mountEl.querySelector('#sm2-mana-fill');
    const mpTxt = mountEl.querySelector('#sm2-mana-txt');
    if (mpFill) mpFill.style.height = `${mpPct}%`;
    if (mpTxt) mpTxt.textContent = `${Math.round(player.mana)}/${stats.maxMana}`;

    const xpFill = mountEl.querySelector('#sm2-xp-fill');
    if (xpFill) xpFill.style.width = `${xpPct}%`;

    const potBtn = mountEl.querySelector('#sm2-potion-count');
    if (potBtn) potBtn.textContent = String(save.potions);
  }

  function renderCombatPanelOnly() {
    const slot = mountEl && mountEl.querySelector('#sm2-combat-slot');
    if (!slot) return;
    slot.innerHTML = buildCombatPanelHTML();
  }

  function resizeCanvas() {
    if (!canvasEl) return;
    const parent = canvasEl.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    const w = Math.max(320, Math.floor(rect.width || 800));
    const h = Math.max(260, Math.floor(rect.height || 520));
    if (canvasEl.width !== w || canvasEl.height !== h) {
      canvasEl.width = w;
      canvasEl.height = h;
    }
  }

  function renderShell() {
    if (!mountEl) return;
    const hero = getHero();
    const land = getLandById(save.currentLandId);
    const stats = getStats();
    const hpPct = Math.round((player.hp / Math.max(1, stats.maxHp)) * 100);
    const mpPct = Math.round((player.mana / Math.max(1, stats.maxMana)) * 100);
    const xpPct = Math.round((save.xp / Math.max(1, save.xpToNext)) * 100);
    const availSkillPts = getAvailableSkillPoints(save, hero.id);
    const eq = save.equippedWeapon;
    const eqRar = RARITIES[eq.rarity] || RARITIES.white;
    const eqWt = WEAPON_TYPES_BY_ID[eq.weaponTypeId] || { icon: '🗡️' };
    const activeSkills = getActiveSkillsForHero();

    mountEl.innerHTML = `
      <header class="sm2-topbar">
        <div class="sm2-top-left">
          <button type="button" class="sm2-pill-btn" data-sm2-action="exit-arcade">← Arcade</button>
          <div class="sm2-title-chip">
            <strong>${escapeHtml(GAME_TITLE)}</strong>
            <span>${escapeHtml(land.icon)} ${escapeHtml(land.name)}</span>
          </div>
        </div>
        <div class="sm2-top-right">
          <button type="button" class="sm2-quest-btn ${save.bossCaveUnlocked ? 'ready' : ''}" id="sm2-hud-quest" data-sm2-action="open-map">
            ${save.bossCaveUnlocked ? '🕳️ Goma’s Cave OPEN!' : `🏆 Gold Drones: ${save.goldDronesKilled}/${GOMA_BOSS.requiredGoldDrones}`}
          </button>
          <div class="sm2-gold-chip" id="sm2-hud-gold">🪙 ${save.gold}</div>
          <div class="sm2-hero-chip" data-sm2-action="open-heroes" role="button" tabindex="0">
            <img src="${escapeHtml(hero.avatar)}" alt="${escapeHtml(hero.name)}" />
            <span>${escapeHtml(hero.name)} • Lv.${save.heroLevel}</span>
          </div>
          <button type="button" class="sm2-pill-btn" data-sm2-action="toggle-sound">${isSoundEnabled() ? '🔊' : '🔇'}</button>
        </div>
      </header>

      <main class="sm2-stage ${combat ? 'in-combat' : ''}">
        <div class="sm2-canvas-pane">
          <canvas id="sm2-canvas" class="sm2-canvas"></canvas>
          <canvas id="sm2-minimap" class="sm2-minimap" width="132" height="132"></canvas>
          <div id="sm2-toast" class="sm2-toast ${toastUntil > timeSec ? '' : 'hidden'}">${escapeHtml(toastText)}</div>
          ${!combat ? `
            <div class="sm2-controls-hint">
              Click ground or WASD to move • Click monsters to fight • Click loot labels to pick up${land.isSafeZone ? ' • Click 🛒 Trading Table to Buy &amp; Trade!' : ''}
            </div>
          ` : ''}
        </div>
        <div id="sm2-combat-slot" class="sm2-combat-slot ${combat ? '' : 'hidden'}">
          ${buildCombatPanelHTML()}
        </div>
      </main>

      <footer class="sm2-bottom-hud">
        <div class="sm2-xp-bar"><div id="sm2-xp-fill" class="sm2-xp-fill" style="width:${xpPct}%"></div></div>
        <div class="sm2-hud-row">
          <div class="sm2-orb life" title="Hero Life">
            <div id="sm2-life-fill" class="sm2-orb-fill life" style="height:${hpPct}%"></div>
            <div class="sm2-orb-label">
              <span>HP</span>
              <strong id="sm2-life-txt">${Math.round(player.hp)}/${stats.maxHp}</strong>
            </div>
          </div>

          <div class="sm2-hotbar">
            <button type="button" class="sm2-slot weapon sm2-rarity-${eq.rarity}" data-sm2-action="open-inventory" title="Equipped Weapon">
              <span class="sm2-slot-icon">${eqWt.icon}</span>
              <small style="color:${eqRar.color}">${escapeHtml(eq.name.slice(0, 11))}</small>
            </button>
            <button type="button" class="sm2-slot" data-sm2-action="drink-potion" title="Health Potion [Q]">
              <span class="sm2-slot-key">Q</span>
              <span class="sm2-slot-icon">🧪</span>
              <small id="sm2-potion-count">${save.potions}</small>
            </button>
            <button type="button" class="sm2-slot" data-sm2-action="town-portal" title="Town Portal [T]">
              <span class="sm2-slot-key">T</span>
              <span class="sm2-slot-icon">🌀</span>
              <small>${save.currentLandId === 'barn' ? 'Map' : 'Barn'}</small>
            </button>

            <div class="sm2-slot-divider"></div>

            ${activeSkills.map((s, idx) => `
              <button type="button" class="sm2-slot skill ${s.rank > 0 ? 'unlocked' : 'locked'}" data-sm2-action="cast-skill" data-skill-id="${escapeHtml(s.id)}" title="${escapeHtml(s.name)}">
                <span class="sm2-slot-key">${idx + 1}</span>
                <span class="sm2-slot-icon">${s.icon}</span>
                <small>${s.rank > 0 ? `${s.manaCost}m` : '🔒'}</small>
              </button>
            `).join('')}

            <div class="sm2-slot-divider"></div>

            <button type="button" class="sm2-nav-btn" data-sm2-action="open-inventory">🎒 Gear</button>
            <button type="button" class="sm2-nav-btn ${availSkillPts > 0 ? 'pulse' : ''}" data-sm2-action="open-skills">
              🌳 Skills ${availSkillPts > 0 ? `<span class="sm2-badge">${availSkillPts}</span>` : ''}
            </button>
            <button type="button" class="sm2-nav-btn" data-sm2-action="open-map">🗺️ Map</button>
            ${save.currentLandId === 'barn' ? '<button type="button" class="sm2-nav-btn gold" data-sm2-action="open-trading">🛒 Table</button>' : ''}
          </div>

          <div class="sm2-orb mana" title="Focus Mana (recharges on every math hit!)">
            <div id="sm2-mana-fill" class="sm2-orb-fill mana" style="height:${mpPct}%"></div>
            <div class="sm2-orb-label">
              <span>MP</span>
              <strong id="sm2-mana-txt">${Math.round(player.mana)}/${stats.maxMana}</strong>
            </div>
          </div>
        </div>
      </footer>

      ${buildModalHTML()}
    `;

    canvasEl = mountEl.querySelector('#sm2-canvas');
    ctx = canvasEl && canvasEl.getContext ? canvasEl.getContext('2d') : null;
    minimapEl = mountEl.querySelector('#sm2-minimap');
    minimapCtx = minimapEl && minimapEl.getContext ? minimapEl.getContext('2d') : null;
    if (canvasEl && typeof canvasEl.addEventListener === 'function') {
      canvasEl.addEventListener('pointerdown', handleCanvasPointer);
    }
    resizeCanvas();
  }

  function handleClick(e) {
    if (!active) return false;
    const target = e.target && typeof e.target.closest === 'function' ? e.target : null;
    if (!target) return false;

    const actionEl = target.closest('[data-sm2-action]');
    if (!actionEl) {
      if (target.closest('[data-sm2-stop]')) return true;
      return false;
    }

    const action = actionEl.dataset.sm2Action;
    switch (action) {
      case 'exit-arcade':
        SFX.tap();
        close();
        if (onExitToArcade) onExitToArcade();
        return true;
      case 'toggle-sound':
        if (onToggleSound) onToggleSound();
        renderShell();
        return true;
      case 'close-modal':
        if (target === actionEl || actionEl.classList.contains('sm2-close-btn')) {
          SFX.tap();
          activeModal = null;
          renderShell();
        }
        return true;
      case 'open-heroes':
        SFX.tap();
        activeModal = 'heroes';
        renderShell();
        return true;
      case 'pick-hero': {
        const hid = actionEl.dataset.heroId;
        if (hid && hid !== save.selectedHeroId) {
          save.selectedHeroId = hid;
          const hero = getHero();
          if (save.currentLandId === 'sea_drown' && !hero.canEnterWater) {
            enterLand('barn');
            showToast(`Switched to ${hero.name} and returned to the Barn (Sea Drown is Alicia-only!).`, 3.4);
          } else {
            const st = getStats();
            player.hp = Math.min(st.maxHp, player.hp);
            player.mana = Math.min(st.maxMana, player.mana);
            persist();
            showToast(`🐱 Now playing as ${hero.name} (${hero.archetype})!`, 2.6);
          }
        }
        SFX.correct(false);
        activeModal = null;
        renderShell();
        return true;
      }
      case 'open-trading':
        SFX.tap();
        tradingTab = 'buy';
        activeModal = 'trading';
        renderShell();
        return true;
      case 'trading-tab':
        SFX.tap();
        tradingTab = actionEl.dataset.tab === 'trade' ? 'trade' : 'buy';
        renderShell();
        return true;
      case 'buy-weapon': {
        const res = buyMerchantWeapon(save, Number(actionEl.dataset.idx));
        if (res.ok) {
          SM2_SFX.goldClink();
          showToast(`🛍️ Bought ${res.item.name}! Open 🎒 Gear to equip it!`, 3.0);
          persist();
          renderShell();
        } else {
          SFX.oops();
          showToast(res.reason, 3.0);
        }
        return true;
      }
      case 'trade-weapon': {
        const res = tradeWeaponForGold(save, Number(actionEl.dataset.idx));
        if (res.ok) {
          SM2_SFX.goldClink();
          showToast(`🪙 Traded ${res.item.name} for +${res.goldGained} Gold!`, 2.8);
          persist();
          renderShell();
        }
        return true;
      }
      case 'buy-potion': {
        const res = buyPotion(save);
        if (res.ok) { SM2_SFX.goldClink(); persist(); renderShell(); }
        else { SFX.oops(); showToast(res.reason, 2.6); }
        return true;
      }
      case 'buy-mystery': {
        const res = buyMysteryBox(save);
        if (res.ok) {
          SM2_SFX.lootDrop(res.item.rarity);
          showToast(`🎲 Mystery Box revealed [${RARITIES[res.item.rarity].label}] ${res.item.name}!`, 4.0);
          persist();
          renderShell();
        } else {
          SFX.oops();
          showToast(res.reason, 2.8);
        }
        return true;
      }
      case 'refresh-stock': {
        const res = refreshMerchantStock(save);
        if (res.ok) { SFX.tap(); persist(); renderShell(); }
        else { SFX.oops(); showToast(res.reason, 2.6); }
        return true;
      }
      case 'open-inventory':
        SFX.tap();
        activeModal = 'inventory';
        renderShell();
        return true;
      case 'equip-weapon': {
        const res = equipInventoryWeapon(save, Number(actionEl.dataset.idx));
        if (res.ok) {
          SM2_SFX.weaponHit();
          showToast(`⚔️ Equipped ${res.equipped.name}!`, 2.4);
          persist();
          renderShell();
        }
        return true;
      }
      case 'open-skills':
        SFX.tap();
        skillBranchIdx = 0;
        activeModal = 'skills';
        renderShell();
        return true;
      case 'skill-branch':
        SFX.tap();
        skillBranchIdx = Number(actionEl.dataset.idx) || 0;
        renderShell();
        return true;
      case 'upgrade-skill': {
        const res = upgradeSkill(save, save.selectedHeroId, actionEl.dataset.skillId);
        if (res.ok) {
          SM2_SFX.levelUp();
          persist();
          renderShell();
        } else {
          SFX.oops();
          showToast(res.reason, 2.8);
        }
        return true;
      }
      case 'open-map':
        SFX.tap();
        activeModal = 'map';
        renderShell();
        return true;
      case 'warp-land': {
        const lid = actionEl.dataset.landId;
        activeModal = null;
        if (!enterLand(lid)) renderShell();
        return true;
      }
      case 'drink-potion':
        drinkPotion();
        return true;
      case 'town-portal':
        castTownPortal();
        return true;
      case 'cast-skill':
        castActiveSkill(actionEl.dataset.skillId);
        return true;
      case 'retreat':
        SFX.tap();
        combat = null;
        renderShell();
        showToast('🏃 Retreated from combat!', 2.0);
        return true;
      case 'reveal-hint':
        if (combat) {
          SFX.tap();
          combat.hintRevealed = true;
          renderCombatPanelOnly();
        }
        return true;
      case 'submit-choice':
        submitCombatAnswer(actionEl.dataset.val);
        return true;
      case 'key-digit':
        if (answerBuffer.length < 5) {
          SFX.tap();
          answerBuffer += actionEl.dataset.digit;
          const d = mountEl.querySelector('#sm2-answer-display');
          if (d) d.textContent = answerBuffer;
        }
        return true;
      case 'key-back':
        if (answerBuffer.length > 0) {
          SFX.tap();
          answerBuffer = answerBuffer.slice(0, -1);
          const d = mountEl.querySelector('#sm2-answer-display');
          if (d) d.textContent = answerBuffer || 'Type answer…';
        }
        return true;
      case 'key-submit':
        if (answerBuffer.length > 0) submitCombatAnswer(answerBuffer);
        return true;
      case 'restart-adventure':
        SFX.hatchFanfare();
        save = restartAdventure(save, { recordVictory: true });
        activeModal = null;
        returnPortal = null;
        persist();
        enterLand('barn');
        showToast(`🌟 New Adventure Started! Total Queen Victories: ${save.gomaVictories}`, 4.2);
        return true;
      default:
        return false;
    }
  }

  function handleKeyDown(e) {
    if (!active) return false;
    const k = e.key;
    const kl = k.toLowerCase();

    if (k === 'Escape') {
      if (activeModal && activeModal !== 'victory') {
        activeModal = null;
        renderShell();
        return true;
      }
      return false;
    }

    if (combat && combat.puzzle) {
      if (combat.puzzle.inputType === 'choice') {
        const idx = Number(k) - 1;
        if (idx >= 0 && idx < combat.puzzle.choices.length) {
          e.preventDefault();
          submitCombatAnswer(combat.puzzle.choices[idx].value);
          return true;
        }
      } else {
        if (/^[0-9]$/.test(k)) {
          e.preventDefault();
          if (answerBuffer.length < 5) {
            answerBuffer += k;
            const d = mountEl.querySelector('#sm2-answer-display');
            if (d) d.textContent = answerBuffer;
          }
          return true;
        }
        if (k === 'Backspace') {
          e.preventDefault();
          answerBuffer = answerBuffer.slice(0, -1);
          const d = mountEl.querySelector('#sm2-answer-display');
          if (d) d.textContent = answerBuffer || 'Type answer…';
          return true;
        }
        if (k === 'Enter' && answerBuffer.length > 0) {
          e.preventDefault();
          submitCombatAnswer(answerBuffer);
          return true;
        }
      }
      if (kl === 'q') { e.preventDefault(); drinkPotion(); return true; }
      return true;
    }

    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(kl)) {
      keysDown.add(kl);
      return true;
    }
    if (kl === 'q') { drinkPotion(); return true; }
    if (kl === 't') { castTownPortal(); return true; }
    if (kl === 'i') { activeModal = activeModal === 'inventory' ? null : 'inventory'; renderShell(); return true; }
    if (kl === 'k') { activeModal = activeModal === 'skills' ? null : 'skills'; renderShell(); return true; }
    if (kl === 'm') { activeModal = activeModal === 'map' ? null : 'map'; renderShell(); return true; }
    return false;
  }

  function handleKeyUp(e) {
    keysDown.delete(e.key.toLowerCase());
  }

  function open() {
    if (active) return;
    active = true;
    save = loadSuperMeow2Save();
    if (mountEl) mountEl.classList.remove('hidden');
    const st = getStats();
    player.hp = st.maxHp;
    player.mana = st.maxMana;
    map = buildLandMap(save.currentLandId || 'barn', save);
    player.x = map.spawn.x;
    player.y = map.spawn.y;
    player.targetX = map.spawn.x;
    player.targetY = map.spawn.y;
    const origin = isoToScreen(player.x, player.y, 0, 0, 0, 0, 0);
    camX = origin.x;
    camY = origin.y;
    activeModal = null;
    combat = null;
    renderShell();
    if (typeof window !== 'undefined') {
      window.addEventListener('keyup', handleKeyUp);
    }
    lastFrameMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(tick);
    }
  }

  function close() {
    active = false;
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('keyup', handleKeyUp);
    }
    keysDown.clear();
    combat = null;
    activeModal = null;
    if (mountEl) {
      mountEl.classList.add('hidden');
      mountEl.innerHTML = '';
    }
  }

  return {
    open,
    close,
    isActive: () => active,
    handleClick,
    handleKeyDown,
    handleResize: resizeCanvas
  };
}
