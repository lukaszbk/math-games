import { shuffle } from '../../../shared/math.js';
import { ALL_MODES_META, MIX_META } from '../modes.js';

const MODE_SHORT_TITLES = Object.fromEntries(
  ALL_MODES_META.map(m => [m.id, m.id === 'mix' ? '100-Fact Race (≤20)' : m.shortTitle])
);

function buildAdd20Facts() {
  const facts = [];
  for (let a = 1; a <= 10; a++) {
    for (let b = 1; b <= 10; b++) {
      facts.push({ op: '+', a, b, answer: a + b });
    }
  }
  return facts;
}

function buildSub20Facts() {
  const facts = [];
  for (let x = 1; x <= 10; x++) {
    for (let y = 1; y <= 10; y++) {
      facts.push({ op: '-', a: x + y, b: y, answer: x });
    }
  }
  return facts;
}

function buildWithin10Facts() {
  const facts = [];
  for (let a = 1; a <= 9; a++) {
    for (let b = 1; b <= 10 - a; b++) {
      facts.push({ op: '+', a, b, answer: a + b });
    }
  }
  for (let c = 2; c <= 10; c++) {
    for (let b = 1; b < c; b++) {
      facts.push({ op: '-', a: c, b, answer: c - b });
    }
  }
  return facts;
}

function buildStretch30Facts() {
  const facts = [];
  for (let a = 11; a <= 28; a++) {
    for (let b = 2; b <= 10; b++) {
      const sum = a + b;
      if (sum >= 21 && sum <= 30) {
        facts.push({ op: '+', a, b, answer: sum });
      }
    }
  }
  for (let c = 21; c <= 30; c++) {
    for (let b = 2; b <= 10; b++) {
      const diff = c - b;
      if (diff >= 11) {
        facts.push({ op: '-', a: c, b, answer: diff });
      }
    }
  }
  return facts;
}

export function getModeFacts(modeId) {
  switch (modeId) {
    case 'add_20':
      return buildAdd20Facts();
    case 'sub_20':
      return buildSub20Facts();
    case 'within_10':
      return buildWithin10Facts();
    case 'stretch_30':
      return buildStretch30Facts();
    case 'mix':
    case 'quick_25':
    case 'half_50':
    default:
      return [...buildAdd20Facts(), ...buildSub20Facts()];
  }
}

function getFactFamilyKey(fact) {
  if (!fact) return '';
  if (fact.op === '+') {
    const lo = Math.min(fact.a, fact.b);
    const hi = Math.max(fact.a, fact.b);
    return `${lo}_${hi}_${fact.answer}`;
  }
  const lo = Math.min(fact.b, fact.answer);
  const hi = Math.max(fact.b, fact.answer);
  return `${lo}_${hi}_${fact.a}`;
}

function isRelatedPair(f1, f2) {
  if (!f1 || !f2) return false;
  return getFactFamilyKey(f1) === getFactFamilyKey(f2);
}

function buildMentalMathTip(fact) {
  const { op, a, b, answer } = fact;
  if (op === '+') {
    const eq = `<strong>${a} + ${b} = ${answer}</strong>`;
    if (a === 10 || b === 10) {
      const other = a === 10 ? b : a;
      return `Adding 10 jumps up one ten! 10 and ${other} makes ${eq}!`;
    }
    if (answer === 10) {
      return `Friends of 10! ${a} and ${b} are partners that make 10 → ${eq}!`;
    }
    if (a === b) {
      return `Double fact! Two ${a}s make ${answer} → ${eq}!`;
    }
    if (Math.abs(a - b) === 1 && a <= 10 && b <= 10) {
      const small = Math.min(a, b);
      return `Near-double! ${small} + ${small} = ${small * 2}, plus 1 more is ${answer} → ${eq}!`;
    }
    if (a <= 10 && b <= 10 && answer > 10) {
      const big = Math.max(a, b);
      const small = Math.min(a, b);
      const toTen = 10 - big;
      const leftover = small - toTen;
      return `Make 10 first! ${big} + ${toTen} = 10, then 10 + ${leftover} = ${answer} → ${eq}!`;
    }
    if (answer > 20) {
      if (a < 20) {
        const toTwenty = 20 - a;
        const leftover = b - toTwenty;
        return `Make 20 first! ${a} + ${toTwenty} = 20, then 20 + ${leftover} = ${answer} → ${eq}!`;
      }
      return `Add the ones! ${a % 10} + ${b} = ${(a % 10) + b}, so ${eq}!`;
    }
    const big = Math.max(a, b);
    const small = Math.min(a, b);
    return `Start at ${big} and count on ${small} more → ${eq}!`;
  }

  const eq = `<strong>${a} − ${b} = ${answer}</strong>`;
  if (b === 10) {
    return `Subtracting 10 takes away one ten! ${eq}!`;
  }
  if (a === 10) {
    return `Friends of 10! Since ${b} + ${answer} = 10, ${eq}!`;
  }
  if (a === b * 2) {
    return `Double fact in reverse! Since ${b} + ${b} = ${a}, ${eq}!`;
  }
  if (a > 10 && a <= 20 && answer < 10) {
    const toTen = a - 10;
    const leftover = b - toTen;
    return `Hop down to 10 first! ${a} − ${toTen} = 10, then 10 − ${leftover} = ${answer} → ${eq}!`;
  }
  if (a > 20 && answer < 20) {
    const toTwenty = a - 20;
    const leftover = b - toTwenty;
    return `Hop down to 20 first! ${a} − ${toTwenty} = 20, then 20 − ${leftover} = ${answer} → ${eq}!`;
  }
  return `Think addition! Since ${answer} + ${b} = ${a}, ${eq}!`;
}

function getSkillMeta(fact) {
  if (fact.op === '+') {
    if (fact.answer > 20) return { skillKey: 'add_to_30', skillLabel: 'Stretch Addition (21–30)' };
    if (fact.answer > 10) return { skillKey: 'add_make_10', skillLabel: 'Addition Across 10 (11–20)' };
    return { skillKey: 'add_within_10', skillLabel: 'Addition Within 10' };
  }
  if (fact.a > 20) return { skillKey: 'sub_to_30', skillLabel: 'Stretch Subtraction (21–30)' };
  if (fact.a > 10) return { skillKey: 'sub_cross_10', skillLabel: 'Subtraction Across 10 (11–20)' };
  return { skillKey: 'sub_within_10', skillLabel: 'Subtraction Within 10' };
}

function buildBalancedShuffledBag(baseFacts) {
  const adds = shuffle(baseFacts.filter(f => f.op === '+'));
  const subs = shuffle(baseFacts.filter(f => f.op === '-'));

  if (adds.length === 0 || subs.length === 0) {
    return shuffle(baseFacts);
  }

  // Merge in balanced randomized order (never more than 3 of the same op in a row)
  const out = [];
  let ai = 0;
  let si = 0;
  let runOp = null;
  let runLen = 0;

  while (ai < adds.length || si < subs.length) {
    let pickOp;
    if (ai >= adds.length) {
      pickOp = '-';
    } else if (si >= subs.length) {
      pickOp = '+';
    } else if (runLen >= 3) {
      pickOp = runOp === '+' ? '-' : '+';
    } else {
      const remAdd = adds.length - ai;
      const remSub = subs.length - si;
      const probAdd = remAdd / (remAdd + remSub);
      pickOp = Math.random() < probAdd ? '+' : '-';
    }

    if (pickOp === '+') {
      out.push(adds[ai++]);
    } else {
      out.push(subs[si++]);
    }

    if (pickOp === runOp) {
      runLen++;
    } else {
      runOp = pickOp;
      runLen = 1;
    }
  }
  return out;
}

export function createSprintQuestionDeck(modeId = 'mix') {
  const resolvedMode = MODE_SHORT_TITLES[modeId] ? modeId : MIX_META.id;
  const baseFacts = getModeFacts(resolvedMode);
  const topicLabel = MODE_SHORT_TITLES[resolvedMode];

  let bag = [];
  let cursor = 0;
  let lastFact = null;

  function refill() {
    bag = buildBalancedShuffledBag(baseFacts);
    cursor = 0;

    if (bag.length <= 1) return;

    if (lastFact && isRelatedPair(bag[0], lastFact)) {
      const swapIdx = bag.findIndex((f, idx) => idx > 0 && !isRelatedPair(f, lastFact));
      if (swapIdx > 0) {
        const tmp = bag[0];
        bag[0] = bag[swapIdx];
        bag[swapIdx] = tmp;
      }
    }

    for (let i = 1; i < bag.length; i++) {
      if (!isRelatedPair(bag[i], bag[i - 1])) continue;
      const rightNeighbor = i + 1 < bag.length ? bag[i + 1] : null;
      let swapIdx = -1;
      for (let pass = 0; pass < 2 && swapIdx === -1; pass++) {
        const start = pass === 0 ? i + 1 : 0;
        const end = pass === 0 ? bag.length : i - 1;
        for (let j = start; j < end; j++) {
          const leftJ = j === 0 ? lastFact : bag[j - 1];
          const rightJ = j + 1 < bag.length ? bag[j + 1] : null;
          if (
            !isRelatedPair(bag[j], bag[i - 1]) &&
            !isRelatedPair(bag[j], rightNeighbor) &&
            !isRelatedPair(bag[i], leftJ) &&
            !isRelatedPair(bag[i], rightJ)
          ) {
            swapIdx = j;
            break;
          }
        }
      }
      if (swapIdx !== -1) {
        const tmp = bag[i];
        bag[i] = bag[swapIdx];
        bag[swapIdx] = tmp;
      }
    }
  }

  function nextQuestion() {
    if (cursor >= bag.length) {
      refill();
    }
    const fact = bag[cursor++];
    lastFact = fact;
    const opSymbol = fact.op === '+' ? '+' : '−';
    const { skillKey, skillLabel } = getSkillMeta(fact);
    return {
      dedupeKey: `${fact.op === '+' ? 'add' : 'sub'}_${fact.a}_${fact.b}`,
      domainId: resolvedMode,
      skillKey,
      skillLabel,
      topicLabel,
      inputType: 'numpad',
      op: fact.op,
      a: fact.a,
      b: fact.b,
      answer: fact.answer,
      prompt: 'Solve as fast and accurately as you can!',
      stageHTML: `<div class="equation-hero"><span class="eq-num">${fact.a}</span> <span class="eq-op">${opSymbol}</span> <span class="eq-num">${fact.b}</span> <span class="eq-op">=</span> <span id="slot-main" class="answer-slot active">?</span></div>`,
      promptText: `${fact.a} ${opSymbol} ${fact.b} = ?`,
      correctText: String(fact.answer),
      explanationHTML: buildMentalMathTip(fact)
    };
  }

  return {
    modeId: resolvedMode,
    poolSize: baseFacts.length,
    nextQuestion
  };
}

export function buildRoundQuestions(modeId, count = 10) {
  const deck = createSprintQuestionDeck(modeId);
  const out = [];
  for (let i = 0; i < count; i++) {
    out.push(deck.nextQuestion());
  }
  return out;
}
