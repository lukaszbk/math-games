export const MODES = [
  {
    id: 'quick_1m',
    title: '1-Minute Speed Check',
    shortTitle: '1-Min Check',
    icon: '⏱️',
    iconBg: '#E0F2FE',
    durationSec: 60,
    targetFacts: 25,
    desc: 'Warm up with a crisp 60-second sprint across all 1×1 to 12×12 facts at the 25-facts/min under-4:00 goal pace.',
    vocab: ['1:00 timer', '1–12 mix', '25-fact pace']
  },
  {
    id: 'half_2m30',
    title: '2-Minute Half-Challenge',
    shortTitle: '2-Min Half-Run',
    icon: '🏔️',
    iconBg: '#CCFBF1',
    durationSec: 120,
    targetFacts: 50,
    desc: 'Half the 4-minute gauntlet! Build steady rhythm and hit 50 facts in 2 minutes across all 1–12 tables.',
    vocab: ['2:00 timer', '50-fact pace', '25/min stamina']
  },
  {
    id: 'tables_foundation',
    title: 'Foundation Sprint (×1, ×2, ×5, ×10)',
    shortTitle: '×1, ×2, ×5, ×10',
    icon: '🌱',
    iconBg: '#DCFCE7',
    durationSec: 120,
    targetFacts: 50,
    desc: 'Lock in instant recall on anchor tables ×1, ×2, ×5, and ×10 paired with 1–12 in both orders at 25/min pace.',
    vocab: ['2:00 timer', '×1 ×2 ×5 ×10', 'anchor facts']
  },
  {
    id: 'tables_core',
    title: 'Core Tables Sprint (×3, ×4, ×6)',
    shortTitle: '×3, ×4, ×6',
    icon: '🔥',
    iconBg: '#FEF3C7',
    durationSec: 120,
    targetFacts: 50,
    desc: 'Sharpen your core middle tables ×3, ×4, and ×6 with doubles, double-doubles, and 1–12 pairs at 25/min pace.',
    vocab: ['2:00 timer', '×3 ×4 ×6', 'core tables']
  },
  {
    id: 'tables_tricky',
    title: 'Tricky Tables Sprint (×7, ×8, ×9)',
    shortTitle: '×7, ×8, ×9',
    icon: '⚡',
    iconBg: '#FFEDD5',
    durationSec: 120,
    targetFacts: 50,
    desc: 'Conquer the toughest facts in 3rd grade (×7, ×8, ×9) until answers like 7×8 and 8×9 feel instant!',
    vocab: ['2:00 timer', '×7 ×8 ×9', 'tough facts']
  },
  {
    id: 'tables_master',
    title: 'Big Tables & Squares (×11, ×12, n²)',
    shortTitle: '×11, ×12, n²',
    icon: '👑',
    iconBg: '#EDE9FE',
    durationSec: 120,
    targetFacts: 50,
    desc: 'Master big ×11 and ×12 facts plus every square number from 1×1 up to 12×12 = 144 at 25/min pace.',
    vocab: ['2:00 timer', '×11 ×12', 'squares n²']
  }
];

export const MIX_META = {
  id: 'mix',
  title: '100-Fact 4-Minute Gauntlet',
  shortTitle: '100-Fact Gauntlet',
  icon: '⚡',
  iconBg: '#E0F2FE',
  durationSec: 300,
  goalDurationSec: 240,
  targetFacts: 100,
  stopAtTargetFacts: true,
  countUpClock: true,
  unlocksGrandPrize: true,
  bannerTitle: '⚡ 100-Fact 4-Minute Gauntlet (All Tables 1–12)',
  bannerDesc: 'Race to finish <strong>100 facts in under 4:00</strong>! Beat 5:00 to awaken <strong>King Darkstalker</strong>, unlock <strong>18 Diablo II rewards</strong> (4:55→3:30), then unlock <strong>18 Warrior Cats heroes</strong> every 5 seconds from <strong>3:25 down to 2:00</strong>!',
  ctaLabel: 'Start 100-Fact Gauntlet →'
};

export const ALL_MODE_IDS = [
  'mix',
  'quick_1m',
  'half_2m30',
  'tables_foundation',
  'tables_core',
  'tables_tricky',
  'tables_master'
];

export const ALL_MODES_META = [MIX_META, ...MODES];
