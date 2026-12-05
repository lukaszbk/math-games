export const GAME_ID = 'super-meow-training';
export const GAME_TITLE = 'SUPER MEOW TRIANING!!!!!!!!!!!!!!';
export const FIRST_GRADE_CHEER = 'Awsome Trianing!';
export const AUTHOR_CREDIT = 'By Hanna BK';

const AVATAR_DIR = './assets/super-meow-training/avatars';
const REALISTIC_DIR = './assets/super-meow-training/realistic';

export const CAT_PROFILES = [
  {
    id: 'misty',
    name: 'Misty',
    colorLabel: 'Grayish Blue',
    coatHex: '#7A93B8',
    coatLight: '#A8BDD9',
    coatDark: '#4D6487',
    stripeHex: '#4A5F80',
    eyeHex: '#F59E0B',
    earInnerHex: '#E8A7B8',
    accentBg: 'linear-gradient(135deg, #DBEAFE, #C7D2FE)',
    badgeColor: '#3B6CB7',
    avatar: `${AVATAR_DIR}/misty.jpg`,
    realisticImage: `${REALISTIC_DIR}/misty_realistic.jpg`,
    tagline: 'Funny grayish-blue hero cat who leaps into every training circle with a big smile!'
  },
  {
    id: 'fang',
    name: 'Fang',
    colorLabel: 'Gray',
    coatHex: '#7B818B',
    coatLight: '#AEB4BE',
    coatDark: '#4B5059',
    stripeHex: '#353942',
    eyeHex: '#F59E0B',
    earInnerHex: '#DF9EAD',
    accentBg: 'linear-gradient(135deg, #E2E8F0, #CBD5E1)',
    badgeColor: '#475569',
    avatar: `${AVATAR_DIR}/fang.jpg`,
    realisticImage: `${REALISTIC_DIR}/fang_realistic.jpg`,
    tagline: 'Brave, fierce gray tabby warrior cat ready to face monsters and protect the barn!'
  },
  {
    id: 'alicia',
    name: 'Alicia',
    colorLabel: 'White',
    coatHex: '#F4F6FA',
    coatLight: '#FFFFFF',
    coatDark: '#C8D1DF',
    stripeHex: '#DCE3EE',
    eyeHex: '#2563EB',
    earInnerHex: '#F4B6C4',
    accentBg: 'linear-gradient(135deg, #F8FAFC, #E0F2FE)',
    badgeColor: '#0284C7',
    avatar: `${AVATAR_DIR}/alicia.jpg`,
    realisticImage: `${REALISTIC_DIR}/alicia_realistic.jpg`,
    tagline: 'Radiant fluffy white cat with glowing blue eyes and unstoppable hero power!'
  }
];

export const REALISTIC_GALLERY = [
  {
    id: 'realistic_misty',
    title: 'Misty (Real Life!)',
    subtitle: 'Grayish-blue hero cat waving in the wildflower meadow',
    image: `${REALISTIC_DIR}/misty_realistic.jpg`,
    catId: 'misty'
  },
  {
    id: 'realistic_fang',
    title: 'Fang (Real Life!)',
    subtitle: 'Brave gray tabby standing guard under twilight stars',
    image: `${REALISTIC_DIR}/fang_realistic.jpg`,
    catId: 'fang'
  },
  {
    id: 'realistic_alicia',
    title: 'Alicia (Real Life!)',
    subtitle: 'Pure-white fluffy hero cat beside moonlit ocean waves',
    image: `${REALISTIC_DIR}/alicia_realistic.jpg`,
    catId: 'alicia'
  },
  {
    id: 'realistic_all_three',
    title: 'Misty, Fang & Alicia at the Barn!',
    subtitle: 'All three super cats together outside their training barn',
    image: `${REALISTIC_DIR}/all_three_realistic.jpg`,
    catId: 'all',
    isWide: true
  }
];

export const ABILITIES = [
  {
    id: 'silk_song',
    name: 'Silk Song',
    icon: '🎻',
    unlockAt: 40,
    cooldownSec: 18,
    color: '#F472B6',
    glow: 'rgba(244, 114, 182, 0.55)',
    shortEffect: 'Blasts up to 2 nearby monsters with rapid silk harp waves!',
    description: 'Play shimmering pieces of silk stretched close together like a magical harp, sending dazzling musical shockwaves across the battlefield!'
  },
  {
    id: 'scare_of_the_wind',
    name: 'Scare of the Wind',
    icon: '🌪️',
    unlockAt: 70,
    cooldownSec: 30,
    color: '#38BDF8',
    glow: 'rgba(56, 189, 248, 0.55)',
    shortEffect: 'Slices EVERY monster on screen & clears hall hazards for a moment!',
    description: 'Close your eyes and hold up a magical needle. Watch two roaring tornados rush closer and closer — slash the needle right through the gap between them and cut EVERYTHING in the room!'
  },
  {
    id: 'mirror_force',
    name: 'Mirror Force',
    icon: '🪞',
    unlockAt: 100,
    cooldownSec: 22,
    color: '#C084FC',
    glow: 'rgba(192, 132, 252, 0.58)',
    shortEffect: 'Reflects the next attack right back in a super strong blast (0% damage)!',
    description: 'Raise a gleaming crystal mirror barrier that bounces any monster attack or mistake straight back at the attacker with mega power!'
  }
];

export const TEST_RULES = {
  grade1: {
    id: 'blood_circle',
    grade: 1,
    circleName: 'Blood Circle',
    title: 'Blood Circle — 1st Grade Test',
    subtitle: 'Addition & Subtraction • Mistakes are O.K.!',
    durationSec: 270, // 4 minutes 30 seconds
    goalQuestions: 65,
    mistakesOk: true,
    cheerText: FIRST_GRADE_CHEER,
    rewardTitle: 'Realistic Pictures of All the Characters!'
  },
  grade3: {
    id: 'fire_circle',
    grade: 3,
    circleName: 'Fire Circle',
    title: 'Fire Circle — 3rd Grade Test',
    subtitle: 'Multiplication 1×1 to 12×12 • Unlock Big Ability Prizes!',
    durationSec: 240, // 4 minutes
    goalQuestions: 100,
    mistakesOk: false,
    milestones: [
      { score: 40, abilityId: 'silk_song' },
      { score: 70, abilityId: 'scare_of_the_wind' },
      { score: 100, abilityId: 'mirror_force' }
    ]
  }
};

export const WAR_RULES = {
  maxHearts: 3,
  lifePerHeart: 30,
  wrongPenalty: 1,
  barnSafeRadius: 245,
  queenQuizGoals: {
    grade1: 35,
    grade3: 45
  }
};

export function getCatProfileById(id) {
  return CAT_PROFILES.find(c => c.id === id) || CAT_PROFILES[0];
}

export function getAbilityById(id) {
  return ABILITIES.find(a => a.id === id) || null;
}
