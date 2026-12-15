import { pick, randInt } from '../../../shared/math.js';
import {
  DROP_TEMPLATES,
  ROUND_UP_TEMPLATES,
  WORKSHEET_ANCHORS,
  buildDiagnostics,
  pickAnchorDivision
} from '../scenarios.js';
import { buildGroupedContainersSVG } from '../svg-leftovers.js';

export function genPackAndSplit() {
  // 25% chance to use one of Hanna's worksheet anchor pairs (45 ÷ 6 or 52 ÷ 8)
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
  const tpl = pick([...ROUND_UP_TEMPLATES, ...DROP_TEMPLATES]);
  const packLab = {
    total,
    groupSize,
    itemLabel: tpl.itemLabel,
    groupLabel: `${tpl.containerLabel.toLowerCase()}s`,
    itemEmoji: tpl.itemEmoji,
    canSlice: false
  };

  // 55% Quotient & Remainder (`quot_rem`) with visual containers
  if (Math.random() < 0.55) {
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
      dedupeKey: `pack_qr_${total}_${groupSize}_${tpl.id}`,
      domainId: 'pack-and-split',
      skillKey: 'lo_pack_qr',
      skillLabel: 'Groups vs. Leftovers (Q & R)',
      topicLabel: 'Pack & Count',
      inputType: 'quot_rem',
      fluencySeconds: 22,
      enablePackLab: true,
      packLab,
      helperText: `Count the FULL ${tpl.containerLabel.toLowerCase()}s (${quotient} × ${groupSize} = ${packed} packed). Then subtract ${total} − ${packed} to find the leftovers!`,
      prompt: `There are ${total} ${tpl.itemLabel} packed into ${tpl.containerLabel.toLowerCase()}s of ${groupSize}. How many FULL ${tpl.containerLabel.toLowerCase()}s (Quotient) and how many left over (Remainder)?`,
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
        groupLabel: `${tpl.containerLabel.toLowerCase()}s`
      }),
      explanationHTML: `
        <strong>${quotient}</strong> full ${tpl.containerLabel.toLowerCase()}s × <strong>${groupSize}</strong> = <strong>${packed}</strong> ${tpl.itemLabel} packed.<br/>
        Remember: <strong>${quotient}</strong> is the number of full ${tpl.containerLabel.toLowerCase()}s (NOT ${packed}!), and <strong>${total} − ${packed} = ${remainder}</strong> left over → <strong>${quotient} R ${remainder}</strong>!
      `
    };
  }

  // 45% 3-Box Breakdown (`multi_slot`): Groups × Size = Packed, and Remainder Left Over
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

  const slots = [
    { id: 'groups', label: 'Full Groups', shortLabel: 'Full Groups', maxDigits: 2 },
    { id: 'packed', label: 'Total Packed', shortLabel: 'Packed', maxDigits: 2 },
    { id: 'rem', label: 'Left Over', shortLabel: 'Left Over', maxDigits: 2 }
  ];

  return {
    dedupeKey: `pack_3box_${total}_${groupSize}_${tpl.id}`,
    domainId: 'pack-and-split',
    skillKey: 'lo_pack_breakdown',
    skillLabel: 'Groups × Size = Packed + Leftovers',
    topicLabel: 'Groups vs. Packed',
    inputType: 'multi_slot',
    slots,
    fluencySeconds: 26,
    enablePackLab: true,
    packLab,
    helperText: `Step 1: Count full ${tpl.containerLabel.toLowerCase()}s. Step 2: Multiply full ${tpl.containerLabel.toLowerCase()}s × ${groupSize} to get Total Packed. Step 3: Subtract from ${total} for Leftovers!`,
    prompt: `Pack ${total} ${tpl.itemLabel} into ${tpl.containerLabel.toLowerCase()}s of ${groupSize}. Fill in Full Groups, Total Packed, and Leftovers:`,
    stageHTML: `
      <div class="lo-stage-wrap">
        ${svg}
        <div class="lo-breakdown-grid">
          <div class="lo-slot-col">
            <button type="button" id="mslot-groups" class="answer-slot active" data-action="focus-multi-slot" data-slot="groups"><span class="cross-slot-val">?</span></button>
            <span class="lo-slot-cap teal">Full Groups</span>
          </div>
          <span>× ${groupSize} =</span>
          <div class="lo-slot-col">
            <button type="button" id="mslot-packed" class="answer-slot" data-action="focus-multi-slot" data-slot="packed"><span class="cross-slot-val">?</span></button>
            <span class="lo-slot-cap sky">Packed</span>
          </div>
          <span>&nbsp;+&nbsp;</span>
          <div class="lo-slot-col">
            <button type="button" id="mslot-rem" class="answer-slot" data-action="focus-multi-slot" data-slot="rem"><span class="cross-slot-val">?</span></button>
            <span class="lo-slot-cap amber">Left Over</span>
          </div>
          <span>= ${total}</span>
        </div>
      </div>
    `,
    answer: { groups: quotient, packed, rem: remainder },
    diagnoseWrongAttempt: buildDiagnostics({
      total,
      groupSize,
      quotient,
      remainder,
      rule: 'pack',
      itemLabel: tpl.itemLabel,
      groupLabel: `${tpl.containerLabel.toLowerCase()}s`
    }),
    explanationHTML: `
      <strong>${quotient}</strong> full groups × <strong>${groupSize}</strong> = <strong>${packed}</strong> ${tpl.itemLabel} packed, plus <strong>${remainder}</strong> left over = <strong>${total}</strong>!<br/>
      Notice how <strong>${quotient}</strong> (groups) and <strong>${packed}</strong> (total packed) are two different jobs!
    `
  };
}
