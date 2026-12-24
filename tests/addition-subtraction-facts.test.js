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
  getSavingsBountySummary
} from '../src/shared/progression.js';
import {
  createDefaultFamilyState,
  encodeBackupCode,
  getGameSave,
  importBackupPayload,
  normalizeFamilyState
} from '../src/shared/storage.js';
import { renderArcadeView } from '../src/shared/views/arcade-view.js';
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
