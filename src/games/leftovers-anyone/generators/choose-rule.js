import { pick } from '../../../shared/math.js';
import {
  ALL_RULE_CHOICES,
  DROP_TEMPLATES,
  FRACTION_TEMPLATES,
  REMAINDER_TEMPLATES,
  ROUND_UP_TEMPLATES,
  RULE_LABELS,
  WORKSHEET_ANCHORS,
  pickAnchorDivision
} from '../scenarios.js';
import { buildDivisionBarSVG, formatMixedNumber } from '../svg-leftovers.js';

export function genChooseRule() {
  const rule = pick(['round_up', 'drop', 'remainder', 'fraction']);
  let total, groupSize, quotient, remainder;

  if (Math.random() < 0.25) {
    const a = pick(WORKSHEET_ANCHORS);
    total = a.total;
    groupSize = a.groupSize;
    quotient = Math.floor(total / groupSize);
    remainder = total % groupSize;
  } else {
    const a = pickAnchorDivision({ friendlyFraction: rule === 'fraction' });
    total = a.total;
    groupSize = a.groupSize;
    quotient = a.quotient;
    remainder = a.remainder;
  }

  let tpl;
  let finalAnswerDesc;
  let whyText;
  if (rule === 'round_up') {
    tpl = pick(ROUND_UP_TEMPLATES);
    finalAnswerDesc = `<strong>${quotient + 1} ${tpl.unit}</strong>`;
    whyText = `The extra <strong>${remainder} ${tpl.itemLabel}</strong> cannot be left out, so we <strong>round up (+1)</strong> to ${finalAnswerDesc}!`;
  } else if (rule === 'drop') {
    tpl = pick(DROP_TEMPLATES);
    finalAnswerDesc = `<strong>${quotient} ${tpl.unit}</strong>`;
    whyText = `The story only counts <strong>full groups or whole items</strong> (you can’t count a partial group or cut this item), so we <strong>drop the ${remainder} leftovers</strong> → ${finalAnswerDesc}!`;
  } else if (rule === 'remainder') {
    tpl = pick(REMAINDER_TEMPLATES);
    finalAnswerDesc = `<strong>${remainder} ${tpl.unit}</strong>`;
    whyText = `The question directly asks about the <strong>leftovers</strong>, so the remainder itself IS the answer → ${finalAnswerDesc}!`;
  } else {
    tpl = pick(FRACTION_TEMPLATES);
    const mixed = formatMixedNumber(quotient, remainder, groupSize);
    finalAnswerDesc = `<strong>${mixed} ${tpl.unit}</strong>`;
    whyText = `Because they share ALL of the leftover ${tpl.itemLabel} equally, we <strong>slice the ${remainder} leftovers into fractions</strong> (${remainder}/${groupSize}) → ${finalAnswerDesc}!`;
  }

  const barSVG = buildDivisionBarSVG({ total, groupSize, quotient, remainder, showEquation: true });
  const correctLabel = RULE_LABELS[rule];

  return {
    dedupeKey: `rule_${rule}_${tpl.id}_${total}_${groupSize}`,
    domainId: 'choose-rule',
    skillKey: `lo_rule_${rule}`,
    skillLabel: 'Choosing the Leftover Rule',
    topicLabel: 'Leftover Detective',
    inputType: 'choice',
    fluencySeconds: 20,
    helperText: `Read the LAST sentence carefully! Look for the clue: "${tpl.cluePhrase}".`,
    prompt: `${tpl.prompt(total, groupSize)} — What should you do with the leftovers?`,
    stageHTML: `
      <div class="lo-stage-wrap">
        <div class="lo-division-banner">
          <span>Division Clue:</span>
          <span class="lo-div-eq">${total} ÷ ${groupSize} = ${quotient} R ${remainder}</span>
        </div>
        ${barSVG}
      </div>
    `,
    answer: correctLabel,
    choices: ALL_RULE_CHOICES.map(c => ({ id: c.id, label: c.label, sub: c.sub })),
    explanationHTML: `
      Clue words: <em>"${tpl.cluePhrase}"</em>.<br/>
      ${whyText}
    `
  };
}
