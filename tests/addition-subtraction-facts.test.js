import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GAMES, getGameById } from '../src/games/registry.js';
import { ADDITION_SUBTRACTION_FACTS_GAME } from '../src/games/addition-subtraction-facts/index.js';
import { MULTIPLICATION_FACTS_GAME } from '../src/games/multiplication-facts/index.js';
import {
  buildRoundQuestions,
  createSprintQuestionDeck,
  getModeFacts
} from '../src/games/addition-subtraction-facts/generators/index.js';
import {
  applySprintCompletion,
  computeSprintPaceTelemetry,
  formatBountyCents,
  getNextTimeMilestone,
  getRaceTargetDurationSec,
  getSavingsBountySummary,
  layoutSprintMarkerRail
} from '../src/shared/progression.js';
import {
  createDefaultFamilyState,
  encodeBackupCode,
  getGameSave,
  importBackupPayload,
  normalizeFamilyState
} from '../src/shared/storage.js';
import { renderArcadeView } from '../src/shared/views/arcade-view.js';
import { createArenaController } from '../src/shared/views/arena-view.js';
import { renderGameHubShell } from '../src/shared/views/game-hub-view.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('Addition & Subtraction Facts is registered in grade1 with 21 Diablo II portraits and tapered milestones (18:00 -> 4:30)', () => {
  assert.ok(GAMES.some(g => g.id === 'addition-subtraction-facts'));
  assert.equal(getGameById('addition-subtraction-facts'), ADDITION_SUBTRACTION_FACTS_GAME);
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.assignedProfileId, 'grade1');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.gradeId, 'grade1');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.theme, 'sanctuary');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.gameType, 'timed-sprint');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.sprintStyle, 'race-to-target');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.starterId, '01_deckard_cain');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.grandPrizeId, '21_diablo');
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.grandPrizeDurationSec, 600);
  assert.equal(ADDITION_SUBTRACTION_FACTS_GAME.grandPrizeMaxTimeSec, 270);

  const comps = ADDITION_SUBTRACTION_FACTS_GAME.companions;
  assert.equal(comps.length, 21);

  // Starter (#1) and 1st-clear (#2)
  assert.equal(comps[0].id, '01_deckard_cain');
  assert.equal(comps[0].modeId, 'starter');
  assert.equal(comps[0].unlockTimeSec, null);

  assert.equal(comps[1].id, '02_fallen');
  assert.equal(comps[1].unlockOnFirstCompletion, true);
  assert.equal(comps[1].unlockTimeSec, null);

  // Exact 19 tapered thresholds: 18:00 down to 4:30
  const expectedThresholds = [
    1080, 960, 870, 780, 690, 600,
    555, 510, 480, 450, 420, 390, 360,
    345, 330, 315, 300, 285, 270
  ];
  const timedComps = comps.slice(2);
  assert.equal(timedComps.length, expectedThresholds.length);
  timedComps.forEach((c, idx) => {
    const expectedSec = expectedThresholds[idx];
    assert.equal(c.unlockTimeSec, expectedSec, `${c.id} expected ${expectedSec}s`);
  });

  // Verify relaxed shorter mode goals and aligned 10:00 mix goal
  const modeDurationById = Object.fromEntries(
    ADDITION_SUBTRACTION_FACTS_GAME.allModesMeta.map(m => [m.id, m.durationSec])
  );
  assert.deepEqual(modeDurationById, {
    mix: 600,
    quick_25: 150,
    half_50: 300,
    within_10: 200,
    add_20: 240,
    sub_20: 270,
    stretch_30: 300
  });

  // Verify exact Option B savings checkpoints summing to $10.00 (1000 cents)
  const expectedBounties = {
    '03_amazon': 50,
    '05_charsi': 50,
    '08_andariel': 100,
    '11_duriel': 150,
    '15_mephisto': 150,
    '19_tyrael': 200,
    '21_diablo': 300
  };
  const actualBounties = Object.fromEntries(
    comps.filter(c => typeof c.rewardCents === 'number' && c.rewardCents > 0).map(c => [c.id, c.rewardCents])
  );
  assert.deepEqual(actualBounties, expectedBounties);
  const totalBountyCents = Object.values(actualBounties).reduce((s, n) => s + n, 0);
  assert.equal(totalBountyCents, 1000);
  assert.equal(formatBountyCents(0), '$0.00');
  assert.equal(formatBountyCents(50), '$0.50');
  assert.equal(formatBountyCents(150), '$1.50');
  assert.equal(formatBountyCents(totalBountyCents), '$10.00');

  const diablo = comps[20];
  assert.equal(diablo.id, '21_diablo');
  assert.equal(diablo.isColossal, true);
  assert.equal(diablo.unlockTimeSec, 270);

  // Verify all 21 JPEG files exist on disk with valid JPEG header
  for (const c of comps) {
    const rel = c.image.replace(/^\.\//, '');
    const full = path.join(REPO_ROOT, rel);
    assert.ok(fs.existsSync(full), `Missing JPEG asset: ${rel}`);
    const buf = fs.readFileSync(full);
    assert.ok(buf.length > 5000, `Asset unexpectedly small: ${rel}`);
    assert.equal(buf[0], 0xff, `Invalid JPEG header byte 0 for ${rel}`);
    assert.equal(buf[1], 0xd8, `Invalid JPEG header byte 1 for ${rel}`);
  }
});

function familyKey(q) {
  if (q.op === '+') {
    return `${Math.min(q.a, q.b)}_${Math.max(q.a, q.b)}_${q.answer}`;
  }
  return `${Math.min(q.b, q.answer)}_${Math.max(q.b, q.answer)}_${q.a}`;
}

test('createSprintQuestionDeck covers exact pools across all 7 modes with valid math and zero consecutive fact-family repeats', () => {
  assert.equal(getModeFacts('mix').length, 200);
  assert.equal(getModeFacts('add_20').length, 100);
  assert.equal(getModeFacts('sub_20').length, 100);
  assert.equal(getModeFacts('within_10').length, 90);
  assert.ok(getModeFacts('stretch_30').length > 100);

  // Check mix first 200 draws cover all 200 unique facts with balanced + / -
  const mixDeck = createSprintQuestionDeck('mix');
  const firstPassKeys = new Set();
  let addCount100 = 0;
  let subCount100 = 0;
  let prev = null;
  for (let i = 0; i < 320; i++) {
    const q = mixDeck.nextQuestion();
    assert.equal(q.inputType, 'numpad');
    if (q.op === '+') {
      assert.ok(q.a >= 1 && q.a <= 10 && q.b >= 1 && q.b <= 10);
      assert.equal(q.answer, q.a + q.b);
      assert.ok(q.explanationHTML.includes(`${q.a} + ${q.b} = ${q.answer}`));
      if (i < 100) addCount100++;
    } else {
      assert.equal(q.op, '-');
      assert.ok(q.a >= 2 && q.a <= 20 && q.b >= 1 && q.b <= 10);
      assert.equal(q.answer, q.a - q.b);
      assert.ok(q.answer >= 1 && q.answer <= 10);
      assert.ok(q.explanationHTML.includes(`${q.a} − ${q.b} = ${q.answer}`));
      if (i < 100) subCount100++;
    }
    assert.ok(q.stageHTML.includes('id="slot-main"'));
    if (i < 200) firstPassKeys.add(q.dedupeKey);
    if (prev) {
      assert.notEqual(
        familyKey(q),
        familyKey(prev),
        `Consecutive related fact: ${prev.promptText} -> ${q.promptText}`
      );
    }
    prev = q;
  }
  assert.equal(firstPassKeys.size, 200);
  assert.ok(addCount100 >= 38 && addCount100 <= 62, `Expected balanced + in first 100, got ${addCount100}`);
  assert.equal(addCount100 + subCount100, 100);

  // Check every other mode across 300+ draws
  const modeChecks = {
    quick_25: q => (q.op === '+' ? q.answer <= 20 : q.a <= 20 && q.answer >= 1),
    half_50: q => (q.op === '+' ? q.answer <= 20 : q.a <= 20 && q.answer >= 1),
    within_10: q => (q.op === '+' ? q.answer <= 10 : q.a <= 10 && q.answer >= 1),
    add_20: q => q.op === '+' && q.a >= 1 && q.a <= 10 && q.b >= 1 && q.b <= 10 && q.answer <= 20,
    sub_20: q => q.op === '-' && q.a >= 2 && q.a <= 20 && q.b >= 1 && q.b <= 10 && q.answer >= 1 && q.answer <= 10,
    stretch_30: q => (q.op === '+' ? q.answer >= 21 && q.answer <= 30 : q.a >= 21 && q.a <= 30 && q.answer >= 11)
  };

  for (const [modeId, pred] of Object.entries(modeChecks)) {
    const deck = createSprintQuestionDeck(modeId);
    let last = null;
    for (let i = 0; i < 310; i++) {
      const q = deck.nextQuestion();
      const expected = q.op === '+' ? q.a + q.b : q.a - q.b;
      assert.equal(q.answer, expected);
      assert.ok(pred(q), `Fact ${q.promptText} out of bounds for ${modeId}`);
      if (last) {
        assert.notEqual(familyKey(q), familyKey(last), `Consecutive related fact in ${modeId}: ${last.promptText} -> ${q.promptText}`);
      }
      last = q;
    }
  }

  assert.equal(buildRoundQuestions('mix').length, 10);
});

test('computeSprintPaceTelemetry computes count-up race-to-target clock, pace, and ghost accurately', () => {
  const ahead = computeSprintPaceTelemetry({
    correctSolved: 55,
    elapsedMs: 180500,
    durationSec: 360,
    targetFacts: 100,
    bestTimeMs: 360000,
    sprintStyle: 'race-to-target',
    goalLabel: '6:00'
  });
  assert.equal(ahead.formattedClock, '3:00');
  assert.equal(ahead.targetState, 'ahead');
  assert.equal(ahead.ghostState, 'ahead');
  assert.ok(ahead.paceDelta > 0);

  const pastGoal = computeSprintPaceTelemetry({
    correctSolved: 92,
    elapsedMs: 372000,
    durationSec: 360,
    targetFacts: 100,
    bestTimeMs: 0,
    sprintStyle: 'race-to-target',
    goalLabel: '6:00'
  });
  assert.equal(pastGoal.formattedClock, '6:12');
  assert.equal(pastGoal.targetState, 'behind');
  assert.ok(pastGoal.targetStatusText.includes('8 left'));
  assert.equal(pastGoal.ghostState, 'no-ghost');

  const finished = computeSprintPaceTelemetry({
    correctSolved: 100,
    elapsedMs: 285400,
    durationSec: 300,
    targetFacts: 100,
    bestTimeMs: 310000,
    sprintStyle: 'race-to-target',
    goalLabel: '5:00'
  });
  assert.equal(finished.formattedClock, '4:45');
  assert.equal(finished.targetState, 'goal-met');
});

test('tapered milestone progression unlocks cleanly, ratchets target time, isolates training modes, and persists across backups', () => {
  const family = createDefaultFamilyState(GAMES);
  const save = getGameSave(family, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME);
  assert.deepEqual(save.unlockedDragons, ['01_deckard_cain']);
  assert.equal(getNextTimeMilestone(save, ADDITION_SUBTRACTION_FACTS_GAME).id, '02_fallen');
  assert.equal(
    getRaceTargetDurationSec(save, ADDITION_SUBTRACTION_FACTS_GAME, ADDITION_SUBTRACTION_FACTS_GAME.mixMeta),
    1080
  );

  // Training mode completion records bestTimeMs but does NOT unlock mix milestones
  const trainRes = applySprintCompletion({
    gameSave: save,
    gameDef: ADDITION_SUBTRACTION_FACTS_GAME,
    modeId: 'stretch_30',
    correctSolved: 40,
    attempted: 42,
    durationSec: 300,
    elapsedMs: 265000
  });
  assert.equal(trainRes.pendingUnlocks.length, 0);
  assert.equal(save.sprintStats.stretch_30.bestTimeMs, 265000);
  assert.deepEqual(save.unlockedDragons, ['01_deckard_cain']);

  // First 100-fact completion at ~20:05 (1205s) unlocks ONLY 02_fallen (1st clear), keeps target at 18:00 (1080s)
  const run1 = applySprintCompletion({
    gameSave: save,
    gameDef: ADDITION_SUBTRACTION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 105,
    durationSec: 1080,
    elapsedMs: 1205400
  });
  assert.deepEqual(run1.pendingUnlocks.map(c => c.id), ['02_fallen']);
  assert.equal(run1.isNewBestTime, true);
  assert.equal(save.sprintStats.mix.bestTimeMs, 1205400);
  assert.equal(getNextTimeMilestone(save, ADDITION_SUBTRACTION_FACTS_GAME).id, '03_amazon');
  assert.equal(
    getRaceTargetDurationSec(save, ADDITION_SUBTRACTION_FACTS_GAME, ADDITION_SUBTRACTION_FACTS_GAME.mixMeta),
    1080
  );

  const initialBounty = getSavingsBountySummary(save, ADDITION_SUBTRACTION_FACTS_GAME);
  assert.equal(initialBounty.hasBounties, true);
  assert.equal(initialBounty.earnedCents, 0);
  assert.equal(initialBounty.totalCents, 1000);
  assert.equal(initialBounty.remainingCents, 1000);
  assert.equal(initialBounty.earnedCount, 0);
  assert.equal(initialBounty.totalCount, 7);
  assert.equal(initialBounty.progressPct, 0);
  assert.equal(initialBounty.nextCheckpoint.companion.id, '03_amazon');

  // Next run at 14:25 (865s) unlocks 03_amazon (18:00), 04_skeleton_warrior (16:00), 05_charsi (14:30)
  // and ratchets next target pace to 13:00 (06_blood_raven = 780s)
  const run2 = applySprintCompletion({
    gameSave: save,
    gameDef: ADDITION_SUBTRACTION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 101,
    durationSec: 1080,
    elapsedMs: 865200
  });
  assert.deepEqual(
    run2.pendingUnlocks.map(c => c.id),
    ['03_amazon', '04_skeleton_warrior', '05_charsi']
  );
  assert.equal(getNextTimeMilestone(save, ADDITION_SUBTRACTION_FACTS_GAME).id, '06_blood_raven');
  assert.equal(
    getRaceTargetDurationSec(save, ADDITION_SUBTRACTION_FACTS_GAME, ADDITION_SUBTRACTION_FACTS_GAME.mixMeta),
    780
  );
  const midBounty = getSavingsBountySummary(save, ADDITION_SUBTRACTION_FACTS_GAME);
  assert.equal(midBounty.earnedCents, 100);
  assert.equal(midBounty.remainingCents, 900);
  assert.equal(midBounty.earnedCount, 2);
  assert.equal(midBounty.progressPct, 10);
  assert.equal(midBounty.nextCheckpoint.companion.id, '08_andariel');

  // Grand Champion run at 4:30.6 (displayed 4:30 -> completedSec 270) unlocks all remaining legends through 21_diablo
  const run3 = applySprintCompletion({
    gameSave: save,
    gameDef: ADDITION_SUBTRACTION_FACTS_GAME,
    modeId: 'mix',
    correctSolved: 100,
    attempted: 100,
    durationSec: 780,
    elapsedMs: 270600
  });
  assert.equal(run3.pendingUnlocks.length, 16);
  assert.equal(run3.pendingUnlocks[0].id, '06_blood_raven');
  assert.equal(run3.pendingUnlocks[run3.pendingUnlocks.length - 1].id, '21_diablo');
  assert.equal(save.unlockedDragons.length, 21);
  assert.equal(getNextTimeMilestone(save, ADDITION_SUBTRACTION_FACTS_GAME), null);
  assert.equal(
    getRaceTargetDurationSec(save, ADDITION_SUBTRACTION_FACTS_GAME, ADDITION_SUBTRACTION_FACTS_GAME.mixMeta),
    270
  );
  const fullBounty = getSavingsBountySummary(save, ADDITION_SUBTRACTION_FACTS_GAME);
  assert.equal(fullBounty.earnedCents, 1000);
  assert.equal(fullBounty.remainingCents, 0);
  assert.equal(fullBounty.earnedCount, 7);
  assert.equal(fullBounty.progressPct, 100);
  assert.equal(fullBounty.nextCheckpoint, null);

  // Backup round-trip preserves bestTimeMs, lastTimeMs, and all 21 unlocked legends
  const code = encodeBackupCode(family);
  const restored = importBackupPayload(code, createDefaultFamilyState(GAMES), GAMES);
  assert.equal(restored.ok, true);
  const restoredSave = getGameSave(restored.familyState, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME);
  assert.equal(restoredSave.sprintStats.mix.bestTimeMs, 270600);
  assert.equal(restoredSave.sprintStats.stretch_30.bestTimeMs, 265000);
  assert.equal(restoredSave.unlockedDragons.length, 21);

  const normalized = normalizeFamilyState(restored.familyState, GAMES);
  assert.equal(getGameSave(normalized, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME).sprintStats.mix.bestTimeMs, 270600);
});

test('Arcade and Game Hub views render Addition & Subtraction Facts cleanly without regressing Multiplication Facts', () => {
  const family = createDefaultFamilyState(GAMES);
  family.activeProfileId = 'grade1';
  const arcadeEl = { innerHTML: '' };
  renderArcadeView({ container: arcadeEl, familyState: family, games: GAMES });
  assert.ok(arcadeEl.innerHTML.includes('data-game-id="addition-subtraction-facts"'));
  assert.ok(arcadeEl.innerHTML.includes('data-card-theme="sanctuary"'));
  assert.ok(arcadeEl.innerHTML.includes('Best 100: —'));
  assert.ok(arcadeEl.innerHTML.includes('1 / 21 Legends'));

  const g1Save = getGameSave(family, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME);
  const hubEl = { innerHTML: '' };
  renderGameHubShell({
    container: hubEl,
    gameDef: ADDITION_SUBTRACTION_FACTS_GAME,
    gameSave: g1Save,
    profile: family.profiles[1],
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(hubEl.innerHTML.includes('Diablo, Lord of Terror'));
  assert.ok(hubEl.innerHTML.includes('Finish 100 Facts in ≤ 4:30'));
  assert.ok(hubEl.innerHTML.includes('Deckard Cain'));
  assert.ok(hubEl.innerHTML.includes('≤ 18:00'));
  assert.ok(hubEl.innerHTML.includes('≤ 10:00'));
  assert.ok(hubEl.innerHTML.includes('≤ 6:00'));
  assert.ok(hubEl.innerHTML.includes('≤ 4:45'));
  assert.ok(hubEl.innerHTML.includes('18:00 → 4:45'));
  assert.ok(hubEl.innerHTML.includes('savings-bounty-panel'));
  assert.ok(hubEl.innerHTML.includes('<svg class="savings-jar-svg"'));
  assert.ok(hubEl.innerHTML.includes('jar-clip-play'));
  assert.ok(hubEl.innerHTML.includes('jar-clip-sanctuary'));
  assert.ok(hubEl.innerHTML.includes('$0.00'));
  assert.ok(hubEl.innerHTML.includes('$10.00'));
  assert.ok(hubEl.innerHTML.includes('+$0.50'));
  assert.ok(hubEl.innerHTML.includes('+$3.00'));
  assert.ok(hubEl.innerHTML.includes('bounty-coin-pill'));
  assert.ok(hubEl.innerHTML.includes('card-mode-stretch_30'));

  // Non-regression check for Multiplication Facts (no savings jar rendered)
  const g3Save = getGameSave(family, 'grade3', MULTIPLICATION_FACTS_GAME);
  const multHubEl = { innerHTML: '' };
  renderGameHubShell({
    container: multHubEl,
    gameDef: MULTIPLICATION_FACTS_GAME,
    gameSave: g3Save,
    profile: family.profiles[0],
    soundOn: true,
    currentTab: 'sanctuary',
    activeFilter: 'All'
  });
  assert.ok(multHubEl.innerHTML.includes('King Darkstalker'));
  assert.ok(multHubEl.innerHTML.includes('Solve 100+ Facts in ≤ 5:00'));
  assert.ok(!multHubEl.innerHTML.includes('savings-bounty-panel'));
});

test('layoutSprintMarkerRail spreads overlapping markers cleanly within bounds and preserves exact anchors', () => {
  // All 3 stacked at 0% on a 320px rail
  const atStart = layoutSprintMarkerRail([
    { id: 'bounty', pct: 0, widthPx: 24, order: 2 },
    { id: 'ghost', pct: 0, widthPx: 24, order: 0 },
    { id: 'target', pct: 0, widthPx: 24, order: 1 }
  ], 320, 4);
  assert.equal(atStart.ghost.anchorPx, 0);
  assert.equal(atStart.target.anchorPx, 0);
  assert.equal(atStart.bounty.anchorPx, 0);
  assert.ok(atStart.ghost.headPx >= 12);
  assert.ok(atStart.target.headPx - atStart.ghost.headPx >= 27.9);
  assert.ok(atStart.bounty.headPx - atStart.target.headPx >= 27.9);
  assert.ok(atStart.bounty.headPx <= 308);

  // All 3 stacked at 100% on a 320px rail
  const atEnd = layoutSprintMarkerRail([
    { id: 'ghost', pct: 100, widthPx: 24, order: 0 },
    { id: 'target', pct: 100, widthPx: 24, order: 1 },
    { id: 'bounty', pct: 100, widthPx: 24, order: 2 }
  ], 320, 4);
  assert.ok(atEnd.bounty.headPx <= 308);
  assert.ok(atEnd.bounty.headPx - atEnd.target.headPx >= 27.9);
  assert.ok(atEnd.target.headPx - atEnd.ghost.headPx >= 27.9);

  // Tightly clustered (8:40 / 8:30 / 8:00) on 320px
  const close = layoutSprintMarkerRail([
    { id: 'ghost', pct: 34.6, widthPx: 24, order: 0 },
    { id: 'target', pct: 35.3, widthPx: 24, order: 1 },
    { id: 'bounty', pct: 37.5, widthPx: 24, order: 2 }
  ], 320, 4);
  assert.ok(close.target.headPx - close.ghost.headPx >= 27.9);
  assert.ok(close.bounty.headPx - close.target.headPx >= 27.9);
  assert.ok(Math.abs(close.bounty.anchorPx - 120) < 0.01);

  // Well-spread markers remain directly on their anchor coordinates
  const spread = layoutSprintMarkerRail([
    { id: 'ghost', pct: 15, widthPx: 24, order: 0 },
    { id: 'target', pct: 50, widthPx: 24, order: 1 },
    { id: 'bounty', pct: 85, widthPx: 24, order: 2 }
  ], 400, 4);
  assert.equal(spread.ghost.headPx, 60);
  assert.equal(spread.target.headPx, 200);
  assert.equal(spread.bounty.headPx, 340);

  // Wider merged pill next to ghost pill respects both widths
  const merged = layoutSprintMarkerRail([
    { id: 'ghost', pct: 40, widthPx: 24, order: 0 },
    { id: 'merged', pct: 41, widthPx: 40, order: 1 }
  ], 300, 4);
  assert.ok(merged.merged.headPx - merged.ghost.headPx >= (24 + 40) / 2 + 4 - 0.1);

  // Ultra-narrow viewport fallback stays finite and strictly ordered
  const tiny = layoutSprintMarkerRail([
    { id: 'ghost', pct: 50, widthPx: 24, order: 0 },
    { id: 'target', pct: 50, widthPx: 24, order: 1 },
    { id: 'bounty', pct: 50, widthPx: 24, order: 2 }
  ], 48, 4);
  assert.ok(Number.isFinite(tiny.ghost.headPx));
  assert.ok(tiny.ghost.headPx < tiny.target.headPx && tiny.target.headPx < tiny.bounty.headPx);
});

test('computeSprintPaceTelemetry computes next savings bounty pace states cleanly', () => {
  const none = computeSprintPaceTelemetry({ correctSolved: 10, elapsedMs: 60000, durationSec: 300, targetFacts: 100 });
  assert.equal(none.bountyState, 'none');
  assert.equal(none.bountyPct, 0);

  const ready = computeSprintPaceTelemetry({
    correctSolved: 0, elapsedMs: 0, durationSec: 510, targetFacts: 100,
    sprintStyle: 'race-to-target', bountyDurationSec: 480, bountyRewardCents: 150
  });
  assert.equal(ready.bountyState, 'ready');
  assert.equal(ready.bountyStatusText, '💰 +$1.50 ≤ 8:00');

  const behind = computeSprintPaceTelemetry({
    correctSolved: 30, elapsedMs: 240000, durationSec: 510, targetFacts: 100,
    sprintStyle: 'race-to-target', bountyDurationSec: 480, bountyRewardCents: 150
  });
  assert.equal(behind.bountyPct, 50);
  assert.equal(behind.bountyState, 'behind');
  assert.ok(behind.bountyStatusText.includes('+$1.50'));

  const ahead = computeSprintPaceTelemetry({
    correctSolved: 60, elapsedMs: 240000, durationSec: 510, targetFacts: 100,
    sprintStyle: 'race-to-target', bountyDurationSec: 480, bountyRewardCents: 150
  });
  assert.equal(ahead.bountyState, 'ahead');
  assert.ok(ahead.bountyStatusText.includes('+10.0'));

  const missed = computeSprintPaceTelemetry({
    correctSolved: 90, elapsedMs: 490000, durationSec: 510, targetFacts: 100,
    sprintStyle: 'race-to-target', bountyDurationSec: 480, bountyRewardCents: 150
  });
  assert.equal(missed.bountyState, 'missed');
  assert.equal(missed.bountyPct, 100);
});

test('Arena controller renders auto-spread sprint rail with merged, separate, and hidden 1st-grade bounty marker', () => {
  const elements = new Map();
  const makeEl = (id, opts = {}) => {
    const classes = new Set();
    const attrs = {};
    const el = {
      id,
      innerHTML: '',
      textContent: '',
      title: '',
      src: '',
      style: {},
      offsetWidth: opts.offsetWidth || 0,
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k]; },
      getBoundingClientRect: () => ({ width: opts.rectWidth || 0, height: 0 }),
      set className(val) {
        classes.clear();
        String(val || '').split(/\s+/).filter(Boolean).forEach(c => classes.add(c));
      },
      get className() { return Array.from(classes).join(' '); },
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
    'sprint-pace-hud', 'sprint-target-label', 'sprint-bounty-status', 'sprint-target-status',
    'sprint-clock-pill', 'sprint-score-pill', 'sprint-rate-pill', 'sprint-you-fill',
    'sprint-ghost-tick', 'sprint-target-tick', 'sprint-bounty-tick',
    'sprint-stem-ghost', 'sprint-stem-target', 'sprint-stem-bounty', 'sprint-stem-merged',
    'sprint-ghost-label', 'sprint-ghost-status', 'arena-coach-img', 'arena-coach-speech',
    'question-stage', 'learning-feedback', 'input-panel', 'slot-main'
  ].forEach(id => makeEl(id));
  makeEl('sprint-race-stage', { rectWidth: 320 });
  makeEl('sprint-ghost-marker', { offsetWidth: 24 });
  makeEl('sprint-target-marker', { offsetWidth: 24 });
  makeEl('sprint-bounty-marker', { offsetWidth: 24 });
  makeEl('sprint-merged-marker', { offsetWidth: 40 });

  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => []
  };

  try {
    const family = createDefaultFamilyState(GAMES);
    const save = getGameSave(family, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME);
    const controller = createArenaController({
      arenaEl: makeEl('arena-screen'),
      shellEl: makeEl('shell-main'),
      confettiLayerEl: makeEl('confetti-layer'),
      modalResultsEl: makeEl('modal-results'),
      modalUnlockEl: makeEl('modal-unlock'),
      modalDetailEl: makeEl('modal-dragon-detail'),
      getContext: () => ({ familyState: family, gameDef: ADDITION_SUBTRACTION_FACTS_GAME, gameSave: save }),
      onSave: () => {},
      onRenderHub: () => {}
    });

    // 1) Same checkpoint on 1st run (18:00 Amazon +$0.50): merges target + bounty into 🎯💰
    controller.startRound('mix');
    assert.ok(elements.get('sprint-target-label').textContent.includes('💰 +$0.50'));
    assert.ok(elements.get('sprint-bounty-status').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-merged-marker').classList.contains('hidden'));
    assert.ok(elements.get('sprint-target-marker').classList.contains('hidden'));
    assert.ok(elements.get('sprint-bounty-marker').classList.contains('hidden'));
    assert.ok(elements.get('sprint-target-tick').classList.contains('is-merged'));
    assert.ok(!elements.get('sprint-stem-merged').classList.contains('hidden'));
    controller.resetRound();

    // 2) Separate checkpoint (next legend: 10_sand_raider 8:30, next bounty: 11_duriel 8:00 +$1.50, PB 8:40)
    save.unlockedDragons = ADDITION_SUBTRACTION_FACTS_GAME.companions
      .filter(c => c.orderNum <= 9)
      .map(c => c.id);
    save.sprintStats.mix.bestTimeMs = 520000;
    controller.startRound('mix');
    assert.ok(elements.get('sprint-merged-marker').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-ghost-marker').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-target-marker').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-bounty-marker').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-bounty-status').classList.contains('hidden'));
    assert.ok(elements.get('sprint-bounty-status').textContent.includes('+$1.50'));
    const gx = parseFloat(elements.get('sprint-ghost-marker').style.left);
    const tx = parseFloat(elements.get('sprint-target-marker').style.left);
    const bx = parseFloat(elements.get('sprint-bounty-marker').style.left);
    assert.ok(tx - gx >= 27.9, `Expected ghost & target spread, got ${gx} vs ${tx}`);
    assert.ok(bx - tx >= 27.9, `Expected target & bounty spread, got ${tx} vs ${bx}`);
    assert.equal(elements.get('sprint-stem-bounty').getAttribute('x2'), bx.toFixed(1));
    controller.resetRound();

    // 3) Training mode hides bounty and merged markers
    controller.startRound('quick_25');
    assert.ok(elements.get('sprint-bounty-marker').classList.contains('hidden'));
    assert.ok(elements.get('sprint-merged-marker').classList.contains('hidden'));
    assert.ok(elements.get('sprint-bounty-status').classList.contains('hidden'));
    assert.ok(!elements.get('sprint-target-marker').classList.contains('hidden'));
    controller.resetRound();
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});

test('normalizeFamilyState retroactively reconciles race-to-target milestones from saved bestTimeMs', () => {
  const rawFamily = createDefaultFamilyState(GAMES);
  const rawSave = rawFamily.saves.grade1['addition-subtraction-facts'];
  rawSave.unlockedDragons = ['01_deckard_cain'];
  rawSave.sprintStats.mix.bestTimeMs = 865200; // 14:25

  const normalized = normalizeFamilyState(rawFamily, GAMES);
  const normSave = getGameSave(normalized, 'grade1', ADDITION_SUBTRACTION_FACTS_GAME);
  assert.deepEqual(normSave.unlockedDragons, [
    '01_deckard_cain',
    '02_fallen',
    '03_amazon',
    '04_skeleton_warrior',
    '05_charsi'
  ]);
  assert.equal(getNextTimeMilestone(normSave, ADDITION_SUBTRACTION_FACTS_GAME).id, '06_blood_raven');
});
