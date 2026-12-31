import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES, getGameById } from '../src/games/registry.js';
import { MULTIPLICATION_FACTS_GAME } from '../src/games/multiplication-facts/index.js';
import {
  createSprintQuestionDeck,
  buildRoundQuestions,
  getModePairs
} from '../src/games/multiplication-facts/generators/index.js';
import {
  applySprintCompletion,
  computeSprintPaceTelemetry,
  formatSprintTimeMs,
  getNextSprintMilestone,
  getSprintMilestones
} from '../src/shared/progression.js';
import {
  FAMILY_STORAGE_KEY,
  createDefaultFamilyState,
  encodeBackupCode,
  getGameSave,
  importBackupPayload,
  loadFamilyState,
  normalizeFamilyState
} from '../src/shared/storage.js';
import { renderGameHubShell } from '../src/shared/views/game-hub-view.js';
import { renderArcadeView } from '../src/shared/views/arcade-view.js';
import { createArenaController } from '../src/shared/views/arena-view.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('Multiplication Facts is registered in grade3 with 4-minute goal, Colossal Darkstalker, 18 Diablo II (4:55 -> 3:30) and 18 Warrior Cats (3:25 -> 2:00) milestones', () => {
  assert.ok(GAMES.some(g => g.id === 'multiplication-facts'));
  assert.equal(getGameById('multiplication-facts'), MULTIPLICATION_FACTS_GAME);
  assert.equal(MULTIPLICATION_FACTS_GAME.assignedProfileId, 'grade3');
  assert.equal(MULTIPLICATION_FACTS_GAME.gradeId, 'grade3');
  assert.equal(MULTIPLICATION_FACTS_GAME.gameType, 'timed-sprint');
  assert.equal(MULTIPLICATION_FACTS_GAME.grandPrizeId, 'colossal_darkstalker');
  assert.equal(MULTIPLICATION_FACTS_GAME.grandPrizeModeId, 'mix');
  assert.equal(MULTIPLICATION_FACTS_GAME.grandPrizeGoalFacts, 100);
  assert.equal(MULTIPLICATION_FACTS_GAME.grandPrizeDurationSec, 300);
  assert.equal(MULTIPLICATION_FACTS_GAME.goalDurationSec, 240);
  assert.equal(MULTIPLICATION_FACTS_GAME.goalChampionId, 'd2_tyrael');
  assert.equal(MULTIPLICATION_FACTS_GAME.mythicChampionId, 'd2_diablo');
  assert.equal(MULTIPLICATION_FACTS_GAME.ultimateChampionId, 'wc_firestar');
  assert.equal(MULTIPLICATION_FACTS_GAME.ultimateDurationSec, 120);
  assert.equal(MULTIPLICATION_FACTS_GAME.stopAtGoalFacts, true);

  // 38 total companions: Moonwatcher + Darkstalker (5:00) + 18 Diablo II (4:55 -> 3:30) + 18 Warrior Cats (3:25 -> 2:00)
  assert.equal(MULTIPLICATION_FACTS_GAME.companions.length, 38);
  const seenIds = new Set();
  MULTIPLICATION_FACTS_GAME.companions.forEach((c, idx) => {
    assert.ok(!seenIds.has(c.id), `Duplicate companion id: ${c.id}`);
    seenIds.add(c.id);
    assert.equal(c.orderNum, idx + 1);
    assert.ok(c.name && c.bio && Array.isArray(c.quotes) && c.quotes.length >= 4);
    const imgDiskPath = path.resolve(REPO_ROOT, c.image.split('?')[0].replace(/^\.\//, ''));
    assert.ok(fs.existsSync(imgDiskPath), `Missing companion image on disk: ${c.image}`);
  });

  const starter = MULTIPLICATION_FACTS_GAME.companions.find(c => c.id === 'moonwatcher_coach');
  const colossal = MULTIPLICATION_FACTS_GAME.companions.find(c => c.id === 'colossal_darkstalker');
  const tawnypelt = MULTIPLICATION_FACTS_GAME.companions.find(c => c.id === 'wc_tawnypelt');
  assert.ok(starter && starter.isColossal === false && starter.milestoneSec === null);
  assert.ok(colossal && colossal.isColossal === true && colossal.milestoneSec === 300);
  assert.equal(colossal.image, './assets/multiplication-facts/colossal_darkstalker.jpg');
  assert.ok(tawnypelt && tawnypelt.name === 'Tawnypelt' && tawnypelt.milestoneSec === 205 && tawnypelt.tribe === 'ShadowClan');

  // Verify exact 5-second milestone sequence: 300, 295, 290, ..., 120 (37 milestones)
  const milestones = getSprintMilestones(MULTIPLICATION_FACTS_GAME);
  assert.equal(milestones.length, 37);
  for (let i = 0; i < milestones.length; i++) {
    assert.equal(milestones[i].milestoneSec, 300 - i * 5);
  }
  assert.equal(milestones[0].id, 'colossal_darkstalker');
  assert.equal(milestones[1].id, 'd2_quill_rat');
  assert.equal(milestones.find(m => m.milestoneSec === 240).id, 'd2_tyrael');
  assert.equal(milestones.find(m => m.milestoneSec === 215).id, 'd2_cow_king');
  assert.equal(milestones.find(m => m.milestoneSec === 210).id, 'd2_diablo');
  assert.equal(milestones.find(m => m.milestoneSec === 205).id, 'wc_tawnypelt');
  assert.equal(milestones.find(m => m.milestoneSec === 180).id, 'wc_cinderpelt');
  assert.equal(milestones.find(m => m.milestoneSec === 150).id, 'wc_brambleclaw');
  assert.equal(milestones[milestones.length - 1].id, 'wc_firestar');

  assert.equal(formatSprintTimeMs(240000), '4:00.0');
  assert.equal(formatSprintTimeMs(235400), '3:55.4');
  assert.equal(formatSprintTimeMs(210000), '3:30.0');
  assert.equal(formatSprintTimeMs(120000), '2:00.0');
});

test('createSprintQuestionDeck covers exact 1..12 pools and avoids consecutive identical/commuted repeats across 300+ draws', () => {
  const mixPairs = getModePairs('mix');
  assert.equal(mixPairs.length, 144);

  const mixDeck = createSprintQuestionDeck('mix');
  const firstPassKeys = new Set();
  let prev = null;
  for (let i = 0; i < 320; i++) {
    const q = mixDeck.nextQuestion();
    assert.equal(q.inputType, 'numpad');
    assert.ok(q.a >= 1 && q.a <= 12);
    assert.ok(q.b >= 1 && q.b <= 12);
    assert.equal(q.answer, q.a * q.b);
    assert.equal(q.skillKey, `mult_table_${q.a}`);
    assert.ok(q.explanationHTML.includes(`${q.a} × ${q.b} = ${q.answer}`));
    assert.ok(q.stageHTML.includes('id="slot-main"'));
    if (i < 144) firstPassKeys.add(q.dedupeKey);
    if (prev) {
      const samePair = q.a === prev.a && q.b === prev.b;
      const commutedTwin = q.a === prev.b && q.b === prev.a;
      assert.equal(samePair || commutedTwin, false, `Consecutive repeat: ${prev.a}x${prev.b} -> ${q.a}x${q.b}`);
    }
    prev = q;
  }
  assert.equal(firstPassKeys.size, 144, 'First pass of mix deck must cover all 144 unique facts');

  const expectedByMode = {
    quick_1m: p => p.a >= 1 && p.b <= 12,
    half_2m30: p => p.a >= 1 && p.b <= 12,
    tables_foundation: p => [1, 2, 5, 10].includes(p.a) || [1, 2, 5, 10].includes(p.b),
    tables_core: p => [3, 4, 6].includes(p.a) || [3, 4, 6].includes(p.b),
    tables_tricky: p => [7, 8, 9].includes(p.a) || [7, 8, 9].includes(p.b),
    tables_master: p => [11, 12].includes(p.a) || [11, 12].includes(p.b) || p.a === p.b
  };

  for (const [modeId, predicate] of Object.entries(expectedByMode)) {
    const deck = createSprintQuestionDeck(modeId);
    let last = null;
    for (let i = 0; i < 305; i++) {
      const q = deck.nextQuestion();
      assert.ok(q.a >= 1 && q.a <= 12 && q.b >= 1 && q.b <= 12);
      assert.equal(q.answer, q.a * q.b);
      assert.ok(predicate(q), `Fact ${q.a}x${q.b} out of filter for ${modeId}`);
      if (last) {
        assert.equal((q.a === last.a && q.b === last.b) || (q.a === last.b && q.b === last.a), false);
      }
      last = q;
    }
  }

  const compatRound = buildRoundQuestions('mix');
  assert.equal(compatRound.length, 10);
});

test('computeSprintPaceTelemetry computes Target Pace and Personal Best Ghost status for both countdown and 4:00 count-up modes', () => {
  // Legacy 5:00 countdown mode
  const ahead = computeSprintPaceTelemetry({
    correctSolved: 55,
    elapsedMs: 150000,
    durationSec: 300,
    targetFacts: 100,
    bestPacePerMin: 18,
    bestScore: 90
  });
  assert.equal(ahead.formattedClock, '2:30');
  assert.equal(ahead.targetState, 'ahead');
  assert.equal(ahead.ghostState, 'ahead');
  assert.ok(ahead.paceDelta > 0);
  assert.ok(ahead.ghostDelta > 0);

  const onPaceNoGhost = computeSprintPaceTelemetry({
    correctSolved: 50,
    elapsedMs: 150000,
    durationSec: 300,
    targetFacts: 100,
    bestPacePerMin: 0,
    bestScore: 0
  });
  assert.equal(onPaceNoGhost.targetState, 'on-pace');
  assert.equal(onPaceNoGhost.ghostState, 'no-ghost');

  // New 4:00 goal pace with 5:00 cap and countUp clock
  const ahead4m = computeSprintPaceTelemetry({
    correctSolved: 55,
    elapsedMs: 120000,
    durationSec: 300,
    goalDurationSec: 240,
    countUp: true,
    targetFacts: 100,
    bestPacePerMin: 22,
    bestScore: 100
  });
  assert.equal(ahead4m.formattedClock, '2:00');
  assert.equal(ahead4m.targetState, 'ahead');
  assert.ok(ahead4m.targetStatusText.includes('100-in-4:00'));
  assert.equal(ahead4m.targetPct, 50);

  // Between 4:00 and 5:00 cap: still active for stepping-stone milestones!
  const past4mInCap = computeSprintPaceTelemetry({
    correctSolved: 92,
    elapsedMs: 260000,
    durationSec: 300,
    goalDurationSec: 240,
    countUp: true,
    targetFacts: 100,
    bestPacePerMin: 20,
    bestScore: 100
  });
  assert.equal(past4mInCap.formattedClock, '4:20');
  assert.equal(past4mInCap.formattedRemaining, '0:40');
  assert.equal(past4mInCap.targetState, 'behind');
  assert.ok(past4mInCap.targetStatusText.includes('5:00'));

  const goalMet = computeSprintPaceTelemetry({
    correctSolved: 100,
    elapsedMs: 235000,
    durationSec: 300,
    goalDurationSec: 240,
    countUp: true,
    targetFacts: 100,
    bestPacePerMin: 20,
    bestScore: 100
  });
  assert.equal(goalMet.targetState, 'goal-met');
});

test('applySprintCompletion unlocks Darkstalker at 5:00 and Diablo II milestones from 4:55 down to 3:30 in ascending order and persists across backups', () => {
  const family = createDefaultFamilyState(GAMES);
  const save = getGameSave(family, 'grade3', MULTIPLICATION_FACTS_GAME);
  assert.deepEqual(save.unlockedDragons, ['moonwatcher_coach']);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'colossal_darkstalker');
  assert.equal(save.sprintStats.mix.bestScore, 0);

  // 99 facts in 5:00 unlocks nothing
  const r99 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 99,
    attempted: 101,
    durationSec: 300
  });
  assert.equal(r99.pendingUnlocks.length, 0);
  assert.equal(save.unlockedDragons.includes('colossal_darkstalker'), false);
  assert.equal(save.sprintStats.mix.bestScore, 99);
  assert.equal(save.sprintStats.mix.bestPacePerMin, 19.8);
  assert.equal(r99.isNewBestScore, true);

  // 100 facts in a 2-minute tables sprint unlocks nothing
  const rTables = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'tables_foundation',
    correctSolved: 100,
    attempted: 100,
    durationSec: 120
  });
  assert.equal(rTables.pendingUnlocks.length, 0);
  assert.equal(save.unlockedDragons.includes('colossal_darkstalker'), false);

  // 100 facts in 4:58 (298s) unlocks ONLY Colossal Darkstalker (5:00), NOT Quill Rat (4:55)
  const r458 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 102,
    durationSec: 300,
    elapsedMs: 298000,
    hundredthFactMs: 298000
  });
  assert.deepEqual(r458.pendingUnlocks.map(c => c.id), ['colossal_darkstalker']);
  assert.equal(save.sprintStats.mix.bestHundredMs, 298000);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'd2_quill_rat');

  // 100 facts in 4:44 (284s) unlocks 4:55, 4:50, 4:45 in ascending difficulty order
  const r444 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 101,
    durationSec: 300,
    elapsedMs: 284000,
    hundredthFactMs: 284000
  });
  assert.deepEqual(r444.pendingUnlocks.map(c => c.id), [
    'd2_quill_rat',
    'd2_rakanishu',
    'd2_lightning_scarab'
  ]);
  assert.equal(save.sprintStats.mix.bestHundredMs, 284000);
  assert.ok(r444.pacePerMin > 21, `Expected pace > 21/min, got ${r444.pacePerMin}`);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'd2_deckard_cain');

  // 100 facts in 3:59.5 (239500ms) unlocks through Archangel Tyrael (4:00) & awards Under-4:00 bonus
  const r359 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 239500,
    hundredthFactMs: 239500
  });
  assert.equal(r359.pendingUnlocks[0].id, 'd2_deckard_cain');
  assert.equal(r359.pendingUnlocks[r359.pendingUnlocks.length - 1].id, 'd2_tyrael');
  assert.equal(r359.pendingUnlocks.length, 9);
  assert.ok(r359.breakdown.some(b => b.val === '+3 ⭐'));
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'd2_duriel');

  // 100 facts in 3:30.0 (210000ms) unlocks remaining Diablo II milestones through Cow King (3:35) and Diablo (3:30)
  const r330 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 210000,
    hundredthFactMs: 210000
  });
  assert.deepEqual(r330.pendingUnlocks.map(c => c.id), [
    'd2_duriel',
    'd2_arreat_ancients',
    'd2_mephisto',
    'd2_baal',
    'd2_cow_king',
    'd2_diablo'
  ]);
  assert.equal(save.unlockedDragons.length, 20);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'wc_tawnypelt');
  assert.equal(save.sprintStats.mix.bestHundredMs, 210000);

  // 100 facts in 3:25.0 (205000ms) unlocks ONLY Tawnypelt (3:25)
  const r325 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 205000,
    hundredthFactMs: 205000
  });
  assert.deepEqual(r325.pendingUnlocks.map(c => c.id), ['wc_tawnypelt']);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'wc_ravenpaw');

  // 100 facts in 3:00.0 (180000ms) unlocks Ravenpaw -> Cinderpelt (5 cats)
  const r300 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 180000,
    hundredthFactMs: 180000
  });
  assert.deepEqual(r300.pendingUnlocks.map(c => c.id), [
    'wc_ravenpaw',
    'wc_graystripe',
    'wc_sandstorm',
    'wc_silverstream',
    'wc_cinderpelt'
  ]);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME).id, 'wc_brightheart');

  // 100 facts in 2:00.0 (120000ms) unlocks all remaining 12 Warrior Cats through Firestar (2:00)
  const r200 = applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 120000,
    hundredthFactMs: 120000
  });
  assert.equal(r200.pendingUnlocks.length, 12);
  assert.equal(r200.pendingUnlocks[0].id, 'wc_brightheart');
  assert.equal(r200.pendingUnlocks[r200.pendingUnlocks.length - 1].id, 'wc_firestar');
  assert.equal(save.unlockedDragons.length, 38);
  assert.equal(getNextSprintMilestone(save, MULTIPLICATION_FACTS_GAME), null);
  assert.equal(save.sprintStats.mix.bestHundredMs, 120000);

  // Backup round-trip and normalization preserve sprintStats & all 38 unlocks
  const code = encodeBackupCode(family);
  const restored = importBackupPayload(code, createDefaultFamilyState(GAMES), GAMES);
  assert.equal(restored.ok, true);
  const restoredSave = getGameSave(restored.familyState, 'grade3', MULTIPLICATION_FACTS_GAME);
  assert.equal(restoredSave.sprintStats.mix.bestScore, 100);
  assert.equal(restoredSave.sprintStats.mix.bestHundredMs, 120000);
  assert.equal(restoredSave.unlockedDragons.length, 38);
  assert.ok(restoredSave.unlockedDragons.includes('d2_tyrael'));
  assert.ok(restoredSave.unlockedDragons.includes('d2_cow_king'));
  assert.ok(restoredSave.unlockedDragons.includes('d2_diablo'));
  assert.ok(restoredSave.unlockedDragons.includes('wc_tawnypelt'));
  assert.ok(restoredSave.unlockedDragons.includes('wc_firestar'));

  const normalized = normalizeFamilyState(restored.familyState, GAMES);
  assert.equal(getGameSave(normalized, 'grade3', MULTIPLICATION_FACTS_GAME).unlockedDragons.length, 38);
});

test('Multiplication Facts hub and arcade views render Sanctuary Speed Ladder cleanly across locked, partial, and complete states', () => {
  const family = createDefaultFamilyState(GAMES);
  const save = getGameSave(family, 'grade3', MULTIPLICATION_FACTS_GAME);
  const profile = family.profiles[0];

  const container = { innerHTML: '' };
  renderGameHubShell({
    container,
    gameDef: MULTIPLICATION_FACTS_GAME,
    gameSave: save,
    profile,
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(container.innerHTML.includes('speed-ladder-panel'));
  assert.ok(container.innerHTML.includes('4:55'));
  assert.ok(container.innerHTML.includes('4:00'));
  assert.ok(container.innerHTML.includes('3:30'));
  assert.ok(container.innerHTML.includes('3:25'));
  assert.ok(container.innerHTML.includes('3:00'));
  assert.ok(container.innerHTML.includes('2:00'));
  assert.ok(container.innerHTML.includes('Warrior Cats Clans'));

  // Partial progress (4:42 -> unlocks Darkstalker, Quill Rat, Rakanishu, Lightning Scarab)
  applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 282000,
    hundredthFactMs: 282000
  });
  renderGameHubShell({
    container,
    gameDef: MULTIPLICATION_FACTS_GAME,
    gameSave: save,
    profile,
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(container.innerHTML.includes('4:42.0'));
  assert.ok(container.innerHTML.includes('Deckard Cain'));

  // Arcade view shows Best 100 time and reward count
  const arcadeContainer = { innerHTML: '' };
  renderArcadeView({
    container: arcadeContainer,
    familyState: family,
    games: GAMES
  });
  assert.ok(arcadeContainer.innerHTML.includes('4:42.0'));
  assert.ok(arcadeContainer.innerHTML.includes('5 / 38'));

  // After breaking 3:30, next milestone is Tawnypelt (3:25)
  applySprintCompletion({
    gameSave: save,
    gameDef: MULTIPLICATION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 300,
    elapsedMs: 210000,
    hundredthFactMs: 210000
  });
  renderGameHubShell({
    container,
    gameDef: MULTIPLICATION_FACTS_GAME,
    gameSave: save,
    profile,
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(container.innerHTML.includes('Tawnypelt'));
  assert.ok(container.innerHTML.includes('3:25'));
});

test('Timed sprint auto-submits immediately on correct numpad input without pressing Check, while allowing Backspace on typos', () => {
  const elements = new Map();
  const makeEl = (id) => {
    const classes = new Set();
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      src: '',
      style: {},
      className: '',
      offsetWidth: 0,
      classList: {
        add(...cs) { cs.forEach(c => classes.add(c)); },
        remove(...cs) { cs.forEach(c => classes.delete(c)); },
        toggle(c, force) {
          const next = force === undefined ? !classes.has(c) : Boolean(force);
          if (next) classes.add(c);
          else classes.delete(c);
        },
        contains(c) { return classes.has(c); }
      },
      querySelector() { return null; },
      querySelectorAll() { return []; }
    };
    elements.set(id, el);
    return el;
  };

  [
    'progress-gems', 'btn-pace-toggle', 'btn-sound-arena', 'fluency-bar-wrap', 'fluency-bar-fill',
    'sprint-pace-hud', 'sprint-target-label', 'sprint-clock-pill', 'sprint-score-pill', 'sprint-rate-pill',
    'sprint-you-fill', 'sprint-target-marker', 'sprint-ghost-marker', 'sprint-target-status',
    'sprint-ghost-label', 'sprint-ghost-status', 'arena-coach-img', 'arena-coach-speech',
    'question-stage', 'learning-feedback', 'input-panel', 'slot-main'
  ].forEach(makeEl);

  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => []
  };

  try {
    const family = createDefaultFamilyState(GAMES);
    const gameSave = getGameSave(family, 'grade3', MULTIPLICATION_FACTS_GAME);
    const fixedCards = [
      { a: 7, b: 8, answer: 56 },
      { a: 12, b: 12, answer: 144 },
      { a: 3, b: 3, answer: 9 }
    ];
    let cardIdx = 0;
    const customGameDef = {
      ...MULTIPLICATION_FACTS_GAME,
      createSprintQuestionDeck: () => ({
        modeId: 'mix',
        poolSize: fixedCards.length,
        nextQuestion() {
          const c = fixedCards[cardIdx % fixedCards.length];
          cardIdx++;
          return {
            dedupeKey: `mult_${c.a}x${c.b}`,
            domainId: 'mix',
            skillKey: `mult_table_${c.a}`,
            skillLabel: `×${c.a} Multiplication Facts`,
            topicLabel: '100-Fact Gauntlet (1–12)',
            inputType: 'numpad',
            a: c.a,
            b: c.b,
            answer: c.answer,
            prompt: 'Correct answers advance automatically!',
            stageHTML: `<div class="equation-hero">${c.a} × ${c.b} = <span id="slot-main">?</span></div>`,
            promptText: `${c.a} × ${c.b} = ?`,
            correctText: String(c.answer),
            explanationHTML: `${c.a} × ${c.b} = ${c.answer}`
          };
        }
      })
    };

    const controller = createArenaController({
      arenaEl: makeEl('arena-screen'),
      shellEl: makeEl('shell-main'),
      confettiLayerEl: makeEl('confetti-layer'),
      modalResultsEl: makeEl('modal-results'),
      modalUnlockEl: makeEl('modal-unlock'),
      modalDetailEl: makeEl('modal-dragon-detail'),
      getContext: () => ({ familyState: family, gameDef: customGameDef, gameSave }),
      onSave: () => {},
      onRenderHub: () => {}
    });

    controller.startRound('mix');
    assert.ok(elements.get('question-stage').innerHTML.includes('7 × 8'));
    // Before 4:00 is unlocked, target pace stays at 4:00 (25/min)
    assert.ok(elements.get('sprint-target-label').textContent.includes('4:00'));

    // Card 1 (7×8=56): tap '5' then '6' -> auto-submits and advances to 12×12 without pressing Check
    controller.handleAction({ dataset: { action: 'press-digit', digit: '5' } });
    assert.ok(elements.get('question-stage').innerHTML.includes('7 × 8'));
    controller.handleAction({ dataset: { action: 'press-digit', digit: '6' } });
    assert.ok(elements.get('question-stage').innerHTML.includes('12 × 12'));
    assert.equal(elements.get('sprint-score-pill').textContent, '✅ 1 / 100');

    // Muscle-memory Enter right after auto-advance (empty numBuf) does NOT count as a mistake
    controller.handleAction({ dataset: { action: 'press-enter' } });
    assert.equal(gameSave.recentMistakes.length, 0);
    assert.ok(elements.get('question-stage').innerHTML.includes('12 × 12'));

    // Card 2 (12×12=144): typo '145' does NOT auto-submit -> Backspace -> '4' auto-submits via keyboard
    controller.handleKeyDown({ key: '1', preventDefault() {} });
    controller.handleKeyDown({ key: '4', preventDefault() {} });
    controller.handleKeyDown({ key: '5', preventDefault() {} });
    assert.ok(elements.get('question-stage').innerHTML.includes('12 × 12'));
    assert.equal(gameSave.recentMistakes.length, 0);
    controller.handleKeyDown({ key: 'Backspace', preventDefault() {} });
    controller.handleKeyDown({ key: '4', preventDefault() {} });
    assert.ok(elements.get('question-stage').innerHTML.includes('3 × 3'));
    assert.equal(elements.get('sprint-score-pill').textContent, '✅ 2 / 100');

    // Card 3 (3×3=9): single-digit correct answer auto-submits immediately
    controller.handleAction({ dataset: { action: 'press-digit', digit: '9' } });
    assert.equal(elements.get('sprint-score-pill').textContent, '✅ 3 / 100');

    controller.resetRound();

    // After unlocking through 3:30 (Diablo), target pace dynamically ratchets to 3:25 (Tawnypelt)
    applySprintCompletion({
      gameSave,
      gameDef: MULTIPLICATION_FACTS_GAME,
      modeId: 'mix',
      correctSolved: 100,
      attempted: 100,
      durationSec: 300,
      elapsedMs: 210000,
      hundredthFactMs: 210000
    });
    controller.startRound('mix');
    assert.ok(elements.get('sprint-target-label').textContent.includes('3:25'));
    assert.ok(elements.get('sprint-target-label').textContent.includes('Tawnypelt'));
    controller.resetRound();
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('Retroactively unlocks newly added Warrior Cats milestones for pre-update 3:04 record across normalize, load, and backup import', () => {
  const preUpdateUnlocked = MULTIPLICATION_FACTS_GAME.companions
    .filter(c => c.milestoneSec === null || c.milestoneSec >= 210)
    .map(c => c.id);
  assert.equal(preUpdateUnlocked.length, 20);

  const rawFamily = createDefaultFamilyState(GAMES);
  rawFamily.profiles[0].name = 'Hanna';
  const rawSave = rawFamily.saves.grade3['multiplication-facts'];
  rawSave.unlockedDragons = preUpdateUnlocked.slice();
  rawSave.sprintStats.mix.bestScore = 100;
  rawSave.sprintStats.mix.bestHundredMs = 184200; // 3:04.2

  // 1) normalizeFamilyState retroactively unlocks 3:25 -> 3:05 (5 Warrior Cats), keeping 3:00 Cinderpelt locked
  const normalized = normalizeFamilyState(rawFamily, GAMES);
  const normSave = getGameSave(normalized, 'grade3', MULTIPLICATION_FACTS_GAME);
  assert.equal(normSave.unlockedDragons.length, 25);
  assert.ok(normSave.unlockedDragons.includes('wc_tawnypelt'));
  assert.ok(normSave.unlockedDragons.includes('wc_ravenpaw'));
  assert.ok(normSave.unlockedDragons.includes('wc_graystripe'));
  assert.ok(normSave.unlockedDragons.includes('wc_sandstorm'));
  assert.ok(normSave.unlockedDragons.includes('wc_silverstream'));
  assert.equal(normSave.unlockedDragons.includes('wc_cinderpelt'), false);
  assert.equal(normSave.unlockedDragons.includes('wc_firestar'), false);
  assert.equal(getNextSprintMilestone(normSave, MULTIPLICATION_FACTS_GAME).id, 'wc_cinderpelt');

  // Hub sanctuary view reflects 3:04.2 record with Cinderpelt (3:00, shave 4.2s) as next milestone
  const container = { innerHTML: '' };
  renderGameHubShell({
    container,
    gameDef: MULTIPLICATION_FACTS_GAME,
    gameSave: normSave,
    profile: normalized.profiles[0],
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(container.innerHTML.includes('3:04.2'));
  assert.ok(container.innerHTML.includes('Cinderpelt'));
  assert.ok(container.innerHTML.includes('4.2s'));
  assert.equal(container.innerHTML.includes('shave <strong>0.1s</strong>'), false);

  // 2) loadFamilyState reconciles and persists upgraded unlocks back to storage
  const store = new Map([[FAMILY_STORAGE_KEY, JSON.stringify(rawFamily)]]);
  let setCalls = 0;
  const mockStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => {
      setCalls++;
      store.set(k, String(v));
    }
  };
  const loaded = loadFamilyState(GAMES, mockStorage);
  assert.equal(setCalls, 1);
  assert.equal(getGameSave(loaded, 'grade3', MULTIPLICATION_FACTS_GAME).unlockedDragons.length, 25);
  const persisted = JSON.parse(store.get(FAMILY_STORAGE_KEY));
  assert.equal(persisted.saves.grade3['multiplication-facts'].unlockedDragons.length, 25);
  assert.ok(persisted.saves.grade3['multiplication-facts'].unlockedDragons.includes('wc_silverstream'));

  // Loading again does not re-write storage when already reconciled
  loadFamilyState(GAMES, mockStorage);
  assert.equal(setCalls, 1);

  // 3) Backup import of pre-update save also backfills all 5 Warrior Cats
  const code = encodeBackupCode(rawFamily);
  const imported = importBackupPayload(code, createDefaultFamilyState(GAMES), GAMES);
  assert.equal(imported.ok, true);
  const impSave = getGameSave(imported.familyState, 'grade3', MULTIPLICATION_FACTS_GAME);
  assert.equal(impSave.unlockedDragons.length, 25);
  assert.ok(impSave.unlockedDragons.includes('wc_silverstream'));
  assert.equal(impSave.unlockedDragons.includes('wc_cinderpelt'), false);

  // 4) Guard: save with bestHundredMs === 0 unlocks nothing extra
  const emptyFamily = createDefaultFamilyState(GAMES);
  emptyFamily.saves.grade3['multiplication-facts'].sprintStats.mix.bestHundredMs = 0;
  const normEmpty = normalizeFamilyState(emptyFamily, GAMES);
  assert.deepEqual(
    getGameSave(normEmpty, 'grade3', MULTIPLICATION_FACTS_GAME).unlockedDragons,
    ['moonwatcher_coach']
  );
});
