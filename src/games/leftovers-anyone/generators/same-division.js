import { pick, shuffle } from '../../../shared/math.js';
import {
  DROP_TEMPLATES,
  FRACTION_TEMPLATES,
  REMAINDER_TEMPLATES,
  ROUND_UP_TEMPLATES,
  WORKSHEET_ANCHORS,
  buildDiagnostics,
  buildFractionChoices,
  pickAnchorDivision
} from '../scenarios.js';
import {
  buildAnswerBarHTML,
  buildFractionSliceSVG,
  buildGroupedContainersSVG,
  formatFractionPretty,
  formatMixedNumber,
  simplifyFraction
} from '../svg-leftovers.js';

function buildAnchorStoryQuestion({ anchor, rule, setNum = null, storyIdx = null, templateOverride = null }) {
  const { total, groupSize } = anchor;
  const quotient = Math.floor(total / groupSize);
  const remainder = total % groupSize;
  const packed = quotient * groupSize;
  const badgePrefix = setNum !== null
    ? `Set ${setNum}: ${total} ÷ ${groupSize} • Story ${storyIdx} of 5`
    : `Same Numbers: ${total} ÷ ${groupSize}`;

  if (rule === 'pack') {
    const tpl = templateOverride || pick(ROUND_UP_TEMPLATES);
    const svg = buildGroupedContainersSVG({
      total,
      groupSize,
      quotient,
      remainder,
      containerKind: tpl.containerKind,
      containerLabel: tpl.containerLabel,
      itemLabel: tpl.itemLabel,
      mode: 'pack-mystery'
    });
    return {
      dedupeKey: `same_pack_${total}_${groupSize}_${setNum || 0}`,
      domainId: 'same-division',
      skillKey: 'lo_same_pack',
      skillLabel: 'Anchor Division Setup (Q & R)',
      topicLabel: badgePrefix,
      inputType: 'quot_rem',
      fluencySeconds: 22,
      enablePackLab: true,
      packLab: {
        total,
        groupSize,
        itemLabel: tpl.itemLabel,
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
        itemEmoji: tpl.itemEmoji,
        canSlice: true
      },
      helperText: `Lock in ${total} ÷ ${groupSize} first! Count the full groups (${quotient} × ${groupSize} = ${packed}) and subtract ${total} − ${packed} for the leftovers.`,
      prompt: `First, lock in the division for this 5-story set! Find the Quotient (full groups) and Remainder (leftovers) for ${total} ÷ ${groupSize}:`,
      stageHTML: `
        <div class="lo-stage-wrap">
          ${svg}
          <div class="equation-hero">
            <span>${total} ÷ ${groupSize} =</span>
            <span id="slot-q" class="answer-slot active" data-action="focus-dual-slot" data-slot="q">?</span>
            <span class="rem-label">R</span>
            <span id="slot-r" class="answer-slot" data-action="focus-dual-slot" data-slot="r">?</span>
          </div>
        </div>
      `,
      answer: { q: quotient, r: remainder },
      diagnoseWrongAttempt: buildDiagnostics({
        total,
        groupSize,
        quotient,
        remainder,
        rule: 'pack',
        itemLabel: tpl.itemLabel,
        groupLabel: 'groups'
      }),
      explanationHTML: `
        <strong>${quotient} × ${groupSize} = ${packed}</strong>, and <strong>${total} − ${packed} = ${remainder}</strong>!<br/>
        Keep <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> in mind — the next 4 stories ALL use these exact same numbers!
      `
    };
  }

  if (rule === 'round_up' || rule === 'drop') {
    const isRoundUp = rule === 'round_up';
    const tpl = templateOverride || pick(isRoundUp ? ROUND_UP_TEMPLATES : DROP_TEMPLATES);
    const answer = isRoundUp ? quotient + 1 : quotient;
    const svg = buildGroupedContainersSVG({
      total,
      groupSize,
      quotient,
      remainder,
      containerKind: tpl.containerKind,
      containerLabel: tpl.containerLabel,
      itemLabel: tpl.itemLabel,
      mode: 'decide-round-drop'
    });
    return {
      dedupeKey: `same_${rule}_${tpl.id}_${total}_${groupSize}_${setNum || 0}`,
      domainId: 'same-division',
      skillKey: isRoundUp ? 'lo_same_round_up' : 'lo_same_drop',
      skillLabel: 'Same Division — 4 Stories',
      topicLabel: badgePrefix,
      inputType: 'numpad',
      fluencySeconds: 22,
      enablePackLab: true,
      packLab: {
        total,
        groupSize,
        itemLabel: tpl.itemLabel,
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
        itemEmoji: tpl.itemEmoji,
        canSlice: false
      },
      helperText: `Remember: ${total} ÷ ${groupSize} = ${quotient} R ${remainder}. Does "${tpl.cluePhrase}" mean Round Up (+1) or Drop?`,
      prompt: tpl.prompt(total, groupSize),
      stageHTML: `
        <div class="lo-stage-wrap">
          <div class="lo-division-banner">
            <span>Same Anchor:</span>
            <span class="lo-div-eq">${total} ÷ ${groupSize} = ${quotient} R ${remainder}</span>
          </div>
          ${svg}
          ${buildAnswerBarHTML({ label: 'Final Answer:', unit: tpl.unit })}
        </div>
      `,
      answer,
      diagnoseWrongAttempt: buildDiagnostics({
        total,
        groupSize,
        quotient,
        remainder,
        rule,
        itemLabel: tpl.itemLabel,
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
        cluePhrase: tpl.cluePhrase
      }),
      explanationHTML: isRoundUp
        ? `Same division <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong>, and because we need <em>${tpl.cluePhrase}</em>, we <strong>round up (+1)</strong> → <strong>${answer} ${tpl.unit}</strong>!`
        : `Same division <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong>, and because we only count <em>${tpl.cluePhrase}</em>, we <strong>drop the leftovers</strong> → <strong>${answer} ${tpl.unit}</strong>!`
    };
  }

  if (rule === 'remainder') {
    const tpl = templateOverride || pick(REMAINDER_TEMPLATES);
    const svg = buildGroupedContainersSVG({
      total,
      groupSize,
      quotient,
      remainder,
      containerKind: tpl.containerKind,
      containerLabel: tpl.containerLabel,
      itemLabel: tpl.itemLabel,
      mode: 'spotlight-remainder'
    });
    return {
      dedupeKey: `same_rem_${tpl.id}_${total}_${groupSize}_${setNum || 0}`,
      domainId: 'same-division',
      skillKey: 'lo_same_remainder',
      skillLabel: 'Same Division — 4 Stories',
      topicLabel: badgePrefix,
      inputType: 'numpad',
      fluencySeconds: 20,
      enablePackLab: true,
      packLab: {
        total,
        groupSize,
        itemLabel: tpl.itemLabel,
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
        itemEmoji: tpl.itemEmoji,
        canSlice: false
      },
      helperText: `Remember: ${total} ÷ ${groupSize} = ${quotient} R ${remainder}. This story asks directly for the leftovers!`,
      prompt: tpl.prompt(total, groupSize),
      stageHTML: `
        <div class="lo-stage-wrap">
          <div class="lo-division-banner">
            <span>Same Anchor:</span>
            <span class="lo-div-eq">${total} ÷ ${groupSize} = ${quotient} R ${remainder}</span>
          </div>
          ${svg}
          ${buildAnswerBarHTML({ label: 'Left Over:', unit: tpl.unit })}
        </div>
      `,
      answer: remainder,
      diagnoseWrongAttempt: buildDiagnostics({
        total,
        groupSize,
        quotient,
        remainder,
        rule: 'remainder',
        itemLabel: tpl.itemLabel,
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
        cluePhrase: tpl.cluePhrase
      }),
      explanationHTML: `
        Same division <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> — and here the question asks for the <strong>leftovers</strong> (${total} − ${packed} = <strong>${remainder} ${tpl.unit}</strong>)!
      `
    };
  }

  // rule === 'fraction'
  const tpl = templateOverride || pick(FRACTION_TEMPLATES);
  const { num: simpNum, den: simpDen, divisor: g } = simplifyFraction(remainder, groupSize);
  const prettyMixed = formatMixedNumber(quotient, simpNum, simpDen);
  const { correctId, choices } = buildFractionChoices(quotient, remainder, groupSize, tpl.unit);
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
  return {
    dedupeKey: `same_frac_${tpl.id}_${total}_${groupSize}_${setNum || 0}`,
    domainId: 'same-division',
    skillKey: 'lo_same_fraction',
    skillLabel: 'Same Division — 4 Stories',
    topicLabel: badgePrefix,
    inputType: 'choice',
    fluencySeconds: 24,
    enablePackLab: true,
    packLab: {
      total,
      groupSize,
      itemLabel: tpl.itemLabel,
      groupLabel: tpl.sharerLabel,
      itemEmoji: tpl.itemEmoji,
      canSlice: true
    },
    helperText: `Remember: ${total} ÷ ${groupSize} = ${quotient} R ${remainder}. Split the ${remainder} leftovers among ${groupSize} → ${remainder}/${groupSize}${g > 1 ? ` = ${formatFractionPretty(simpNum, simpDen)}` : ''}!`,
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
      Same division <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong>! Sharing the <strong>${remainder}</strong> leftovers among <strong>${groupSize}</strong> gives <strong>${remainder}/${groupSize}</strong>${g > 1 ? ` = <strong>${formatFractionPretty(simpNum, simpDen)}</strong>` : ''} → <strong>${prettyMixed} ${tpl.unit}</strong>!
    `
  };
}

/**
 * Builds a complete 10-question round structured as TWO connected 5-story sets
 * (directly mirroring Hanna's 2-page Project M³ worksheet!).
 */
export function buildSameDivisionRound() {
  const useWorksheetFirst = Math.random() < 0.6;
  const anchor1 = useWorksheetFirst
    ? pick(WORKSHEET_ANCHORS)
    : pickAnchorDivision({ friendlyFraction: true });
  const key1 = `${anchor1.total}_${anchor1.groupSize}`;

  let anchor2;
  if (useWorksheetFirst && Math.random() < 0.5) {
    anchor2 = WORKSHEET_ANCHORS.find(a => `${a.total}_${a.groupSize}` !== key1);
  } else {
    anchor2 = pickAnchorDivision({ friendlyFraction: true, excludeKey: key1 });
  }

  const buildSet = (anchor, setNum) => {
    const is45 = anchor.total === 45 && anchor.groupSize === 6;
    const is52 = anchor.total === 52 && anchor.groupSize === 8;

    const roundTpl = is45
      ? ROUND_UP_TEMPLATES.find(t => t.id === 'vans')
      : (is52 ? ROUND_UP_TEMPLATES.find(t => t.id === 'pencils') : pick(ROUND_UP_TEMPLATES));
    const dropTpl = is45
      ? DROP_TEMPLATES.find(t => t.id === 'books')
      : (is52 ? DROP_TEMPLATES.find(t => t.id === 'cupcakes') : pick(DROP_TEMPLATES));
    const remTpl = is45
      ? REMAINDER_TEMPLATES.find(t => t.id === 'album_photos')
      : (is52 ? REMAINDER_TEMPLATES.find(t => t.id === 'chocolates_home') : pick(REMAINDER_TEMPLATES));
    const fracTpl = is45
      ? FRACTION_TEMPLATES.find(t => t.id === 'cookies_crumb')
      : (is52 ? FRACTION_TEMPLATES.find(t => t.id === 'fleece_fabric') : pick(FRACTION_TEMPLATES));

    return [
      buildAnchorStoryQuestion({ anchor, rule: 'pack', setNum, storyIdx: 1, templateOverride: roundTpl }),
      buildAnchorStoryQuestion({ anchor, rule: 'round_up', setNum, storyIdx: 2, templateOverride: roundTpl }),
      buildAnchorStoryQuestion({ anchor, rule: 'drop', setNum, storyIdx: 3, templateOverride: dropTpl }),
      buildAnchorStoryQuestion({ anchor, rule: 'remainder', setNum, storyIdx: 4, templateOverride: remTpl }),
      buildAnchorStoryQuestion({ anchor, rule: 'fraction', setNum, storyIdx: 5, templateOverride: fracTpl })
    ];
  };

  return [...buildSet(anchor1, 1), ...buildSet(anchor2, 2)];
}

/**
 * Single-question generator used by Daily Mix (`mix` mode).
 */
export function genSameDivision() {
  const anchor = Math.random() < 0.4
    ? pick(WORKSHEET_ANCHORS)
    : pickAnchorDivision({ friendlyFraction: true });
  const rule = pick(['round_up', 'drop', 'remainder', 'fraction']);
  return buildAnchorStoryQuestion({ anchor, rule });
}
