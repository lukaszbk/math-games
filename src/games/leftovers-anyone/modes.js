export const MODES = [
  {
    id: 'pack-and-split',
    title: 'Pack & Count (Groups vs. Total)',
    shortTitle: 'Pack & Count',
    icon: '📦',
    iconBg: '#CCFBF1',
    desc: 'See full groups pack up visually so you NEVER mix up the number of groups (6) with total items packed (48) — and count the leftovers clearly!',
    vocab: ['quotient', 'packed total', 'remainder']
  },
  {
    id: 'choose-rule',
    title: 'Leftover Detective (Pick the Rule)',
    shortTitle: 'Pick the Rule',
    icon: '🔍',
    iconBg: '#FEF3C7',
    desc: 'Read the story clue words and pick what to do with the leftovers: Round Up (+1), Drop It, Use Leftovers as the Answer, or Share as a Fraction!',
    vocab: ['round up', 'ignore/drop', 'clue words']
  },
  {
    id: 'round-or-drop',
    title: 'Round Up or Drop It?',
    shortTitle: 'Round or Drop',
    icon: '🚐',
    iconBg: '#E0F2FE',
    desc: 'Vans for a field trip, auditorium rows, full cupcake plates, and book boxes — decide whether the leftovers need 1 extra group or get left out!',
    vocab: ['enough for all', 'full boxes', 'q vs q+1']
  },
  {
    id: 'leftover-answer',
    title: 'Leftovers Are the Answer!',
    shortTitle: 'Leftover Answer',
    icon: '🎯',
    iconBg: '#FFEDD5',
    desc: 'Spotlight the Leftover Tray! Find how many photos land on a partial page, how many chocolates stay home, or how many MORE fill one last box!',
    vocab: ['left over', 'partial page', 'how many more']
  },
  {
    id: 'fraction-share',
    title: 'Slice & Share as a Fraction',
    shortTitle: 'Fraction Share',
    icon: '🍪',
    iconBg: '#FCE7F3',
    desc: 'Watch leftover cookies and fleece fabric bars get sliced into equal pieces so you can see why 3 ÷ 6 = ½ and 4 ÷ 8 = ½!',
    vocab: ['every last crumb', 'mixed number', '3/6 = ½']
  },
  {
    id: 'same-division',
    title: 'Same Numbers, 4 Stories!',
    shortTitle: '4 Stories Set',
    icon: '🔄',
    iconBg: '#EDE9FE',
    desc: 'Just like the worksheet! Solve two connected 5-story sets (including 45 ÷ 6 and 52 ÷ 8) and see one division produce 4 different answers!',
    vocab: ['45 ÷ 6', '52 ÷ 8', 'all 4 rules']
  }
];

export const MIX_META = {
  id: 'mix',
  title: 'Daily Leftovers Mix',
  shortTitle: 'Daily Mix',
  icon: '🧺',
  iconBg: '#FEF3C7',
  bannerTitle: '🧺 Daily Leftovers Mix (All 6 Division & Leftover Quests)',
  bannerDesc: 'Team up with Clay and 21 dragon buddies across 10 visual division word problems! Use the interactive <strong>Pack &amp; Slice Lab</strong> anytime. Earn <strong>1 ⭐ per first-try solve</strong> (+<strong>1 Courage Bonus Star</strong> for 8+ first-try!) — every <strong>10 ⭐ hatches a dragon egg</strong>!',
  ctaLabel: 'Start Daily Mix →'
};

export const ALL_MODE_IDS = [
  'mix',
  'pack-and-split',
  'choose-rule',
  'round-or-drop',
  'leftover-answer',
  'fraction-share',
  'same-division'
];

export const ALL_MODES_META = [MIX_META, ...MODES];
