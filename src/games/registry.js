import { FACTORS_AND_MULTIPLES_GAME } from './factors-and-multiples/index.js';
import { MULTIPLICATION_FACTS_GAME } from './multiplication-facts/index.js';
import { MONEY_MATCH_GAME } from './money-match/index.js';
import { SUPERKITTIES_SHAPES_GAME } from './superkitties-shapes/index.js';
import { MEOW_TRAINING_GAME } from './meow-training/index.js';
import { LEFTOVERS_ANYONE_GAME } from './leftovers-anyone/index.js';
import { ADDITION_SUBTRACTION_GAME } from './addition-subtraction/index.js';
import { ADDITION_SUBTRACTION_FACTS_GAME } from './addition-subtraction-facts/index.js';
import { HUNDREDS_CHART_GAME } from './hundreds-chart/index.js';
import { SUPER_MEOW_TRAINING_GAME } from './super-meow-training/index.js';
import { SUPER_MEOW_TRAINING_2_GAME } from './super-meow-training-2/index.js';

export const GAMES = [
  FACTORS_AND_MULTIPLES_GAME,
  MULTIPLICATION_FACTS_GAME,
  MONEY_MATCH_GAME,
  SUPERKITTIES_SHAPES_GAME,
  MEOW_TRAINING_GAME,
  LEFTOVERS_ANYONE_GAME,
  ADDITION_SUBTRACTION_GAME,
  ADDITION_SUBTRACTION_FACTS_GAME,
  HUNDREDS_CHART_GAME
];

export const SECRET_GAMES = [
  SUPER_MEOW_TRAINING_GAME,
  SUPER_MEOW_TRAINING_2_GAME
];

export const ALL_GAMES = [
  ...GAMES,
  ...SECRET_GAMES
];

export const GAMES_BY_ID = Object.fromEntries(ALL_GAMES.map(g => [g.id, g]));

export function getGameById(id) {
  return GAMES_BY_ID[id] || null;
}

export function getVisibleGames(superSpecialEnabled = false, superMeow2Enabled = false) {
  if (!superSpecialEnabled) return GAMES;
  return GAMES.concat(SECRET_GAMES.filter(g => !g.isSecretComboGame || Boolean(superMeow2Enabled)));
}
