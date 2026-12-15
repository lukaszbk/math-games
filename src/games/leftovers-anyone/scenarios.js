import { pick, randInt } from '../../shared/math.js';
import { formatFractionPretty, formatMixedNumber, simplifyFraction } from './svg-leftovers.js';

export const RULE_LABELS = {
  round_up: '🚐 Round Up (+1 group)',
  drop: '📦 Drop Leftovers (Ignore)',
  remainder: '🎯 Leftovers Are the Answer',
  fraction: '🍪 Share as a Fraction'
};

export const ALL_RULE_CHOICES = [
  { id: RULE_LABELS.round_up, label: RULE_LABELS.round_up, sub: 'Add 1 extra group so none are left out' },
  { id: RULE_LABELS.drop, label: RULE_LABELS.drop, sub: 'Count only full groups or whole items' },
  { id: RULE_LABELS.remainder, label: RULE_LABELS.remainder, sub: 'The question asks how many are left over' },
  { id: RULE_LABELS.fraction, label: RULE_LABELS.fraction, sub: 'Slice the leftovers equally into fractions' }
];

/**
 * Curated anchor divisions (featuring Hanna's exact worksheet favorites 45 ÷ 6
 * and 52 ÷ 8 alongside fresh friendly pairs with clean fractions).
 */
export const WORKSHEET_ANCHORS = [
  { total: 45, groupSize: 6 }, // 7 R 3 -> 7 1/2
  { total: 52, groupSize: 8 }  // 6 R 4 -> 6 1/2
];

export function pickAnchorDivision({ friendlyFraction = false, excludeKey = null } = {}) {
  const divisors = friendlyFraction ? [4, 6, 8] : [3, 4, 5, 6, 8];
  for (let tries = 0; tries < 40; tries++) {
    const d = pick(divisors);
    const q = randInt(3, 9);
    const r = randInt(1, d - 1);
    const total = d * q + r;
    const key = `${total}_${d}`;
    if (total <= 80 && key !== excludeKey) {
      return { total, groupSize: d, quotient: q, remainder: r };
    }
  }
  return { total: 45, groupSize: 6, quotient: 7, remainder: 3 };
}

/**
 * Targeted misconception diagnostician designed specifically around Hanna's
 * worksheet mistakes (confusing d*q with q, swapping q & r, R >= d, wrong rule).
 */
export function buildDiagnostics({ total, groupSize, quotient, remainder, rule, itemLabel = 'items', groupLabel = 'groups', cluePhrase = '' }) {
  const packed = quotient * groupSize;
  return function diagnoseWrongAttempt(attempt) {
    if (!attempt || typeof attempt !== 'object') return '';

    if (attempt.type === 'quot_rem') {
      const { q: uq, r: ur } = attempt;
      if (uq === packed) {
        return `Aha! <strong>${packed}</strong> is the total ${itemLabel} packed (${quotient} × ${groupSize} = ${packed}), NOT the number of ${groupLabel}! Count the full ${groupLabel}: <strong>${quotient}</strong>.`;
      }
      if (ur >= groupSize) {
        return `Wait — a remainder of <strong>${ur}</strong> is too big! Since each group holds <strong>${groupSize}</strong>, you could pack another full group. Leftovers must always be smaller than <strong>${groupSize}</strong>!`;
      }
      if (uq === remainder && ur === quotient) {
        return `Oops — you swapped them! <strong>${quotient}</strong> is the number of full ${groupLabel}, and <strong>${remainder}</strong> is what’s left over!`;
      }
      if (uq === quotient && ur !== remainder) {
        return `You nailed the <strong>${quotient}</strong> full ${groupLabel} (${quotient} × ${groupSize} = ${packed})! Now subtract to find the leftovers: <strong>${total} − ${packed} = ${remainder}</strong>.`;
      }
      if (ur === quotient) {
        return `Careful! <strong>${quotient}</strong> is the number of full ${groupLabel} (quotient), not the remainder. Subtract <strong>${total} − ${packed} = ${remainder}</strong> for the leftovers!`;
      }
      return '';
    }

    if (attempt.type === 'multi_slot' && attempt.values) {
      if (attempt.values.groups === packed) {
        return `Watch out for the product trap! <strong>${packed}</strong> is the total ${itemLabel} packed — put <strong>${quotient}</strong> in Full Groups and <strong>${packed}</strong> in Total Packed!`;
      }
      if (typeof attempt.values.rem === 'number' && attempt.values.rem >= groupSize) {
        return `Leftovers must be smaller than the group size (<strong>${groupSize}</strong>). Subtract <strong>${total} − ${packed} = ${remainder}</strong>!`;
      }
      return '';
    }

    if (attempt.type === 'numpad') {
      const val = attempt.value;
      if (val === packed) {
        return `Watch out! <strong>${packed}</strong> is the total ${itemLabel} packed (${quotient} × ${groupSize}), NOT the number of ${groupLabel}! There are <strong>${quotient}</strong> full ${groupLabel} and <strong>${remainder}</strong> left over.`;
      }
      if (rule === 'round_up' && val === quotient) {
        return `Wait — what happens to the <strong>${remainder}</strong> leftover ${itemLabel}?! Nobody gets left out${cluePhrase ? ` ("${cluePhrase}")` : ''}, so we need <strong>1 extra</strong> → <strong>${quotient} + 1 = ${quotient + 1}</strong>!`;
      }
      if (rule === 'drop' && val === quotient + 1) {
        return `Look closely at the clue${cluePhrase ? ` ("<strong>${cluePhrase}</strong>")` : ''}! The <strong>${remainder}</strong> leftovers aren’t enough to make another full group, so we <strong>drop</strong> them → <strong>${quotient}</strong>!`;
      }
      if (rule === 'remainder' && (val === quotient || val === quotient + 1)) {
        return `Careful! <strong>${val}</strong> is the number of ${groupLabel}, not the leftovers! Re-read the last sentence — it asks how many ${itemLabel} are <strong>left over</strong> → <strong>${remainder}</strong>!`;
      }
      if (rule === 'fill_next' && val === remainder) {
        return `Almost! <strong>${remainder}</strong> is how many ${itemLabel} are ALREADY in the partial group. Count the empty spots needed to reach <strong>${groupSize}</strong>: <strong>${groupSize} − ${remainder} = ${groupSize - remainder}</strong>!`;
      }
      return '';
    }

    if (attempt.type === 'choice' && rule === 'fraction') {
      const lbl = String(attempt.label || '');
      if (lbl.startsWith(`${packed} `) || lbl === String(packed)) {
        return `Remember: <strong>${packed}</strong> is the total shared in whole pieces (${quotient} × ${groupSize}), NOT what each gets! Each gets <strong>${quotient}</strong> whole + <strong>${remainder}/${groupSize}</strong>!`;
      }
      if (!/[½⅓⅔¼¾⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞\/]/.test(lbl)) {
        const { num, den, divisor } = simplifyFraction(remainder, groupSize);
        return `Because they share ALL the leftovers equally, the answer needs a <strong>fraction</strong>! ${remainder} leftovers ÷ ${groupSize} = <strong>${remainder}/${groupSize}</strong>${divisor > 1 ? ` = <strong>${formatFractionPretty(num, den)}</strong>` : ''}.`;
      }
      return '';
    }

    return '';
  };
}

/**
 * Rich scenario templates for all 4 Project M³ leftover rules + fill_next.
 */
export const ROUND_UP_TEMPLATES = [
  {
    id: 'vans',
    containerKind: 'van',
    containerLabel: 'Van',
    itemLabel: 'people',
    itemEmoji: '🧑',
    unit: 'vans',
    cluePhrase: 'How many vans will be needed?',
    prompt: (N, d) => `There are ${N} people going on a trip to Funtime Amusement Park. They will travel in small vans that each hold ${d} people. How many vans will be needed?`
  },
  {
    id: 'rows',
    containerKind: 'row',
    containerLabel: 'Row',
    itemLabel: 'students',
    itemEmoji: '🪑',
    unit: 'rows',
    cluePhrase: 'How many rows should be reserved?',
    prompt: (N, d) => `There are ${N} fourth-grade students attending an assembly in the auditorium. Each row has ${d} seats. How many rows should be reserved so every student has a seat?`
  },
  {
    id: 'pencils',
    containerKind: 'pack',
    containerLabel: 'Package',
    itemLabel: 'pencils',
    itemEmoji: '✏️',
    unit: 'packages',
    cluePhrase: 'enough for all students',
    prompt: (N, d) => `The school store sells pencils in packages of ${d}. Mrs. Lizon needs ${N} pencils for the fourth graders. How many packages will she need to buy to have enough for all students?`
  },
  {
    id: 'tents',
    containerKind: 'tent',
    containerLabel: 'Tent',
    itemLabel: 'campers',
    itemEmoji: '⛺',
    unit: 'tents',
    cluePhrase: 'so everyone has a place to sleep',
    prompt: (N, d) => `${N} scouts are going on an overnight camping trip. Each tent sleeps ${d} campers. How many tents must they bring so everyone has a place to sleep?`
  },
  {
    id: 'canoes',
    containerKind: 'van',
    containerLabel: 'Canoe',
    itemLabel: 'paddlers',
    itemEmoji: '🛶',
    unit: 'canoes',
    cluePhrase: 'to carry everyone across the lake',
    prompt: (N, d) => `A nature club has ${N} paddlers crossing the lake. Each canoe holds ${d} paddlers. How many canoes are needed to carry everyone across the lake?`
  },
  {
    id: 'pizza_boxes',
    containerKind: 'box',
    containerLabel: 'Pizza',
    itemLabel: 'slices',
    itemEmoji: '🍕',
    unit: 'pizzas',
    cluePhrase: 'enough for everyone',
    prompt: (N, d) => `A class party needs ${N} slices of pizza. Each pizza is cut into ${d} slices. How many whole pizzas should the teacher order to have enough for everyone?`
  }
];

export const DROP_TEMPLATES = [
  {
    id: 'books',
    containerKind: 'box',
    containerLabel: 'Box',
    itemLabel: 'books',
    itemEmoji: '📚',
    unit: 'full boxes',
    cluePhrase: 'How many full boxes can be packed?',
    prompt: (N, d) => `There are ${N} library books to be packed into boxes. Each box holds ${d} books. How many FULL boxes can be packed?`
  },
  {
    id: 'cupcakes',
    containerKind: 'plate',
    containerLabel: 'Plate',
    itemLabel: 'cupcakes',
    itemEmoji: '🧁',
    unit: 'full plates',
    cluePhrase: 'How many full plates can they make?',
    prompt: (N, d) => `Children at Smith School baked ${N} cupcakes for a bake sale. Each plate holds ${d} cupcakes. How many FULL plates of cupcakes can they make to sell?`
  },
  {
    id: 'tennis_balls',
    containerKind: 'person',
    containerLabel: 'Person',
    itemLabel: 'tennis balls',
    itemEmoji: '🎾',
    unit: 'tennis balls',
    cluePhrase: 'share equally (whole tennis balls)',
    prompt: (N, d) => `${d} friends are going to share ${N} tennis balls equally. Since you cannot cut a tennis ball, how many tennis balls will each friend get?`
  },
  {
    id: 'gift_bags',
    containerKind: 'bag',
    containerLabel: 'Gift Bag',
    itemLabel: 'stickers',
    itemEmoji: '⭐',
    unit: 'full bags',
    cluePhrase: 'How many complete gift bags?',
    prompt: (N, d) => `Hanna has ${N} glittery stickers to put into party gift bags. Each complete bag needs ${d} stickers. How many FULL gift bags can she make?`
  },
  {
    id: 'trading_cards',
    containerKind: 'person',
    containerLabel: 'Player',
    itemLabel: 'cards',
    itemEmoji: '🃏',
    unit: 'cards',
    cluePhrase: 'share whole cards equally',
    prompt: (N, d) => `${d} dragon-card players share a stack of ${N} trading cards equally. How many whole cards will each player receive?`
  },
  {
    id: 'muffins',
    containerKind: 'box',
    containerLabel: 'Box',
    itemLabel: 'muffins',
    itemEmoji: '🧁',
    unit: 'full boxes',
    cluePhrase: 'only sell full boxes',
    prompt: (N, d) => `A bakery made ${N} blueberry muffins and only sells FULL boxes of ${d} muffins. How many full boxes can the bakery sell?`
  }
];

export const REMAINDER_TEMPLATES = [
  {
    id: 'album_photos',
    containerKind: 'page',
    containerLabel: 'Page',
    itemLabel: 'photos',
    itemEmoji: '🖼️',
    unit: 'photos',
    cluePhrase: 'left over on a partially filled page',
    prompt: (N, d) => `${N} photos need to be put in a photo album. ${d} photos fill each page. How many photos will be left over on a partially filled page?`
  },
  {
    id: 'chocolates_home',
    containerKind: 'box',
    containerLabel: 'Box',
    itemLabel: 'chocolates',
    itemEmoji: '🍫',
    unit: 'chocolates',
    cluePhrase: 'only bring full boxes — leave at home',
    prompt: (N, d) => `Ms. Rice made ${N} chocolates and puts them in boxes that hold ${d} pieces each. She will ONLY bring full boxes to the party. How many chocolates will she leave at home?`
  },
  {
    id: 'marbles_extra',
    containerKind: 'bag',
    containerLabel: 'Pouch',
    itemLabel: 'marbles',
    itemEmoji: '🔮',
    unit: 'marbles',
    cluePhrase: 'left over outside the full pouches',
    prompt: (N, d) => `Leo has ${N} shiny marbles and fills pouches with ${d} marbles each. After filling as many full pouches as he can, how many extra marbles are left over?`
  },
  {
    id: 'cookies_tray',
    containerKind: 'plate',
    containerLabel: 'Plate',
    itemLabel: 'cookies',
    itemEmoji: '🍪',
    unit: 'cookies',
    cluePhrase: 'left over for the baker to snack on',
    prompt: (N, d) => `A baker puts ${N} cookies onto party plates of ${d} cookies each. Any leftover cookies that don’t fill a plate are for the baker. How many cookies does the baker get?`
  },
  {
    id: 'last_bus',
    containerKind: 'van',
    containerLabel: 'Shuttle',
    itemLabel: 'kids',
    itemEmoji: '🚌',
    unit: 'kids',
    cluePhrase: 'riding in the partially filled shuttle',
    prompt: (N, d) => `${N} kids board museum shuttles that hold ${d} kids each. After filling as many shuttles as possible, how many kids ride in the last partially filled shuttle?`
  }
];

export const FILL_NEXT_TEMPLATES = [
  {
    id: 'more_chocolates',
    containerKind: 'box',
    containerLabel: 'Box',
    itemLabel: 'chocolates',
    itemEmoji: '🍫',
    unit: 'more chocolates',
    cluePhrase: 'how many MORE to fill one more box',
    prompt: (N, d) => `Ms. Rice has ${N} chocolates and packs ${d} into each box. How many MORE chocolates would she need to completely fill one more box?`
  },
  {
    id: 'more_photos',
    containerKind: 'page',
    containerLabel: 'Page',
    itemLabel: 'photos',
    itemEmoji: '🖼️',
    unit: 'more photos',
    cluePhrase: 'how many MORE to finish the last page',
    prompt: (N, d) => `Hanna places ${N} photos into an album where ${d} photos fill each page. How many MORE photos does she need to finish the last partially filled page?`
  },
  {
    id: 'more_cupcakes',
    containerKind: 'plate',
    containerLabel: 'Plate',
    itemLabel: 'cupcakes',
    itemEmoji: '🧁',
    unit: 'more cupcakes',
    cluePhrase: 'how many MORE to fill another plate',
    prompt: (N, d) => `The bake sale has ${N} cupcakes and puts ${d} cupcakes on each plate. How many MORE cupcakes must they bake to make one more full plate?`
  },
  {
    id: 'more_books',
    containerKind: 'box',
    containerLabel: 'Box',
    itemLabel: 'books',
    itemEmoji: '📚',
    unit: 'more books',
    cluePhrase: 'how many MORE to fill the last box',
    prompt: (N, d) => `A librarian packs ${N} books into crates holding ${d} books each. How many MORE books are needed to completely fill the last crate?`
  }
];

export const FRACTION_TEMPLATES = [
  {
    id: 'cookies_crumb',
    shareKind: 'cookie',
    sharerLabel: 'people',
    itemLabel: 'cookies',
    itemEmoji: '🍪',
    unit: 'cookies',
    cluePhrase: 'share every last crumb',
    prompt: (N, d) => `${d} people are going to share ${N} cookies equally. How many cookies will each person get if they want to share every last crumb?`
  },
  {
    id: 'fleece_fabric',
    shareKind: 'bar',
    sharerLabel: 'blankets',
    itemLabel: 'feet of fabric',
    itemEmoji: '🧶',
    unit: 'feet',
    cluePhrase: 'use ALL of the fabric',
    prompt: (N, d) => `Thomas has ${N} feet of fleece fabric to make ${d} blankets. He plans to use ALL of the fabric equally. How many feet of fabric does he use for each blanket?`
  },
  {
    id: 'ribbon_bows',
    shareKind: 'bar',
    sharerLabel: 'bows',
    itemLabel: 'feet of ribbon',
    itemEmoji: '🎀',
    unit: 'feet',
    cluePhrase: 'use the entire roll equally',
    prompt: (N, d) => `A craft table has ${N} feet of sparkly ribbon to cut into ${d} equal bows using the entire roll. How many feet of ribbon is each bow?`
  },
  {
    id: 'brownies_share',
    shareKind: 'bar',
    sharerLabel: 'friends',
    itemLabel: 'brownies',
    itemEmoji: '🍫',
    unit: 'brownies',
    cluePhrase: 'share every piece equally',
    prompt: (N, d) => `${d} friends share a pan of ${N} brownies equally so not a single crumb is left over. How many brownies does each friend get?`
  },
  {
    id: 'pies_picnic',
    shareKind: 'cookie',
    sharerLabel: 'tables',
    itemLabel: 'pies',
    itemEmoji: '🥧',
    unit: 'pies',
    cluePhrase: 'slice the extra pies equally',
    prompt: (N, d) => `${N} berry pies are shared equally among ${d} picnic tables, slicing any extra pies into equal pieces. How many pies does each table get?`
  }
];

/**
 * Helper to build 4 distinct, realistic choice buttons for a fraction-share question.
 */
export function buildFractionChoices(quotient, remainder, groupSize, unit) {
  const { num: simpNum, den: simpDen } = simplifyFraction(remainder, groupSize);
  const correctStr = `${formatMixedNumber(quotient, simpNum, simpDen)} ${unit}`;

  const candidates = new Set([correctStr]);
  const addCand = (str) => {
    if (str && !candidates.has(str) && candidates.size < 4) {
      candidates.add(str);
    }
  };

  // Realistic distractors: drop whole, round up whole, wrong fraction with same whole
  addCand(`${quotient} ${unit}`);
  addCand(`${quotient + 1} ${unit}`);

  const altFracs = [
    [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 6], [5, 6], [1, 8], [3, 8]
  ];
  for (const [an, ad] of altFracs) {
    if (an * simpDen !== simpNum * ad) {
      addCand(`${formatMixedNumber(quotient, an, ad)} ${unit}`);
      if (candidates.size >= 4) break;
    }
  }

  return {
    correctId: correctStr,
    choices: Array.from(candidates).map(lbl => ({ id: lbl, label: lbl }))
  };
}
