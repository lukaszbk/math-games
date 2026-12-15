import { gcd, pick, randInt, shuffle } from '../../../shared/math.js';
import {
  FRACTION_TEMPLATES,
  WORKSHEET_ANCHORS,
  buildDiagnostics,
  buildFractionChoices
} from '../scenarios.js';
import {
  buildFractionSliceSVG,
  formatFractionPretty,
  formatMixedNumber,
  simplifyFraction
} from '../svg-leftovers.js';

export function genFractionShare() {
  let total, groupSize, quotient, remainder;

  // 25% chance to use one of Hanna's exact worksheet anchor pairs (45 ÷ 6 or 52 ÷ 8)
  if (Math.random() < 0.25) {
    const a = pick(WORKSHEET_ANCHORS);
    total = a.total;
    groupSize = a.groupSize;
    quotient = Math.floor(total / groupSize);
    remainder = total % groupSize;
  } else {
    groupSize = pick([2, 3, 4, 6, 8]);
    quotient = randInt(3, 9);
    remainder = randInt(1, groupSize - 1);
    total = groupSize * quotient + remainder;
  }

  const packed = quotient * groupSize;
  const tpl = pick(FRACTION_TEMPLATES);
  const { num: simpNum, den: simpDen, divisor: g } = simplifyFraction(remainder, groupSize);
  const prettyMixed = formatMixedNumber(quotient, simpNum, simpDen);

  const packLab = {
    total,
    groupSize,
    itemLabel: tpl.itemLabel,
    groupLabel: tpl.sharerLabel,
    itemEmoji: tpl.itemEmoji,
    canSlice: true
  };

  // 30% chance of multi_slot mixed-number builder ONLY when gcd(remainder, groupSize) === 1
  // so there is zero ambiguity about whether to simplify!
  if (g === 1 && Math.random() < 0.35) {
    const svg = buildFractionSliceSVG({
      total,
      groupSize,
      quotient,
      remainder,
      shareKind: tpl.shareKind,
      sharerLabel: tpl.sharerLabel,
      itemLabel: tpl.itemLabel,
      revealFraction: false
    });

    const slots = [
      { id: 'whole', label: 'Whole', shortLabel: 'Whole', maxDigits: 2 },
      { id: 'num', label: 'Numerator (Top)', shortLabel: 'Top', maxDigits: 1 },
      { id: 'den', label: 'Denominator (Bottom)', shortLabel: 'Bottom', maxDigits: 1 }
    ];

    return {
      dedupeKey: `frac_slot_${tpl.id}_${total}_${groupSize}`,
      domainId: 'fraction-share',
      skillKey: 'lo_fraction_build',
      skillLabel: 'Build Mixed Number from Remainder',
      topicLabel: 'Slice & Share Fraction',
      inputType: 'multi_slot',
      slots,
      fluencySeconds: 26,
      enablePackLab: true,
      packLab,
      helperText: `Whole = ${quotient} (${quotient} × ${groupSize} = ${packed}). Put the leftovers (${remainder}) on TOP and the number of sharers (${groupSize}) on BOTTOM!`,
      prompt: `${tpl.prompt(total, groupSize)} Enter the mixed number (Whole and Fraction):`,
      stageHTML: `
        <div class="lo-stage-wrap">
          ${svg}
          <div class="lo-fraction-builder">
            <div class="lo-slot-col">
              <button type="button" id="mslot-whole" class="answer-slot active" data-action="focus-multi-slot" data-slot="whole"><span class="cross-slot-val">?</span></button>
              <span class="lo-slot-cap teal">Whole</span>
            </div>
            <div class="lo-frac-stack">
              <button type="button" id="mslot-num" class="answer-slot" data-action="focus-multi-slot" data-slot="num"><span class="cross-slot-val">?</span></button>
              <div class="lo-frac-bar"></div>
              <button type="button" id="mslot-den" class="answer-slot" data-action="focus-multi-slot" data-slot="den"><span class="cross-slot-val">?</span></button>
            </div>
            <span class="lo-unit-pill">${tpl.unit}</span>
          </div>
        </div>
      `,
      answer: { whole: quotient, num: remainder, den: groupSize },
      diagnoseWrongAttempt: buildDiagnostics({
        total,
        groupSize,
        quotient,
        remainder,
        rule: 'fraction',
        itemLabel: tpl.itemLabel,
        groupLabel: tpl.sharerLabel,
        cluePhrase: tpl.cluePhrase
      }),
      explanationHTML: `
        <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> (${quotient} × ${groupSize} = ${packed}, leaving ${remainder} left over).<br/>
        Sharing <strong>${remainder}</strong> leftovers among <strong>${groupSize}</strong> ${tpl.sharerLabel} gives <strong>${remainder}/${groupSize}</strong> more → <strong>${prettyMixed} ${tpl.unit}</strong>!
      `
    };
  }

  // Choice mode (handles simplified fractions cleanly like 3/6 = ½ and 4/8 = ½!)
  const svg = buildFractionSliceSVG({
    total,
    groupSize,
    quotient,
    remainder,
    shareKind: tpl.shareKind,
    sharerLabel: tpl.sharerLabel,
    itemLabel: tpl.itemLabel,
    revealFraction: false
  });
  const { correctId, choices } = buildFractionChoices(quotient, remainder, groupSize, tpl.unit);
  const simplifyNote = g > 1
    ? ` (which simplifies to <strong>${formatFractionPretty(simpNum, simpDen)}</strong>!)`
    : '';

  return {
    dedupeKey: `frac_choice_${tpl.id}_${total}_${groupSize}`,
    domainId: 'fraction-share',
    skillKey: 'lo_fraction_share',
    skillLabel: 'Share Leftovers as a Fraction',
    topicLabel: 'Slice & Share Fraction',
    inputType: 'choice',
    fluencySeconds: 24,
    enablePackLab: true,
    packLab,
    helperText: `${quotient} whole ${tpl.unit} each, plus ${remainder} leftovers ÷ ${groupSize} = ${remainder}/${groupSize}${g > 1 ? ` = ${formatFractionPretty(simpNum, simpDen)}` : ''}!`,
    prompt: tpl.prompt(total, groupSize),
    stageHTML: `<div class="lo-stage-wrap">${svg}</div>`,
    answer: correctId,
    choices: shuffle(choices),
    diagnoseWrongAttempt: buildDiagnostics({
      total,
      groupSize,
      quotient,
      remainder,
      rule: 'fraction',
      itemLabel: tpl.itemLabel,
      groupLabel: tpl.sharerLabel,
      cluePhrase: tpl.cluePhrase
    }),
    explanationHTML: `
      <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> (${quotient} × ${groupSize} = ${packed} packed, ${remainder} left over).<br/>
      Split the <strong>${remainder}</strong> leftover ${tpl.itemLabel} equally among <strong>${groupSize}</strong> ${tpl.sharerLabel}: <strong>${remainder}/${groupSize}</strong>${simplifyNote} → <strong>${prettyMixed} ${tpl.unit}</strong>!
    `
  };
}
