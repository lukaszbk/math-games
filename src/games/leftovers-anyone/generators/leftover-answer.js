import { pick } from '../../../shared/math.js';
import {
  FILL_NEXT_TEMPLATES,
  REMAINDER_TEMPLATES,
  WORKSHEET_ANCHORS,
  buildDiagnostics,
  pickAnchorDivision
} from '../scenarios.js';
import { buildAnswerBarHTML, buildGroupedContainersSVG } from '../svg-leftovers.js';

export function genLeftoverAnswer() {
  const isFillNext = Math.random() < 0.35;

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

  if (!isFillNext) {
    const tpl = pick(REMAINDER_TEMPLATES);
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
      dedupeKey: `rem_ans_${tpl.id}_${total}_${groupSize}`,
      domainId: 'leftover-answer',
      skillKey: 'lo_remainder_is_answer',
      skillLabel: 'Leftover Is the Answer',
      topicLabel: 'Leftovers Answer',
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
      helperText: `${quotient} full ${tpl.containerLabel.toLowerCase()}s hold ${quotient} × ${groupSize} = ${packed} ${tpl.itemLabel}. Subtract ${total} − ${packed} to find the leftovers!`,
      prompt: tpl.prompt(total, groupSize),
      stageHTML: `
        <div class="lo-stage-wrap">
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
        <strong>${quotient}</strong> full ${tpl.containerLabel.toLowerCase()}s hold <strong>${quotient} × ${groupSize} = ${packed}</strong> ${tpl.itemLabel}.<br/>
        Subtract to find what’s left over: <strong>${total} − ${packed} = ${remainder} ${tpl.unit}</strong>!
      `
    };
  }

  const tpl = pick(FILL_NEXT_TEMPLATES);
  const missing = groupSize - remainder;
  const svg = buildGroupedContainersSVG({
    total,
    groupSize,
    quotient,
    remainder,
    containerKind: tpl.containerKind,
    containerLabel: tpl.containerLabel,
    itemLabel: tpl.itemLabel,
    mode: 'fill-next'
  });

  return {
    dedupeKey: `fill_next_${tpl.id}_${total}_${groupSize}`,
    domainId: 'leftover-answer',
    skillKey: 'lo_fill_next_group',
    skillLabel: 'How Many More to Fill Next Group',
    topicLabel: 'Fill the Last Group',
    inputType: 'numpad',
    fluencySeconds: 24,
    enablePackLab: true,
    packLab: {
      total,
      groupSize,
      itemLabel: tpl.itemLabel,
      groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
      itemEmoji: tpl.itemEmoji,
      canSlice: false
    },
    helperText: `First find the leftovers: ${total} − ${packed} = ${remainder} in the partial ${tpl.containerLabel.toLowerCase()}. Then count how many empty spots remain to reach ${groupSize}!`,
    prompt: tpl.prompt(total, groupSize),
    stageHTML: `
      <div class="lo-stage-wrap">
        ${svg}
        ${buildAnswerBarHTML({ label: 'Need:', unit: tpl.unit })}
      </div>
    `,
    answer: missing,
    diagnoseWrongAttempt: buildDiagnostics({
      total,
      groupSize,
      quotient,
      remainder,
      rule: 'fill_next',
      itemLabel: tpl.itemLabel,
      groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
      cluePhrase: tpl.cluePhrase
    }),
    explanationHTML: `
      <strong>${total} ÷ ${groupSize} = ${quotient} R ${remainder}</strong>, so the partial ${tpl.containerLabel.toLowerCase()} already has <strong>${remainder}</strong> ${tpl.itemLabel}.<br/>
      To reach a full ${tpl.containerLabel.toLowerCase()} of <strong>${groupSize}</strong>, you need <strong>${groupSize} − ${remainder} = ${missing} ${tpl.unit}</strong>!
    `
  };
}
