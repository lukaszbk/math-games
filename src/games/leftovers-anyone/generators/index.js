import { buildRoundQuestionsFromMap } from '../../../shared/round-engine.js';
import { genPackAndSplit } from './pack-and-split.js';
import { genChooseRule } from './choose-rule.js';
import { genRoundOrDrop } from './round-or-drop.js';
import { genLeftoverAnswer } from './leftover-answer.js';
import { genFractionShare } from './fraction-share.js';
import { genSameDivision, buildSameDivisionRound } from './same-division.js';

export const GENERATORS_BY_MODE = {
  'pack-and-split': genPackAndSplit,
  'choose-rule': genChooseRule,
  'round-or-drop': genRoundOrDrop,
  'leftover-answer': genLeftoverAnswer,
  'fraction-share': genFractionShare,
  'same-division': genSameDivision
};

export const MIX_SCHEDULE = [
  'pack-and-split', 'pack-and-split',
  'choose-rule', 'choose-rule',
  'round-or-drop', 'round-or-drop',
  'leftover-answer',
  'fraction-share', 'fraction-share',
  'same-division'
];

export function buildRoundQuestions(modeId) {
  if (modeId === 'same-division') {
    return buildSameDivisionRound();
  }
  return buildRoundQuestionsFromMap({
    modeId,
    generatorsByMode: GENERATORS_BY_MODE,
    mixSchedule: MIX_SCHEDULE,
    fallbackMode: 'pack-and-split'
  });
}

export {
  genPackAndSplit,
  genChooseRule,
  genRoundOrDrop,
  genLeftoverAnswer,
  genFractionShare,
  genSameDivision,
  buildSameDivisionRound
};
