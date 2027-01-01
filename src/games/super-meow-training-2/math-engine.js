import {
  gcd,
  getFactorPairs,
  getFactors,
  isPrime,
  isSquare,
  lcm,
  pick,
  primeFactorList,
  randInt,
  shuffle
} from '../../shared/math.js';

let nextPuzzleSeq = 1;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Computes progressive puzzle difficulty on a 1.0..10.0 scale:
 * - Grows with the monster's base/end uniqueness tier
 * - Starts easier on hit 0 and climbs across the fight
 * - Spikes +1.0 on the Final Blow so the finishing hit is always the toughest puzzle
 */
export function computePuzzleDifficulty({
  baseDiff = 1.5,
  endDiff = 4.0,
  hitIndex = 0,
  totalHits = 5,
  isFinalBlow = false,
  difficultyOffset = 0
} = {}) {
  const safeTotal = Math.max(1, Number(totalHits) || 1);
  const safeHit = clamp(Number(hitIndex) || 0, 0, Math.max(0, safeTotal - 1));
  const progress = safeTotal <= 1 ? 1 : safeHit / (safeTotal - 1);
  const raw = baseDiff + (endDiff - baseDiff) * progress + (isFinalBlow ? 1.0 : 0) + (Number(difficultyOffset) || 0);
  return Math.round(clamp(raw, 1.0, 10.0) * 10) / 10;
}

function makePuzzle(fields) {
  return Object.assign({
    id: `puz_${nextPuzzleSeq++}`,
    choices: null,
    subPrompt: ''
  }, fields);
}

// 1. MULTIPLICATION (from Multiplication Facts & Market Stories)
function genMultiplication(diff) {
  if (diff < 3.0) {
    const a = randInt(2, 6);
    const b = randInt(2, 9);
    const ans = a * b;
    return makePuzzle({
      category: 'multiplication',
      categoryLabel: '✖️ Multiplication',
      inputType: 'number',
      prompt: `${a} × ${b} = ?`,
      answer: ans,
      hint: `Count ${a} groups of ${b}.`,
      explanation: `${a} × ${b} = ${ans}.`
    });
  }
  if (diff < 6.0) {
    if (Math.random() < 0.35) {
      const a = randInt(3, 9);
      const b = randInt(4, 12);
      const prod = a * b;
      return makePuzzle({
        category: 'multiplication',
        categoryLabel: '✖️ Missing Factor',
        inputType: 'number',
        prompt: `${a} × ? = ${prod}`,
        subPrompt: 'Find the missing factor!',
        answer: b,
        hint: `Divide ${prod} by ${a}.`,
        explanation: `${a} × ${b} = ${prod}.`
      });
    }
    const a = randInt(6, 11);
    const b = randInt(4, 11);
    const ans = a * b;
    return makePuzzle({
      category: 'multiplication',
      categoryLabel: '✖️ Multiplication',
      inputType: 'number',
      prompt: `${a} × ${b} = ?`,
      answer: ans,
      hint: `Break it up: ${a} × ${Math.floor(b / 2)} + ${a} × ${b - Math.floor(b / 2)}.`,
      explanation: `${a} × ${b} = ${ans}.`
    });
  }
  if (diff < 8.2) {
    const a = pick([7, 8, 9, 11, 12]);
    const b = pick([6, 7, 8, 9, 11, 12]);
    const ans = a * b;
    return makePuzzle({
      category: 'multiplication',
      categoryLabel: '✖️ Master Multiplication',
      inputType: 'number',
      prompt: `${a} × ${b} = ?`,
      answer: ans,
      hint: `Try (${a} × 10) ${b >= 10 ? '+' : '−'} (${a} × ${Math.abs(b - 10)}).`,
      explanation: `${a} × ${b} = ${ans}.`
    });
  }
  // High tier: 2-digit × 1-digit mental multiplication (inspired by Money Match Market)
  const a = randInt(13, 28);
  const b = randInt(3, 7);
  const ans = a * b;
  const tens = Math.floor(a / 10) * 10;
  const ones = a % 10;
  return makePuzzle({
    category: 'multiplication',
    categoryLabel: '✖️ Big Multiplication',
    inputType: 'number',
    prompt: `${a} × ${b} = ?`,
    subPrompt: 'Split tens and ones to strike hard!',
    answer: ans,
    hint: `(${tens} × ${b}) + (${ones} × ${b}) = ${tens * b} + ${ones * b}.`,
    explanation: `${a} × ${b} = ${tens * b} + ${ones * b} = ${ans}.`
  });
}

// 2. DIVISION & LEFTOVERS (from Factors & Multiples + Leftovers Anyone!)
function genDivisionLeftovers(diff) {
  if (diff < 3.8) {
    const d = randInt(2, 8);
    const q = randInt(3, 9);
    const total = d * q;
    return makePuzzle({
      category: 'division_remainders',
      categoryLabel: '➗ Division',
      inputType: 'number',
      prompt: `${total} ÷ ${d} = ?`,
      answer: q,
      hint: `What times ${d} equals ${total}?`,
      explanation: `${total} ÷ ${d} = ${q} because ${d} × ${q} = ${total}.`
    });
  }
  if (diff < 7.0) {
    const d = randInt(4, 9);
    const q = randInt(3, 8);
    const r = randInt(1, d - 1);
    const total = d * q + r;
    if (Math.random() < 0.6) {
      return makePuzzle({
        category: 'division_remainders',
        categoryLabel: '🧺 Remainder',
        inputType: 'number',
        prompt: `What is the remainder of ${total} ÷ ${d}?`,
        subPrompt: `${d} × ${q} = ${d * q}, how many left over?`,
        answer: r,
        hint: `Find the largest multiple of ${d} ≤ ${total}, then subtract!`,
        explanation: `${total} ÷ ${d} = ${q} R ${r} (since ${d} × ${q} = ${d * q} and ${total} − ${d * q} = ${r}).`
      });
    }
    return makePuzzle({
      category: 'division_remainders',
      categoryLabel: '📦 Full Groups',
      inputType: 'number',
      prompt: `${total} potions packed ${d} per crate. How many FULL crates?`,
      answer: q,
      hint: `Divide ${total} by ${d} and drop the leftover ${r}.`,
      explanation: `${total} ÷ ${d} = ${q} R ${r}, so ${q} full crates.`
    });
  }
  // High tier: Round-Up vs How Many More story (Leftovers Anyone!)
  const d = randInt(5, 9);
  const q = randInt(5, 9);
  const r = randInt(1, d - 1);
  const total = d * q + r;
  if (Math.random() < 0.55) {
    const ans = q + 1;
    return makePuzzle({
      category: 'division_remainders',
      categoryLabel: '🚐 Leftover Story',
      inputType: 'number',
      prompt: `${total} hero cats ride wagons holding ${d} cats each. How many wagons are needed for ALL cats?`,
      subPrompt: 'Think: Round Up or Drop the leftover?',
      answer: ans,
      hint: `${total} ÷ ${d} = ${q} R ${r}. The ${r} leftover cats still need a wagon!`,
      explanation: `${q} full wagons + 1 extra wagon for the ${r} remaining cats = ${ans} wagons.`
    });
  }
  const needed = d - r;
  return makePuzzle({
    category: 'division_remainders',
    categoryLabel: '🎯 Fill the Crate',
    inputType: 'number',
    prompt: `You have ${total} gems and chests hold ${d} each. How many MORE gems fill the last partial chest?`,
    answer: needed,
    hint: `${total} ÷ ${d} = ${q} R ${r}. How many more to reach ${d}?`,
    explanation: `${r} gems are in the last chest, so ${d} − ${r} = ${needed} more fill it.`
  });
}

// 3. FACTORS & FACTOR PAIRS (from Factors & Multiples)
function genFactors(diff) {
  if (diff < 3.8) {
    const pool = [12, 16, 18, 20, 24, 28, 30, 32, 36];
    const n = pick(pool);
    const pairs = getFactorPairs(n).filter(([a, b]) => a > 1 && a !== b);
    const [a, b] = pick(pairs.length ? pairs : getFactorPairs(n));
    return makePuzzle({
      category: 'factors',
      categoryLabel: '🌈 Factor Pair',
      inputType: 'number',
      prompt: `Factor pair of ${n}: ${a} and ?`,
      subPrompt: `${a} × ? = ${n}`,
      answer: b,
      hint: `Divide ${n} by ${a}.`,
      explanation: `${a} × ${b} = ${n}, so (${a}, ${b}) is a factor pair of ${n}.`
    });
  }
  if (diff < 6.8) {
    const pool = [24, 28, 30, 32, 36, 40, 42, 45, 48, 54, 56, 60];
    const n = pick(pool);
    const facts = getFactors(n).filter(f => f > 1 && f < n);
    const nonFacts = [];
    for (let k = 2; k <= Math.min(20, n - 1); k++) {
      if (n % k !== 0) nonFacts.push(k);
    }
    if (Math.random() < 0.5 && facts.length >= 3 && nonFacts.length >= 1) {
      const picks = shuffle(facts).slice(0, 3);
      const impostor = pick(nonFacts);
      const choices = shuffle([...picks, impostor]).map(v => ({ label: String(v), value: String(v) }));
      return makePuzzle({
        category: 'factors',
        categoryLabel: '🕵️ Factor Impostor',
        inputType: 'choice',
        prompt: `Which number is NOT a factor of ${n}?`,
        choices,
        answer: String(impostor),
        hint: `Check which number does NOT divide ${n} evenly.`,
        explanation: `${n} ÷ ${impostor} leaves a remainder ${n % impostor}, so ${impostor} is not a factor of ${n}.`
      });
    }
    const trueFact = pick(facts);
    const decoys = shuffle(nonFacts).slice(0, 3);
    const choices = shuffle([trueFact, ...decoys]).map(v => ({ label: String(v), value: String(v) }));
    return makePuzzle({
      category: 'factors',
      categoryLabel: '🌈 Spot the Factor',
      inputType: 'choice',
      prompt: `Which number IS a factor of ${n}?`,
      choices,
      answer: String(trueFact),
      hint: `A factor divides ${n} with remainder 0.`,
      explanation: `${n} ÷ ${trueFact} = ${n / trueFact} evenly!`
    });
  }
  // High tier: factor count or big factor pair up to 96
  if (Math.random() < 0.45) {
    const n = pick([12, 16, 18, 20, 24, 28, 30, 36]);
    const facts = getFactors(n);
    return makePuzzle({
      category: 'factors',
      categoryLabel: '🌈 Count Factors',
      inputType: 'number',
      prompt: `How many total factors does ${n} have?`,
      subPrompt: 'Include 1 and the number itself!',
      answer: facts.length,
      hint: `List factor pairs of ${n}: ${getFactorPairs(n).map(([x, y]) => `${x}×${y}`).join(', ')}.`,
      explanation: `Factors of ${n} are ${facts.join(', ')} (${facts.length} total).`
    });
  }
  const bigPool = [54, 56, 63, 64, 72, 75, 78, 84, 90, 96];
  const n = pick(bigPool);
  const pairs = getFactorPairs(n).filter(([a, b]) => a >= 3 && a <= 12 && b >= 6);
  const [a, b] = pick(pairs.length ? pairs : getFactorPairs(n));
  return makePuzzle({
    category: 'factors',
    categoryLabel: '🌈 Big Factor Pair',
    inputType: 'number',
    prompt: `Complete the factor pair of ${n}: ${a} and ?`,
    answer: b,
    hint: `What number times ${a} gives ${n}?`,
    explanation: `${a} × ${b} = ${n}.`
  });
}

// 4. PRIMES, COMPOSITES & SQUARES (from Factors & Multiples)
const EASY_PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23];
const EASY_COMPOSITES = [4, 6, 8, 9, 10, 12, 14, 15, 16, 18, 20, 21, 22, 24, 25];
const MID_PRIMES = [29, 31, 37, 41, 43, 47];
const SNEAKY_COMPOSITES = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
const HARD_PRIMES = [53, 59, 61, 67, 71, 73, 79, 83, 89, 97];

function genPrimesSquares(diff) {
  if (diff < 3.5) {
    const pickPrime = Math.random() < 0.5;
    const n = pickPrime ? pick(EASY_PRIMES) : pick(EASY_COMPOSITES);
    const ans = pickPrime ? 'Prime' : 'Composite';
    return makePuzzle({
      category: 'primes_squares',
      categoryLabel: '✨ Prime or Composite',
      inputType: 'choice',
      prompt: `Is ${n} Prime or Composite?`,
      choices: [
        { label: '✨ Prime (only 2 factors)', value: 'Prime' },
        { label: '🧱 Composite (3+ factors)', value: 'Composite' }
      ],
      answer: ans,
      hint: `Check if anything besides 1 and ${n} divides ${n}.`,
      explanation: pickPrime
        ? `${n} is Prime — its only factors are 1 and ${n}.`
        : `${n} is Composite — its factors include ${getFactors(n).slice(0, 4).join(', ')}.`
    });
  }
  if (diff < 6.8) {
    if (Math.random() < 0.4) {
      const r = randInt(4, 12);
      const sq = r * r;
      return makePuzzle({
        category: 'primes_squares',
        categoryLabel: '🟩 Square Number',
        inputType: 'number',
        prompt: `What is the square number ${r}² (${r} × ${r})?`,
        answer: sq,
        hint: `Multiply ${r} by itself.`,
        explanation: `${r} × ${r} = ${sq}.`
      });
    }
    const p = pick([...EASY_PRIMES.slice(3), ...MID_PRIMES]);
    const decoys = shuffle(SNEAKY_COMPOSITES.filter(c => c <= 65 && c !== p)).slice(0, 3);
    const choices = shuffle([p, ...decoys]).map(v => ({ label: String(v), value: String(v) }));
    return makePuzzle({
      category: 'primes_squares',
      categoryLabel: '✨ Hunt the Prime',
      inputType: 'choice',
      prompt: 'Which number is PRIME?',
      subPrompt: 'Watch out for sneaky multiples of 3 and 7!',
      choices,
      answer: String(p),
      hint: 'Check sum of digits for ÷3 and test ÷7!',
      explanation: `${p} is Prime! The others are composite (${decoys.map(d => `${d}=${primeFactorList(d).join('×')}`).join(', ')}).`
    });
  }
  // High tier: sneaky primes up to 97 OR prime factorization missing leaf
  if (Math.random() < 0.5) {
    const n = pick([24, 28, 30, 36, 40, 42, 45, 48, 54, 60, 72]);
    const pf = primeFactorList(n);
    const missing = pf[pf.length - 1];
    const shown = pf.slice(0, -1).join(' × ');
    return makePuzzle({
      category: 'primes_squares',
      categoryLabel: '🌳 Prime Factor Tree',
      inputType: 'number',
      prompt: `${n} = ${shown} × ?`,
      subPrompt: 'Find the missing prime leaf!',
      answer: missing,
      hint: `Multiply ${shown} = ${n / missing}, then divide ${n} by ${n / missing}.`,
      explanation: `${shown} × ${missing} = ${n}.`
    });
  }
  const p = pick(HARD_PRIMES);
  const decoys = shuffle(SNEAKY_COMPOSITES.filter(c => c >= 49)).slice(0, 3);
  const choices = shuffle([p, ...decoys]).map(v => ({ label: String(v), value: String(v) }));
  return makePuzzle({
    category: 'primes_squares',
    categoryLabel: '✨ Master Prime Hunt',
    inputType: 'choice',
    prompt: 'Which number is a TRUE PRIME?',
    subPrompt: 'Tricky composites like 51, 57, 87, and 91 are hiding!',
    choices,
    answer: String(p),
    hint: 'Test divisibility by 3 (digit sum) and 7 (7×13=91)!',
    explanation: `${p} is Prime! Decoys: ${decoys.map(d => `${d}=${primeFactorList(d).join('×')}`).join(', ')}.`
  });
}

// 5. GCF (GCD) & LCM (from Factors & Multiples)
const GCF_EASY = [[8, 12], [6, 9], [10, 15], [12, 16], [9, 12], [14, 21]];
const GCF_MID = [[18, 24], [15, 25], [16, 24], [20, 30], [18, 27], [24, 32], [21, 28]];
const GCF_HARD = [[36, 54], [48, 72], [42, 56], [45, 75], [36, 60], [54, 72], [48, 64]];

const LCM_EASY = [[3, 4], [2, 5], [3, 5], [4, 6], [3, 6], [4, 5]];
const LCM_MID = [[6, 8], [4, 10], [6, 9], [5, 8], [6, 10], [8, 10]];
const LCM_HARD = [[8, 12], [9, 12], [6, 15], [10, 12], [9, 15], [8, 14], [12, 16]];

function genGcfLcm(diff) {
  const askGcf = Math.random() < 0.52;
  if (askGcf) {
    const [a, b] = pick(diff < 5.2 ? GCF_EASY : (diff < 7.6 ? GCF_MID : GCF_HARD));
    const ans = gcd(a, b);
    return makePuzzle({
      category: 'gcf_lcm',
      categoryLabel: '🏆 GCF (GCD)',
      inputType: 'number',
      prompt: `Find the Greatest Common Factor of ${a} and ${b}:`,
      subPrompt: `GCF(${a}, ${b}) = ?`,
      answer: ans,
      hint: `Find the biggest number that divides BOTH ${a} and ${b} evenly.`,
      explanation: `GCF(${a}, ${b}) = ${ans} (${a} = ${ans}×${a / ans}, ${b} = ${ans}×${b / ans}).`
    });
  }
  const [a, b] = pick(diff < 5.2 ? LCM_EASY : (diff < 7.6 ? LCM_MID : LCM_HARD));
  const ans = lcm(a, b);
  return makePuzzle({
    category: 'gcf_lcm',
    categoryLabel: '🏆 LCM',
    inputType: 'number',
    prompt: `Find the Least Common Multiple of ${a} and ${b}:`,
    subPrompt: `LCM(${a}, ${b}) = ?`,
    answer: ans,
    hint: `Skip-count by ${Math.max(a, b)} until you hit a multiple of ${Math.min(a, b)}.`,
    explanation: `LCM(${a}, ${b}) = ${ans}.`
  });
}

// 6. AREA & PERIMETER (from SuperKitties Shapes)
function genAreaPerimeter(diff) {
  if (diff < 5.5) {
    const l = randInt(4, 11);
    const w = randInt(3, 9);
    if (Math.random() < 0.5) {
      const area = l * w;
      return makePuzzle({
        category: 'area_perimeter',
        categoryLabel: '📐 Area',
        inputType: 'number',
        prompt: `What is the Area of a ${l} × ${w} rectangle?`,
        subPrompt: 'Area = Length × Width',
        answer: area,
        hint: `Multiply ${l} × ${w}.`,
        explanation: `Area = ${l} × ${w} = ${area} square units.`
      });
    }
    const perim = 2 * (l + w);
    return makePuzzle({
      category: 'area_perimeter',
      categoryLabel: '🚧 Perimeter',
      inputType: 'number',
      prompt: `What is the Perimeter of a ${l} × ${w} rectangle?`,
      subPrompt: 'Add all 4 outer sides!',
      answer: perim,
      hint: `${l} + ${w} + ${l} + ${w}.`,
      explanation: `Perimeter = 2 × (${l} + ${w}) = ${perim}.`
    });
  }
  if (diff < 7.8) {
    if (Math.random() < 0.55) {
      const w = randInt(4, 9);
      const l = randInt(6, 12);
      const area = l * w;
      return makePuzzle({
        category: 'area_perimeter',
        categoryLabel: '🔐 Mystery Side',
        inputType: 'number',
        prompt: `A rectangle has Area ${area} and width ${w}. What is its length?`,
        answer: l,
        hint: `Divide Area (${area}) by width (${w}).`,
        explanation: `${area} ÷ ${w} = ${l}.`
      });
    }
    const side = randInt(5, 14);
    const perim = side * 4;
    return makePuzzle({
      category: 'area_perimeter',
      categoryLabel: '🔐 Square Vault',
      inputType: 'number',
      prompt: `A square shield has Perimeter ${perim}. What is 1 side length?`,
      answer: side,
      hint: `A square has 4 equal sides: ${perim} ÷ 4.`,
      explanation: `${perim} ÷ 4 = ${side}.`
    });
  }
  // High tier: L-Shape composite area OR Perimeter -> Area two-step
  if (Math.random() < 0.55) {
    const l1 = randInt(5, 9);
    const w1 = randInt(3, 6);
    const l2 = randInt(4, 8);
    const w2 = randInt(3, 5);
    const ans = l1 * w1 + l2 * w2;
    return makePuzzle({
      category: 'area_perimeter',
      categoryLabel: '🏰 L-Shape Area',
      inputType: 'number',
      prompt: `An L-shape castle is a ${l1}×${w1} room joined to a ${l2}×${w2} room. Total Area = ?`,
      answer: ans,
      hint: `Add (${l1} × ${w1}) + (${l2} × ${w2}).`,
      explanation: `${l1 * w1} + ${l2 * w2} = ${ans} sq units.`
    });
  }
  const l = randInt(7, 12);
  const w = randInt(4, 8);
  const perim = 2 * (l + w);
  const area = l * w;
  return makePuzzle({
    category: 'area_perimeter',
    categoryLabel: '📐 Two-Step Area',
    inputType: 'number',
    prompt: `A rectangle has Perimeter ${perim} and length ${l}. What is its AREA?`,
    subPrompt: 'Step 1: find width. Step 2: Length × Width!',
    answer: area,
    hint: `Half perimeter = ${perim / 2}, so width = ${perim / 2} − ${l} = ${w}.`,
    explanation: `Width = ${w}, so Area = ${l} × ${w} = ${area}.`
  });
}

// 7. 3D BOX VOLUME (from Meow Training)
function genVolume(diff) {
  if (diff < 6.0) {
    const l = randInt(2, 5);
    const w = randInt(2, 4);
    const h = randInt(2, 4);
    const vol = l * w * h;
    return makePuzzle({
      category: 'volume',
      categoryLabel: '🧊 Crate Volume',
      inputType: 'number',
      prompt: `Find the Volume of a ${l} × ${w} × ${h} treasure crate:`,
      subPrompt: 'Volume = Length × Width × Height',
      answer: vol,
      hint: `First ${l} × ${w} = ${l * w}, then × ${h}.`,
      explanation: `${l} × ${w} × ${h} = ${vol} cubic units.`
    });
  }
  if (diff < 8.0) {
    const base = pick([12, 15, 16, 18, 20, 24, 25]);
    const h = randInt(3, 6);
    const vol = base * h;
    return makePuzzle({
      category: 'volume',
      categoryLabel: '🍰 Layer Volume',
      inputType: 'number',
      prompt: `A prism has Base Area ${base} and Height ${h}. What is its Volume?`,
      answer: vol,
      hint: `Volume = Base Area × Height (${base} × ${h}).`,
      explanation: `${base} × ${h} = ${vol} cubic units.`
    });
  }
  // High tier: Mystery Height from Volume ÷ (L×W)
  const l = randInt(3, 6);
  const w = randInt(2, 5);
  const h = randInt(3, 8);
  const vol = l * w * h;
  return makePuzzle({
    category: 'volume',
    categoryLabel: '🧪 Mystery Height',
    inputType: 'number',
    prompt: `A magic crate has Volume ${vol}, Length ${l}, and Width ${w}. Mystery Height = ?`,
    answer: h,
    hint: `Base = ${l} × ${w} = ${l * w}. Now divide ${vol} ÷ ${l * w}.`,
    explanation: `${vol} ÷ (${l} × ${w}) = ${vol} ÷ ${l * w} = ${h}.`
  });
}

// 8. GOLD DUEL & MYSTERY NUMBER (from Money Match & Factors Mystery)
const MYSTERY_RIDDLES = [
  { clues: 'Multiple of 6 • Between 20 and 40 • Square number', ans: 36, exp: '36 = 6×6 is between 20 and 40 and is a multiple of 6.' },
  { clues: 'Prime number • Between 25 and 35 • Ends in 9', ans: 29, exp: '29 is prime and ends in 9.' },
  { clues: 'Multiple of 7 • Between 40 and 60 • Square number', ans: 49, exp: '49 = 7×7.' },
  { clues: 'Even multiple of 9 • Between 30 and 50 • Divisible by 4', ans: 36, exp: '36 is a multiple of 9 and 4.' },
  { clues: 'Multiple of 8 • Between 50 and 70 • Square number', ans: 64, exp: '64 = 8×8.' },
  { clues: 'Prime number • Between 40 and 50 • Sum of digits is 11', ans: 47, exp: '47 is prime and 4+7=11.' },
  { clues: 'Multiple of 5 • Between 20 and 30 • Square number', ans: 25, exp: '25 = 5×5.' },
  { clues: 'Multiple of 9 • Between 70 and 90 • Square number', ans: 81, exp: '81 = 9×9.' },
  { clues: 'Multiple of 12 • Between 40 and 55 • Even', ans: 48, exp: '12 × 4 = 48.' },
  { clues: 'Prime number • Between 60 and 70 • Ends in 7', ans: 67, exp: '67 is prime (61 and 67 are primes in the 60s).' }
];

function genGoldMystery(diff) {
  if (diff < 7.2) {
    // Money Match close comparison!
    const qty = randInt(4, 8);
    const price = randInt(12, 24);
    const leftVal = qty * price;
    const delta = pick([-7, -5, -3, 3, 5, 7]);
    const rightVal = leftVal + delta;
    const splitA = Math.floor(rightVal / 2);
    const splitB = rightVal - splitA;
    const winner = leftVal > rightVal ? 'left' : 'right';
    return makePuzzle({
      category: 'gold_mystery',
      categoryLabel: '💰 Gold Showdown',
      inputType: 'choice',
      prompt: 'Which pile has MORE Gold?',
      choices: [
        { label: `Pile A: ${qty} × $${price}`, value: 'left' },
        { label: `Pile B: $${splitA} + $${splitB}`, value: 'right' }
      ],
      answer: winner,
      hint: `Compare ${qty} × ${price} against ${splitA} + ${splitB}.`,
      explanation: `Pile A = $${leftVal}, Pile B = $${rightVal} → ${winner === 'left' ? 'Pile A' : 'Pile B'} has more!`
    });
  }
  if (Math.random() < 0.5) {
    // Negative Money Debt Duel (inspired by Money Match Debt!)
    const a = randInt(32, 75);
    const b1 = randInt(15, 40);
    const b2 = randInt(15, 40);
    const rightTotal = b1 + b2;
    const adjustedB2 = rightTotal === a ? b2 + 4 : b2;
    const leftNet = -a;
    const rightNet = -(b1 + adjustedB2);
    const winner = leftNet > rightNet ? 'left' : 'right';
    return makePuzzle({
      category: 'gold_mystery',
      categoryLabel: '🕳️ Debt Duel',
      inputType: 'choice',
      prompt: 'Who has MORE money (owes LESS)?',
      choices: [
        { label: `−$${a}`, value: 'left' },
        { label: `−$${b1} + −$${adjustedB2}`, value: 'right' }
      ],
      answer: winner,
      hint: `Owing LESS leaves you with MORE money! Compare −$${a} vs −$${b1 + adjustedB2}.`,
      explanation: `−$${a} vs −$${b1 + adjustedB2}: ${winner === 'left' ? `−$${a}` : `−$${b1 + adjustedB2}`} owes less!`
    });
  }
  const r = pick(MYSTERY_RIDDLES);
  return makePuzzle({
    category: 'gold_mystery',
    categoryLabel: '🔍 Mystery Number',
    inputType: 'number',
    prompt: `Crack the Mystery Number: ${r.clues}`,
    answer: r.ans,
    hint: `Check each clue one by one!`,
    explanation: r.exp
  });
}

function pickCategoryForDifficulty(diff) {
  // Always keep Multiplication strong (~35–40%) while expanding into all 3rd-grade topics
  const roll = Math.random();
  if (diff < 3.0) {
    if (roll < 0.44) return 'multiplication';
    if (roll < 0.64) return 'division_remainders';
    if (roll < 0.82) return 'factors';
    return 'primes_squares';
  }
  if (diff < 6.0) {
    if (roll < 0.34) return 'multiplication';
    if (roll < 0.46) return 'division_remainders';
    if (roll < 0.58) return 'factors';
    if (roll < 0.70) return 'primes_squares';
    if (roll < 0.81) return 'gcf_lcm';
    if (roll < 0.91) return 'area_perimeter';
    return 'volume';
  }
  if (roll < 0.28) return 'multiplication';
  if (roll < 0.39) return 'division_remainders';
  if (roll < 0.50) return 'factors';
  if (roll < 0.62) return 'primes_squares';
  if (roll < 0.74) return 'gcf_lcm';
  if (roll < 0.84) return 'area_perimeter';
  if (roll < 0.92) return 'volume';
  return 'gold_mystery';
}

const GENERATORS = {
  multiplication: genMultiplication,
  division_remainders: genDivisionLeftovers,
  factors: genFactors,
  primes_squares: genPrimesSquares,
  gcf_lcm: genGcfLcm,
  area_perimeter: genAreaPerimeter,
  volume: genVolume,
  gold_mystery: genGoldMystery
};

export const ALL_PUZZLE_CATEGORIES = Object.keys(GENERATORS);

export function generateCombatPuzzle({
  monster,
  hitIndex = 0,
  totalHits = null,
  isFinalBlow = false,
  difficultyOffset = 0,
  recentPrompts = [],
  forceCategory = null
} = {}) {
  const m = monster || { baseDiff: 1.5, endDiff: 4.0, maxHp: 5 };
  const effectiveTotal = totalHits != null ? totalHits : (m.maxHp || 5);
  const difficulty = computePuzzleDifficulty({
    baseDiff: m.baseDiff || 1.5,
    endDiff: m.endDiff || 4.0,
    hitIndex,
    totalHits: effectiveTotal,
    isFinalBlow,
    difficultyOffset
  });

  const recentSet = new Set(Array.isArray(recentPrompts) ? recentPrompts : []);
  let chosen = null;
  for (let attempt = 0; attempt < 10; attempt++) {
    const cat = (forceCategory && GENERATORS[forceCategory])
      ? forceCategory
      : pickCategoryForDifficulty(difficulty);
    const candidate = GENERATORS[cat](difficulty);
    if (!recentSet.has(candidate.prompt) || attempt === 9) {
      chosen = candidate;
      break;
    }
  }

  chosen.difficulty = difficulty;
  chosen.isFinalBlow = Boolean(isFinalBlow);
  chosen.hitIndex = hitIndex;
  return chosen;
}

export function checkPuzzleAnswer(puzzle, userInput) {
  if (!puzzle) return false;
  if (puzzle.inputType === 'choice') {
    return String(userInput).trim() === String(puzzle.answer).trim();
  }
  const clean = String(userInput ?? '').trim();
  if (!clean || !/^-?\d+$/.test(clean)) return false;
  return Number(clean) === Number(puzzle.answer);
}
