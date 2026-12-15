import { pick } from '../../../shared/math.js';
import {
  DROP_TEMPLATES,
  ROUND_UP_TEMPLATES,
  WORKSHEET_ANCHORS,
  buildDiagnostics,
  pickAnchorDivision
} from '../scenarios.js';
import { buildAnswerBarHTML, buildGroupedContainersSVG } from '../svg-leftovers.js';

export function genRoundOrDrop() {
  const isRoundUp = Math.random() < 0.5;
  const rule = isRoundUp ? 'round_up' : 'drop';

  let total, groupSize, quotient, remainder;
  if (Math.random() < 0.25) {
    const a = pick(WORKSHEET_ANCHORS);
    total = a.total;
    groupSize = a.groupSize;
    quotient = Math.floor(total / groupSize);
    remainder = total % groupSize;
  } else {
    const a = pickAnchorDivision();
    total = a.total;
    groupSize = a.groupSize;
    quotient = a.quotient;
    remainder = a.remainder;
  }

  const packed = quotient * groupSize;
  const tpl = pick(isRoundUp ? ROUND_UP_TEMPLATES : DROP_TEMPLATES);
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
    dedupeKey: `rd_${rule}_${tpl.id}_${total}_${groupSize}`,
    domainId: 'round-or-drop',
    skillKey: isRoundUp ? 'lo_round_up' : 'lo_drop_rem',
    skillLabel: isRoundUp ? 'Round Up (+1 Group)' : 'Drop / Ignore Leftovers',
    topicLabel: 'Round Up or Drop?',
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
    helperText: `${total} ÷ ${groupSize} = ${quotient} R ${remainder} (${quotient} × ${groupSize} = ${packed} packed). Ask: do the ${remainder} leftovers need 1 extra ${tpl.containerLabel.toLowerCase()}, or do we drop them?`,
    prompt: tpl.prompt(total, groupSize),
    stageHTML: `
      <div class="lo-stage-wrap">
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
      ? `<strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> (${quotient} × ${groupSize} = ${packed} packed, ${remainder} left over).<br/>Because we need <em>${tpl.cluePhrase}</em>, those ${remainder} leftovers need <strong>1 extra ${tpl.containerLabel.toLowerCase()}</strong> → <strong>${quotient} + 1 = ${answer} ${tpl.unit}</strong>!`
      : `<strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong> (${quotient} × ${groupSize} = ${packed} packed, ${remainder} left over).<br/>Because the story asks for <em>${tpl.cluePhrase}</em>, we <strong>drop the ${remainder} leftovers</strong> → <strong>${answer} ${tpl.unit}</strong>!`
  };
}
