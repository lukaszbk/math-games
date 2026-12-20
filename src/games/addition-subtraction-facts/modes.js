export const MODES = [
  {
    id: 'quick_25',
    title: '25-Fact Speed Warm-Up',
    shortTitle: '25-Fact Warm-Up',
    icon: '⏱️',
    iconBg: '#FEE2E2',
    durationSec: 90,
    targetFacts: 25,
    desc: 'A snappy 25-fact race across addition & subtraction within 20 at the 6:00/100 target pace (1:30 goal).',
    vocab: ['Race to 25', 'Goal ≤ 1:30', 'within 20']
  },
  {
    id: 'half_50',
    title: '50-Fact Half-Challenge',
    shortTitle: '50-Fact Half-Run',
    icon: '🛡️',
    iconBg: '#FEF3C7',
    durationSec: 180,
    targetFacts: 50,
    desc: 'Half the full 100-fact gauntlet! Build smooth rhythm across mixed + and − within 20 and beat 3:00.',
    vocab: ['Race to 50', 'Goal ≤ 3:00', 'stamina']
  },
  {
    id: 'within_10',
    title: 'Within-10 Lightning Sprint',
    shortTitle: 'Within 10',
    icon: '⚡',
    iconBg: '#DCFCE7',
    durationSec: 120,
    targetFacts: 40,
    desc: 'Lock in instant sub-3-second recall on every addition and subtraction bond within 10!',
    vocab: ['Race to 40', 'Goal ≤ 2:00', 'bonds to 10']
  },
  {
    id: 'add_20',
    title: 'Addition Within 20 Sprint',
    shortTitle: 'Add to 20',
    icon: '🔥',
    iconBg: '#FFEDD5',
    durationSec: 140,
    targetFacts: 40,
    desc: 'Drill all 1–10 + 1–10 sums up to 20 using Make-a-Ten, doubles, near-doubles, and +10 anchors!',
    vocab: ['Race to 40', 'Goal ≤ 2:20', '1–10 + 1–10']
  },
  {
    id: 'sub_20',
    title: 'Subtraction Within 20 Sprint',
    shortTitle: 'Sub from 20',
    icon: '❄️',
    iconBg: '#E0F2FE',
    durationSec: 150,
    targetFacts: 40,
    desc: 'Conquer tricky teen subtractions like 15 − 8 and 17 − 9 by hopping down to 10 in a flash!',
    vocab: ['Race to 40', 'Goal ≤ 2:30', 'cross-10 −']
  },
  {
    id: 'stretch_30',
    title: 'Stretch to 30 Boss Sprint',
    shortTitle: 'Stretch to 30',
    icon: '👑',
    iconBg: '#EDE9FE',
    durationSec: 160,
    targetFacts: 40,
    desc: 'Bonus challenge above 20! Race through 40 bigger facts up to 30 like 17 + 8 = 25 and 24 − 7 = 17.',
    vocab: ['Race to 40', 'Goal ≤ 2:40', '21–30 bonus']
  }
];

export const MIX_META = {
  id: 'mix',
  title: '100-Fact Timed Challenge',
  shortTitle: '100-Fact Race',
  icon: '⚔️',
  iconBg: '#FEE2E2',
  durationSec: 360,
  targetFacts: 100,
  unlocksGrandPrize: true,
  bannerTitle: '⚔️ 100-Fact Timed Challenge (Add & Sub Within 20)',
  bannerDesc: 'Race the stopwatch across 100 addition & subtraction facts within 20! Beat your <strong>6:00 goal</strong> and unlock a new <strong>Diablo II legend</strong> on your 1st clear plus every <strong>5 seconds faster</strong> down to <strong>4:30</strong>!',
  ctaLabel: 'Start 100-Fact Race →'
};

export const ALL_MODE_IDS = [
  'mix',
  'quick_25',
  'half_50',
  'within_10',
  'add_20',
  'sub_20',
  'stretch_30'
];

export const ALL_MODES_META = [MIX_META, ...MODES];
