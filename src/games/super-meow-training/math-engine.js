import { shuffle } from '../../shared/math.js';
import { ABILITIES, FIRST_GRADE_CHEER, TEST_RULES } from './config.js';

function buildPairs(minA, maxA, minB, maxB) {
  const out = [];
  for (let a = minA; a <= maxA; a++) {
    for (let b = minB; b <= maxB; b++) {
      out.push([a, b]);
    }
  }
  return out;
}

function createShuffledDeck(items, toQuestion) {
  let bag = [];
  let idx = 0;
  let lastKey = '';

  function refill() {
    bag = shuffle(items);
    idx = 0;
    if (bag.length > 1 && lastKey) {
      const firstQ = toQuestion(bag[0]);
      if (firstQ.key === lastKey) {
        const swapIdx = bag.findIndex((it, i) => i > 0 && toQuestion(it).key !== lastKey);
        if (swapIdx > 0) {
          const tmp = bag[0];
          bag[0] = bag[swapIdx];
          bag[swapIdx] = tmp;
        }
      }
    }
  }

  return {
    poolSize: items.length,
    next() {
      if (idx >= bag.length) refill();
      const q = toQuestion(bag[idx++]);
      lastKey = q.key;
      return q;
    }
  };
}

/**
 * 1st-grade addition only: 1 + 1 up to 10 + 10.
 * Used for Join War 1st-grade monsters and Queen Monster 1st-grade quiz.
 */
export function createGrade1AdditionDeck() {
  const pairs = buildPairs(1, 10, 1, 10);
  return createShuffledDeck(pairs, ([a, b]) => ({
    key: `add_${a}_${b}`,
    grade: 1,
    op: '+',
    a,
    b,
    answer: a + b,
    display: `${a} + ${b}`,
    prompt: `${a} + ${b} = ?`,
    hint: `Start at ${Math.max(a, b)} and count up ${Math.min(a, b)} → ${a + b}!`
  }));
}

/**
 * 1st-grade Blood Circle test: mixed Addition (1+1 to 10+10) and Subtraction
 * within 20 (minuend 2..20, subtrahend 1..min(10, minuend), non-negative result).
 */
export function createGrade1AddSubTestDeck() {
  const items = [];
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      items.push({ op: '+', a, b, answer: a + b });
    }
  }
  for (let total = 2; total <= 20; total++) {
    const maxSub = Math.min(10, total);
    const minSub = Math.max(1, total - 10);
    for (let sub = minSub; sub <= maxSub; sub++) {
      items.push({ op: '−', a: total, b: sub, answer: total - sub });
    }
  }
  return createShuffledDeck(items, (it) => ({
    key: `${it.op}_${it.a}_${it.b}`,
    grade: 1,
    op: it.op,
    a: it.a,
    b: it.b,
    answer: it.answer,
    display: `${it.a} ${it.op} ${it.b}`,
    prompt: `${it.a} ${it.op} ${it.b} = ?`,
    hint: it.op === '+'
      ? `${it.a} + ${it.b} = ${it.answer}!`
      : `${it.a} − ${it.b} = ${it.answer} (because ${it.answer} + ${it.b} = ${it.a})!`
  }));
}

/**
 * 3rd-grade multiplication: 1 × 1 up to 12 × 12.
 * Used for Fire Circle 4-min test, Join War 3rd-grade monsters, and Queen Monster 3rd-grade quiz.
 */
export function createGrade3MultiplicationDeck() {
  const pairs = buildPairs(1, 12, 1, 12);
  return createShuffledDeck(pairs, ([a, b]) => ({
    key: `mul_${a}_${b}`,
    grade: 3,
    op: '×',
    a,
    b,
    answer: a * b,
    display: `${a} × ${b}`,
    prompt: `${a} × ${b} = ?`,
    hint: `${a} groups of ${b} equals ${a * b}!`
  }));
}

/**
 * Evaluates a completed 1st-grade Blood Circle test.
 * 1st graders ALWAYS get "Awsome Trianing!" after every test regardless of score.
 * Completing 65+ questions within 4:30 (270s) unlocks realistic pictures of all characters.
 */
export function evaluateGrade1TestResult({ completedCount = 0, correctCount = 0, elapsedSec = 270 }) {
  const rule = TEST_RULES.grade1;
  const safeCompleted = Math.max(0, Math.floor(Number(completedCount) || 0));
  const safeCorrect = Math.max(0, Math.min(safeCompleted, Math.floor(Number(correctCount) || 0)));
  const safeElapsed = Math.max(0, Number(elapsedSec) || 0);
  const goalMet = safeCompleted >= rule.goalQuestions && safeElapsed <= rule.durationSec + 0.5;
  return {
    cheer: FIRST_GRADE_CHEER,
    completedCount: safeCompleted,
    correctCount: safeCorrect,
    goalQuestions: rule.goalQuestions,
    durationSec: rule.durationSec,
    goalMet,
    unlockedRealisticPictures: goalMet
  };
}

/**
 * Evaluates a completed 3rd-grade Fire Circle test (4:00, goal 100).
 * Milestones unlock abilities progressively:
 *   40+ -> Silk Song
 *   70+ -> Scare of the Wind
 *  100+ -> Mirror Force
 */
export function evaluateGrade3TestResult({ correctCount = 0, attemptedCount = 0, elapsedSec = 240, existingAbilities = [] }) {
  const rule = TEST_RULES.grade3;
  const safeCorrect = Math.max(0, Math.floor(Number(correctCount) || 0));
  const safeAttempted = Math.max(safeCorrect, Math.floor(Number(attemptedCount) || 0));
  const safeElapsed = Math.max(0, Number(elapsedSec) || 0);
  const withinTime = safeElapsed <= rule.durationSec + 0.5;
  const earnedIds = withinTime
    ? rule.milestones.filter(m => safeCorrect >= m.score).map(m => m.abilityId)
    : [];
  const prevSet = new Set(Array.isArray(existingAbilities) ? existingAbilities : []);
  const newlyUnlockedIds = earnedIds.filter(id => !prevSet.has(id));
  const newlyUnlocked = newlyUnlockedIds
    .map(id => ABILITIES.find(a => a.id === id))
    .filter(Boolean);

  return {
    correctCount: safeCorrect,
    attemptedCount: safeAttempted,
    goalQuestions: rule.goalQuestions,
    durationSec: rule.durationSec,
    goalMet: withinTime && safeCorrect >= rule.goalQuestions,
    earnedAbilityIds: earnedIds,
    newlyUnlockedIds,
    newlyUnlocked
  };
}
