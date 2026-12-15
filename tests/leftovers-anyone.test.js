import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { GAMES } from '../src/games/registry.js';
import { LEFTOVERS_ANYONE_GAME } from '../src/games/leftovers-anyone/index.js';
import {
  GENERATORS_BY_MODE,
  buildRoundQuestions,
  buildSameDivisionRound
} from '../src/games/leftovers-anyone/generators/index.js';
import { buildDiagnostics } from '../src/games/leftovers-anyone/scenarios.js';
import {
  formatMixedNumber,
  simplifyFraction
} from '../src/games/leftovers-anyone/svg-leftovers.js';
import { renderPackLabDrawerHTML } from '../src/shared/manipulatives.js';
import { createRoundState, formatCorrectAnswer } from '../src/shared/round-engine.js';
import { createDefaultFamilyState, getGameSave } from '../src/shared/storage.js';
import { applyRoundCompletion } from '../src/shared/progression.js';
import { createArenaController } from '../src/shared/views/arena-view.js';
import { gcd } from '../src/shared/math.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

test('Leftovers Anyone! is registered in grade3 with 22 valid dragon companions and relaxed read-aloud defaults', () => {
  assert.ok(GAMES.some(g => g.id === 'leftovers-anyone'));
  assert.equal(LEFTOVERS_ANYONE_GAME.assignedProfileId, 'grade3');
  assert.equal(LEFTOVERS_ANYONE_GAME.gradeId, 'grade3');
  assert.equal(LEFTOVERS_ANYONE_GAME.theme, 'bakery');
  assert.equal(LEFTOVERS_ANYONE_GAME.defaultPace, 'relaxed');
  assert.equal(LEFTOVERS_ANYONE_GAME.enableReadAloud, true);
  assert.equal(LEFTOVERS_ANYONE_GAME.starterId, '01_clay');
  assert.equal(LEFTOVERS_ANYONE_GAME.companions.length, 22);

  const ids = new Set();
  const validModes = new Set(['starter', ...LEFTOVERS_ANYONE_GAME.allModeIds]);
  for (const c of LEFTOVERS_ANYONE_GAME.companions) {
    assert.ok(!ids.has(c.id), `Duplicate companion id: ${c.id}`);
    ids.add(c.id);
    assert.ok(validModes.has(c.modeId), `Invalid modeId ${c.modeId} for ${c.id}`);
    assert.ok(c.quotes && c.quotes.length > 0);
    const imgPath = path.join(REPO_ROOT, c.image.replace(/^\.\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing companion image: ${imgPath}`);
  }

  const family = createDefaultFamilyState(GAMES);
  const save = getGameSave(family, 'grade3', LEFTOVERS_ANYONE_GAME);
  assert.equal(save.activeBuddyId, '01_clay');
  assert.equal(save.pace, 'relaxed');
  assert.deepEqual(save.unlockedDragons, ['01_clay']);
});

test('Fuzz-test all 6 Leftovers Anyone! generators (400 iterations each) for valid math and formatting', () => {
  const validInputTypes = new Set(['numpad', 'quot_rem', 'multi_slot', 'choice']);

  for (const [modeId, gen] of Object.entries(GENERATORS_BY_MODE)) {
    for (let i = 0; i < 400; i++) {
      const q = gen();
      assert.ok(q && typeof q === 'object', `${modeId} returned invalid question`);
      assert.ok(validInputTypes.has(q.inputType), `Unexpected inputType ${q.inputType} in ${modeId}`);
      assert.ok(typeof q.prompt === 'string' && q.prompt.length > 15, `Short prompt in ${modeId}`);
      assert.ok(typeof q.stageHTML === 'string' && q.stageHTML.includes('<svg'), `Missing SVG in ${modeId}`);
      assert.ok(typeof q.explanationHTML === 'string' && q.explanationHTML.length > 15, `Missing explanation in ${modeId}`);

      if (q.packLab) {
        const { total, groupSize } = q.packLab;
        assert.ok(total > groupSize, `Expected total > groupSize in ${modeId}`);
        assert.ok(total % groupSize > 0, `Expected non-zero remainder in ${modeId}`);
      }

      if (q.inputType === 'numpad') {
        assert.equal(typeof q.answer, 'number');
        assert.ok(Number.isInteger(q.answer) && q.answer > 0);
      } else if (q.inputType === 'quot_rem') {
        assert.equal(typeof q.answer.q, 'number');
        assert.equal(typeof q.answer.r, 'number');
        assert.ok(q.answer.q >= 2 && q.answer.r >= 1);
        if (q.packLab) {
          assert.equal(q.answer.q * q.packLab.groupSize + q.answer.r, q.packLab.total);
          assert.ok(q.answer.r < q.packLab.groupSize);
        }
      } else if (q.inputType === 'multi_slot') {
        assert.ok(Array.isArray(q.slots) && q.slots.length === 3);
        for (const s of q.slots) {
          assert.equal(typeof q.answer[s.id], 'number');
          assert.ok(q.answer[s.id] > 0);
        }
        if (modeId === 'pack-and-split') {
          assert.equal(q.answer.groups * q.packLab.groupSize, q.answer.packed);
          assert.equal(q.answer.packed + q.answer.rem, q.packLab.total);
        }
        if (modeId === 'fraction-share') {
          // Multi-slot fraction builder must only trigger for irreducible fractions
          assert.equal(gcd(q.answer.num, q.answer.den), 1);
          assert.equal(q.answer.whole * q.answer.den + q.answer.num, q.packLab.total);
        }
      } else if (q.inputType === 'choice') {
        assert.ok(Array.isArray(q.choices) && q.choices.length === 4);
        const choiceIds = new Set(q.choices.map(c => c.id));
        assert.equal(choiceIds.size, 4, `Duplicate choice IDs in ${modeId}`);
        assert.ok(choiceIds.has(q.answer), `Answer ${q.answer} missing from choices in ${modeId}`);
        for (const c of q.choices) {
          assert.equal(c.id, c.label, `Choice id should match label for clean retry formatting in ${modeId}`);
        }
        assert.equal(formatCorrectAnswer(q), q.answer);
      }
    }
  }
});

test('buildRoundQuestions builds 10 valid questions for all 7 modes and same-division builds two 5-story anchor sets', () => {
  for (const modeId of LEFTOVERS_ANYONE_GAME.allModeIds) {
    const qs = buildRoundQuestions(modeId);
    assert.equal(qs.length, 10, `Expected 10 questions for ${modeId}`);
    const keys = new Set(qs.map(q => q.dedupeKey));
    assert.equal(keys.size, 10, `Expected 10 unique questions for ${modeId}`);
  }

  for (let run = 0; run < 20; run++) {
    const qs = buildSameDivisionRound();
    assert.equal(qs.length, 10);

    // Set 1 (indices 0..4) share one anchor division; Set 2 (indices 5..9) share a second distinct anchor
    const set1Totals = new Set(qs.slice(0, 5).map(q => `${q.packLab.total}_${q.packLab.groupSize}`));
    const set2Totals = new Set(qs.slice(5, 10).map(q => `${q.packLab.total}_${q.packLab.groupSize}`));
    assert.equal(set1Totals.size, 1);
    assert.equal(set2Totals.size, 1);
    assert.notEqual(Array.from(set1Totals)[0], Array.from(set2Totals)[0]);

    // Each 5-story set covers: pack (quot_rem), round_up (numpad), drop (numpad), remainder (numpad), fraction (choice)
    for (const offset of [0, 5]) {
      assert.equal(qs[offset].inputType, 'quot_rem');
      assert.equal(qs[offset + 1].inputType, 'numpad');
      assert.equal(qs[offset + 2].inputType, 'numpad');
      assert.equal(qs[offset + 3].inputType, 'numpad');
      assert.equal(qs[offset + 4].inputType, 'choice');
      const { total, groupSize } = qs[offset].packLab;
      const q = Math.floor(total / groupSize);
      const r = total % groupSize;
      assert.deepEqual(qs[offset].answer, { q, r });
      assert.equal(qs[offset + 1].answer, q + 1);
      assert.equal(qs[offset + 2].answer, q);
      assert.equal(qs[offset + 3].answer, r);
      assert.ok(qs[offset + 4].answer.startsWith(formatMixedNumber(q, r, groupSize)));
    }
  }
});

test('diagnoseWrongAttempt catches Hanna’s exact worksheet misconceptions', () => {
  // 52 ÷ 8 = 6 R 4 -> Hanna wrote 48 R 6
  const diagPack = buildDiagnostics({ total: 52, groupSize: 8, quotient: 6, remainder: 4, rule: 'pack', itemLabel: 'cupcakes', groupLabel: 'plates' });
  const tipProduct = diagPack({ type: 'quot_rem', q: 48, r: 6 });
  assert.ok(tipProduct.includes('48') && tipProduct.includes('6'));

  const tipBigRem = diagPack({ type: 'quot_rem', q: 5, r: 12 });
  assert.ok(tipBigRem.includes('smaller than <strong>8</strong>'));

  // 45 ÷ 6 books (full boxes = 7) -> Hanna rounded up to 8
  const diagDrop = buildDiagnostics({ total: 45, groupSize: 6, quotient: 7, remainder: 3, rule: 'drop', itemLabel: 'books', groupLabel: 'boxes', cluePhrase: 'full boxes' });
  const tipDrop = diagDrop({ type: 'numpad', value: 8 });
  assert.ok(tipDrop.includes('drop') && tipDrop.includes('7'));

  // 52 ÷ 8 pencils (enough for all = 7) -> Hanna dropped to 6 (or wrote 48)
  const diagRound = buildDiagnostics({ total: 52, groupSize: 8, quotient: 6, remainder: 4, rule: 'round_up', itemLabel: 'pencils', groupLabel: 'packages' });
  assert.ok(diagRound({ type: 'numpad', value: 6 }).includes('6 + 1 = 7'));
  assert.ok(diagRound({ type: 'numpad', value: 48 }).includes('48'));

  // Remainder-is-answer -> entering quotient instead of remainder
  const diagRem = buildDiagnostics({ total: 52, groupSize: 8, quotient: 6, remainder: 4, rule: 'remainder', itemLabel: 'chocolates', groupLabel: 'boxes' });
  assert.ok(diagRem({ type: 'numpad', value: 6 }).includes('4'));

  // Fraction helpers
  assert.deepEqual(simplifyFraction(3, 6), { num: 1, den: 2, divisor: 3 });
  assert.deepEqual(simplifyFraction(4, 8), { num: 1, den: 2, divisor: 4 });
  assert.equal(formatMixedNumber(7, 3, 6), '7 ½');
  assert.equal(formatMixedNumber(6, 4, 8), '6 ½');
});

test('renderPackLabDrawerHTML steps from 0 to full groups and renders fraction slices cleanly', () => {
  const packLab = { total: 52, groupSize: 8, itemLabel: 'cupcakes', groupLabel: 'plates', itemEmoji: '🧁', canSlice: true };
  const html0 = renderPackLabDrawerHTML(packLab, 0, false);
  assert.ok(html0.includes('Total: <strong>52</strong>'));
  assert.ok(html0.includes('Full plates: <strong>0</strong>'));
  assert.ok(html0.includes('Unpacked: <strong>52</strong>'));

  const htmlFull = renderPackLabDrawerHTML(packLab, 6, false);
  assert.ok(htmlFull.includes('Full plates: <strong>6</strong>'));
  assert.ok(htmlFull.includes('6 × 8 = 48'));
  assert.ok(htmlFull.includes('52 − 48 = 4'));
  assert.ok(htmlFull.includes('data-action="pack-lab-slice"'));

  const htmlSliced = renderPackLabDrawerHTML(packLab, 6, true);
  assert.ok(htmlSliced.includes('4/8'));
  assert.ok(htmlSliced.includes('1/2'));
  assert.ok(htmlSliced.includes('<svg'));
});

test('Ten first-try solves awards 10 ⭐ and hatches 1 dragon egg', () => {
  const family = createDefaultFamilyState(GAMES);
  const save = getGameSave(family, 'grade3', LEFTOVERS_ANYONE_GAME);
  assert.deepEqual(save.unlockedDragons, ['01_clay']);

  const res = applyRoundCompletion({
    gameSave: save,
    gameDef: LEFTOVERS_ANYONE_GAME,
    modeId: 'pack-and-split',
    firstTryCount: 10
  });
  assert.equal(res.starsEarned, 10);
  assert.equal(res.pendingUnlocks.length, 1);
  assert.equal(res.pendingUnlocks[0].id, '05_sunny');
  assert.ok(save.unlockedDragons.includes('05_sunny'));

  const mixRes = applyRoundCompletion({
    gameSave: save,
    gameDef: LEFTOVERS_ANYONE_GAME,
    modeId: 'mix',
    firstTryCount: 8
  });
  assert.equal(mixRes.starsEarned, 9); // 8 + 1 Daily Mix bonus
});

test('Arena controller toggles Pack & Slice Lab and displays targeted diagnostic nudge on wrong attempt', () => {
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
    'sprint-pace-hud', 'arena-coach-img', 'arena-coach-speech', 'question-stage', 'learning-feedback',
    'input-panel', 'packlab-container', 'slot-main', 'slot-q', 'slot-r'
  ].forEach(makeEl);

  const prevDoc = globalThis.document;
  globalThis.document = {
    getElementById: (id) => elements.get(id) || null,
    querySelectorAll: () => []
  };

  try {
    const family = createDefaultFamilyState(GAMES);
    const gameSave = getGameSave(family, 'grade3', LEFTOVERS_ANYONE_GAME);
    const customGameDef = {
      ...LEFTOVERS_ANYONE_GAME,
      buildRoundQuestions: () => [{
        dedupeKey: 'test_52_8',
        domainId: 'round-or-drop',
        skillKey: 'lo_drop_rem',
        skillLabel: 'Drop Leftovers',
        topicLabel: 'Round Up or Drop?',
        inputType: 'numpad',
        fluencySeconds: 20,
        enablePackLab: true,
        packLab: { total: 52, groupSize: 8, itemLabel: 'cupcakes', groupLabel: 'plates', itemEmoji: '🧁', canSlice: true },
        prompt: '52 cupcakes on plates of 8. How many full plates?',
        stageHTML: '<div id="slot-main">?</div>',
        answer: 6,
        diagnoseWrongAttempt: buildDiagnostics({ total: 52, groupSize: 8, quotient: 6, remainder: 4, rule: 'drop', itemLabel: 'cupcakes', groupLabel: 'plates', cluePhrase: 'full plates' }),
        explanationHTML: '52 ÷ 8 = 6 R 4 -> 6 full plates.'
      }]
    };

    const arenaEl = makeEl('arena-screen');
    const shellEl = makeEl('shell-main');
    const controller = createArenaController({
      arenaEl,
      shellEl,
      confettiLayerEl: makeEl('confetti-layer'),
      modalResultsEl: makeEl('modal-results'),
      modalUnlockEl: makeEl('modal-unlock'),
      modalDetailEl: makeEl('modal-dragon-detail'),
      getContext: () => ({ familyState: family, gameDef: customGameDef, gameSave }),
      onSave: () => {},
      onRenderHub: () => {}
    });

    controller.startRound('round-or-drop');
    assert.ok(elements.get('question-stage').innerHTML.includes('data-action="toggle-pack-lab"'));

    // Open Pack & Slice Lab and step to all full groups + slice
    controller.handleAction({ dataset: { action: 'toggle-pack-lab' } });
    assert.equal(elements.get('packlab-container').classList.contains('hidden'), false);
    controller.handleAction({ dataset: { action: 'pack-lab-fill' } });
    assert.ok(elements.get('packlab-container').innerHTML.includes('52 − 48 = 4'));
    controller.handleAction({ dataset: { action: 'pack-lab-slice' } });
    assert.ok(elements.get('packlab-container').innerHTML.includes('1/2'));

    // Enter Hanna's classic wrong answer (48 instead of 6) and check diagnostic nudge!
    controller.handleAction({ dataset: { action: 'press-digit', digit: '4' } });
    controller.handleAction({ dataset: { action: 'press-digit', digit: '8' } });
    controller.handleAction({ dataset: { action: 'press-enter' } });
    const fbHtml = elements.get('learning-feedback').innerHTML;
    assert.ok(fbHtml.includes('class="diagnostic-nudge"'));
    assert.ok(fbHtml.includes('48') && fbHtml.includes('total cupcakes packed'));

    controller.resetRound();
    assert.equal(createRoundState('mix', []).packLabGroups, 0);
  } finally {
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
  }
});
