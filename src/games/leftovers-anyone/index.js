import { COMPANIONS } from './companions.js';
import { MODES, MIX_META, ALL_MODE_IDS, ALL_MODES_META } from './modes.js';
import { GUIDE_TITLE, GUIDE_SUBTITLE, GUIDE_HTML } from './guide.js';
import { buildRoundQuestions } from './generators/index.js';

/**
 * Leftovers Anyone! awards 1 ⭐ per first-try solve (+1 ⭐ Daily Mix bonus
 * for 8+ first-try solves), so 10 first-try solves fills an egg bar (10/10 ⭐)
 * and hatches a dragon buddy!
 */
function calculateRoundStars(modeId, firstTryCount, mixBonusLabel = '🧺 Daily Leftovers Mix Courage Bonus') {
  let starsEarned = firstTryCount;
  const breakdown = [{
    label: `🧺 First-Try Division & Leftovers Solves (${firstTryCount}/10 on the first try)`,
    val: `+${firstTryCount} ⭐`
  }];

  if (modeId === 'mix' && firstTryCount >= 8) {
    starsEarned += 1;
    breakdown.push({ label: mixBonusLabel, val: '+1 ⭐' });
  }
  if (firstTryCount === 10) {
    breakdown.push({
      label: '🥚 Flawless 10/10 — a dragon egg is ready to hatch!',
      val: '🐉'
    });
  }

  return { starsEarned, breakdown };
}

export const LEFTOVERS_ANYONE_GAME = {
  id: 'leftovers-anyone',
  title: 'Leftovers Anyone!',
  gradeId: 'grade3',
  assignedProfileId: 'grade3',
  gradeLabel: '3rd Grade',
  theme: 'bakery',
  defaultPace: 'relaxed',
  enableReadAloud: true,
  cardDescription: 'Master real-world division word problems with Clay and 21 dragon buddies! Pack visual containers, separate Full Groups from Total Packed, use the interactive Pack & Slice Lab, and master all 4 Leftover Rules — Round Up, Drop, Leftover Answer, and Fraction Share! 10 first-try stars hatches a dragon egg!',
  starterId: '01_clay',
  companions: COMPANIONS,
  companionNoun: 'Feast Dragon',
  companionNounPlural: 'Feast Dragons',
  companionNounPluralLower: 'feast dragons',
  companionEmoji: '🐉',
  unlockHeading: 'A Feast Dragon Egg Is Hatching!',
  unlockPodEmoji: '🥚',
  groupLabel: 'Tribe',
  sanctuaryTabLabel: '🐉 Feast Sanctuary',
  sanctuaryTitle: '🐉 Leftovers Feast Sanctuary',
  sanctuarySubtitle: 'Every <strong>10 ⭐</strong> earned in a quest hatches one of its dragon buddies led by <strong>Clay</strong> — so <strong>10 first-try solves</strong> brings a new dragon to the feast! Tap any hatched dragon to make them your Study Buddy.',
  sanctuaryFilters: [
    'All',
    'Unlocked',
    'MudWing',
    'SandWing',
    'SeaWing',
    'SkyWing',
    'RainWing',
    'NightWing',
    'IceWing',
    'SilkWing',
    'HiveWing',
    'LeafWing'
  ],
  guideTabLabel: '🧺 Leftovers Guide',
  guideTitle: GUIDE_TITLE,
  guideSubtitle: GUIDE_SUBTITLE,
  guideHTML: GUIDE_HTML,
  mixBonusLabel: '🧺 Daily Leftovers Mix Courage Bonus',
  modes: MODES,
  mixMeta: MIX_META,
  allModeIds: ALL_MODE_IDS,
  allModesMeta: ALL_MODES_META,
  calculateRoundStars,
  buildRoundQuestions
};
