export const GAME_ID = 'super-meow-training-2';
export const GAME_TITLE = 'SUPER MEOW TRIANING 2';
export const AUTHOR_CREDIT = 'By Hanna BK';

const AVATAR_DIR = './assets/super-meow-training/avatars';

export const HEROES = [
  {
    id: 'misty',
    name: 'Misty',
    colorLabel: 'Blue-ish-Gray',
    archetype: 'Storm Mystic',
    canEnterWater: false,
    coatHex: '#6F8CB4',
    coatLight: '#9EB6D6',
    coatDark: '#41597C',
    stripeHex: '#4B6488',
    eyeHex: '#F59E0B',
    earInnerHex: '#E8A7B8',
    cloakHex: '#3B82F6',
    avatar: `${AVATAR_DIR}/misty.jpg`,
    maxHp: 85,
    maxMana: 60,
    moveSpeed: 4.7,
    tagline: 'Blue-ish-gray storm sorceress who channels lightning, frost shields, and starlight wisdom!'
  },
  {
    id: 'fang',
    name: 'Fang',
    colorLabel: 'Gray',
    archetype: 'Iron Knight',
    canEnterWater: false,
    coatHex: '#7A808B',
    coatLight: '#B2B8C2',
    coatDark: '#454A54',
    stripeHex: '#30343D',
    eyeHex: '#F59E0B',
    earInnerHex: '#DF9EAD',
    cloakHex: '#DC2626',
    avatar: `${AVATAR_DIR}/fang.jpg`,
    maxHp: 110,
    maxMana: 50,
    moveSpeed: 4.5,
    tagline: 'Fierce gray tabby knight with whirlwind slashes, iron-pelt defense, and master weapon blows!'
  },
  {
    id: 'alicia',
    name: 'Alicia',
    colorLabel: 'White',
    archetype: 'Sea-Spirit Sovereign',
    canEnterWater: true,
    coatHex: '#F5F8FD',
    coatLight: '#FFFFFF',
    coatDark: '#C0CCE0',
    stripeHex: '#DCE4F0',
    eyeHex: '#2563EB',
    earInnerHex: '#F4B6C4',
    cloakHex: '#06B6D4',
    avatar: `${AVATAR_DIR}/alicia.jpg`,
    maxHp: 90,
    maxMana: 65,
    moveSpeed: 5.0,
    tagline: 'Radiant white cat hero — the ONLY hero who can dive into water and explore Sea Drown!'
  }
];

export const HEROES_BY_ID = Object.fromEntries(HEROES.map(h => [h.id, h]));

export function getHeroById(id) {
  return HEROES_BY_ID[id] || HEROES[0];
}

// Drones are half the visual size of cat-sized bugs (0.5 vs 1.0)
export const DRONE_VISUAL_SCALE = 0.5;
export const BUG_VISUAL_SCALE = 1.0;

// Ordered from weakest/most common -> strongest/ultra rare
export const DRONE_TIERS = [
  {
    id: 'purple',
    name: 'Purple Drone',
    hp: 2,
    tier: 1,
    color: '#A855F7',
    light: '#D8B4FE',
    dark: '#581C87',
    eye: '#FDE047',
    rarityWeight: 32,
    baseDiff: 1.0,
    endDiff: 2.5,
    xp: 20,
    goldMin: 8,
    goldMax: 16,
    dropChance: 0.58,
    showLabel: true,
    visualScale: DRONE_VISUAL_SCALE
  },
  {
    id: 'blue',
    name: 'Blue Drone',
    hp: 5,
    tier: 2,
    color: '#3B82F6',
    light: '#93C5FD',
    dark: '#1E3A8A',
    eye: '#38BDF8',
    rarityWeight: 26,
    baseDiff: 2.0,
    endDiff: 4.0,
    xp: 40,
    goldMin: 16,
    goldMax: 30,
    dropChance: 0.72,
    showLabel: true,
    visualScale: DRONE_VISUAL_SCALE
  },
  {
    id: 'red',
    name: 'Red Drone',
    hp: 10,
    tier: 3,
    color: '#EF4444',
    light: '#FCA5A5',
    dark: '#7F1D1D',
    eye: '#FEF08A',
    rarityWeight: 20,
    baseDiff: 3.0,
    endDiff: 5.6,
    xp: 75,
    goldMin: 30,
    goldMax: 52,
    dropChance: 0.86,
    showLabel: true,
    visualScale: DRONE_VISUAL_SCALE
  },
  {
    id: 'yellow',
    name: 'Yellow Drone',
    hp: 15,
    tier: 4,
    color: '#EAB308',
    light: '#FEF08A',
    dark: '#713F12',
    eye: '#FB7185',
    rarityWeight: 12,
    baseDiff: 4.5,
    endDiff: 7.4,
    xp: 125,
    goldMin: 50,
    goldMax: 85,
    dropChance: 0.95,
    showLabel: true,
    visualScale: DRONE_VISUAL_SCALE
  },
  {
    id: 'silver',
    name: 'Silver Drone',
    hp: 25,
    tier: 5,
    color: '#CBD5E1',
    light: '#F8FAFC',
    dark: '#475569',
    eye: '#38BDF8',
    rarityWeight: 7,
    baseDiff: 5.6,
    endDiff: 8.8,
    xp: 210,
    goldMin: 85,
    goldMax: 145,
    dropChance: 1.0,
    showLabel: true,
    visualScale: DRONE_VISUAL_SCALE
  },
  {
    id: 'gold',
    name: 'Gold Drone',
    hp: 40,
    tier: 6,
    color: '#F59E0B',
    light: '#FEF08A',
    dark: '#92400E',
    eye: '#FFFFFF',
    rarityWeight: 1,
    baseDiff: 6.6,
    endDiff: 9.6,
    xp: 400,
    goldMin: 180,
    goldMax: 300,
    dropChance: 1.0,
    showLabel: false, // Hanna's exact rule: TRUE gold drones have NO label!
    visualScale: DRONE_VISUAL_SCALE
  }
];

export const DRONE_TIERS_BY_ID = Object.fromEntries(DRONE_TIERS.map(d => [d.id, d]));

export const BUG_TYPES = [
  {
    id: 'scuttle_bug',
    name: 'Scuttle Bug',
    hp: 3,
    tier: 1.5,
    color: '#22C55E',
    dark: '#14532D',
    accent: '#A3E635',
    eye: '#FACC15',
    baseDiff: 1.5,
    endDiff: 3.2,
    xp: 26,
    goldMin: 10,
    goldMax: 22,
    dropChance: 0.65,
    showLabel: true,
    visualScale: BUG_VISUAL_SCALE
  },
  {
    id: 'stag_bug',
    name: 'Stag Bug',
    hp: 5,
    tier: 2.5,
    color: '#B45309',
    dark: '#451A03',
    accent: '#F59E0B',
    eye: '#EF4444',
    baseDiff: 2.6,
    endDiff: 4.9,
    xp: 50,
    goldMin: 22,
    goldMax: 40,
    dropChance: 0.8,
    showLabel: true,
    visualScale: BUG_VISUAL_SCALE
  },
  {
    id: 'mantis_bug',
    name: 'Mantis Bug',
    hp: 8,
    tier: 3.5,
    color: '#7C3AED',
    dark: '#2E1065',
    accent: '#C084FC',
    eye: '#F43F5E',
    baseDiff: 3.6,
    endDiff: 6.5,
    xp: 88,
    goldMin: 36,
    goldMax: 64,
    dropChance: 0.92,
    showLabel: true,
    visualScale: BUG_VISUAL_SCALE
  }
];

export const BUG_TYPES_BY_ID = Object.fromEntries(BUG_TYPES.map(b => [b.id, b]));

export const GOMA_BOSS = {
  id: 'goma_queen',
  name: 'Goma — Queen Monster',
  hp: 100,
  requiredGoldDrones: 10,
  baseDiff: 3.5,
  endDiff: 10.0,
  visualScale: 2.35,
  xp: 1500,
  phases: [
    { minHp: 76, name: 'Phase I — Awakening', color: '#22C55E' },
    { minHp: 51, name: 'Phase II — Brood Fury', color: '#F59E0B' },
    { minHp: 26, name: 'Phase III — Crimson Eye', color: '#EF4444' },
    { minHp: 1, name: 'Phase IV — Sovereign Finale', color: '#C084FC' }
  ]
};

export const RARITIES = {
  white: {
    id: 'white',
    label: 'Normal',
    desc: 'Not rare at all',
    color: '#F8FAFC',
    border: '#94A3B8',
    bg: 'rgba(15, 23, 42, 0.88)',
    affixCount: 0,
    valueMult: 1.0,
    critBonus: 0
  },
  blue: {
    id: 'blue',
    label: 'Rare',
    desc: 'Rare magic weapon',
    color: '#60A5FA',
    border: '#3B82F6',
    bg: 'rgba(15, 27, 56, 0.92)',
    affixCount: 1,
    valueMult: 2.4,
    critBonus: 0.08
  },
  yellow: {
    id: 'yellow',
    label: 'Really Rare',
    desc: 'Really rare artifact',
    color: '#FACC15',
    border: '#EAB308',
    bg: 'rgba(42, 30, 8, 0.94)',
    affixCount: 2,
    valueMult: 5.2,
    critBonus: 0.16
  },
  orange: {
    id: 'orange',
    label: 'Unique (1 of 1)',
    desc: 'Only ONE in the entire game!',
    color: '#FB923C',
    border: '#F97316',
    bg: 'rgba(54, 21, 6, 0.96)',
    affixCount: 3,
    valueMult: 12.0,
    critBonus: 0.28
  }
};

export const RARITY_ORDER = ['white', 'blue', 'yellow', 'orange'];

export const WEAPON_TYPES = [
  {
    id: 'claw_blades',
    name: 'Claw Blades',
    icon: '⚔️',
    animStyle: 'slash_dual',
    baseValue: 26,
    baseCrit: 0.14,
    perkLabel: '+14% Eye-Crit chance on dual slashes',
    color: '#E2E8F0'
  },
  {
    id: 'cat_sword',
    name: 'Cat Sword',
    icon: '🗡️',
    animStyle: 'slash_arc',
    baseValue: 24,
    baseCrit: 0.08,
    perkLabel: 'Every 4th streak hit deals +1 bonus hit',
    color: '#93C5FD'
  },
  {
    id: 'laser_wand',
    name: 'Laser Wand',
    icon: '🪄',
    animStyle: 'laser_beam',
    baseValue: 32,
    baseCrit: 0.10,
    perkLabel: '+25% Eye-Crit vs Drones',
    color: '#C084FC'
  },
  {
    id: 'fishbone_bow',
    name: 'Fishbone Bow',
    icon: '🏹',
    animStyle: 'arrow_shot',
    baseValue: 28,
    baseCrit: 0.12,
    perkLabel: '+8 Focus Mana restored per hit',
    color: '#34D399'
  },
  {
    id: 'thunder_hammer',
    name: 'Thunder Hammer',
    icon: '🔨',
    animStyle: 'hammer_slam',
    baseValue: 34,
    baseCrit: 0.10,
    perkLabel: '+25% Eye-Crit vs Bugs & Goma',
    color: '#FBBF24'
  },
  {
    id: 'yarn_whip',
    name: 'Yarn Whip',
    icon: '🪢',
    animStyle: 'whip_lash',
    baseValue: 25,
    baseCrit: 0.08,
    perkLabel: 'Steals +6 Gold directly on every hit',
    color: '#F472B6'
  },
  {
    id: 'shadow_daggers',
    name: 'Shadow Daggers',
    icon: '🔪',
    animStyle: 'dagger_throw',
    baseValue: 30,
    baseCrit: 0.15,
    perkLabel: 'Reduces skill cooldowns on every hit',
    color: '#A78BFA'
  },
  {
    id: 'tide_trident',
    name: 'Tide Trident',
    icon: '🔱',
    animStyle: 'tide_wave',
    baseValue: 36,
    baseCrit: 0.12,
    perkLabel: 'Restores +4 HP every 3rd hit',
    color: '#38BDF8'
  }
];

export const WEAPON_TYPES_BY_ID = Object.fromEntries(WEAPON_TYPES.map(w => [w.id, w]));

// Strictly 1-of-1 Orange Unique weapons (one per weapon type)
export const ORANGE_UNIQUES = [
  {
    uniqueId: 'unique_claw_blades',
    weaponTypeId: 'claw_blades',
    name: 'Bloodmoon Twin-Fangs',
    lore: 'Forged under an eclipse — slashes straight through any monster eye.',
    affixes: [
      { id: 'crit', label: '+28% Eye-Crit', crit: 0.28 },
      { id: 'gold', label: '+10 Gold/Hit', goldPerHit: 10 },
      { id: 'mana', label: '+8 Mana/Hit', manaPerHit: 8 }
    ]
  },
  {
    uniqueId: 'unique_cat_sword',
    weaponTypeId: 'cat_sword',
    name: 'Solaris Paw-Breaker',
    lore: 'The legendary golden greatsword of the Barn’s first feline champion.',
    affixes: [
      { id: 'crit', label: '+24% Eye-Crit', crit: 0.24 },
      { id: 'streak', label: 'Bonus Hit every 3rd Streak', streakStep: 3 },
      { id: 'hp', label: '+25 Max HP', maxHp: 25 }
    ]
  },
  {
    uniqueId: 'unique_laser_wand',
    weaponTypeId: 'laser_wand',
    name: 'Starweaver’s Prism Rod',
    lore: 'Bends pure starlight into a beam that shatters Gold Drone shields.',
    affixes: [
      { id: 'drone_crit', label: '+40% Eye-Crit vs Drones', droneCrit: 0.40 },
      { id: 'mana', label: '+12 Mana/Hit', manaPerHit: 12 },
      { id: 'mf', label: '+25% Magic Find', magicFind: 0.25 }
    ]
  },
  {
    uniqueId: 'unique_fishbone_bow',
    weaponTypeId: 'fishbone_bow',
    name: 'Windwhisper Greatbow',
    lore: 'Its arrows curve mid-air to pierce the weak-spot eye every time.',
    affixes: [
      { id: 'crit', label: '+30% Eye-Crit', crit: 0.30 },
      { id: 'mana', label: '+14 Mana/Hit', manaPerHit: 14 },
      { id: 'gold', label: '+8 Gold/Hit', goldPerHit: 8 }
    ]
  },
  {
    uniqueId: 'unique_thunder_hammer',
    weaponTypeId: 'thunder_hammer',
    name: 'Titan’s Storm Maul',
    lore: 'Cracks heavy beetle chitin and shakes the cavern floor with thunder.',
    affixes: [
      { id: 'bug_crit', label: '+40% Eye-Crit vs Bugs & Goma', bugCrit: 0.40 },
      { id: 'hp', label: '+30 Max HP', maxHp: 30 },
      { id: 'crit', label: '+18% Eye-Crit', crit: 0.18 }
    ]
  },
  {
    uniqueId: 'unique_yarn_whip',
    weaponTypeId: 'yarn_whip',
    name: 'Gilded Silk Lash',
    lore: 'Spun from enchanted gold thread — showers treasure with every crack.',
    affixes: [
      { id: 'gold', label: '+18 Gold/Hit', goldPerHit: 18 },
      { id: 'mf', label: '+35% Magic Find', magicFind: 0.35 },
      { id: 'crit', label: '+20% Eye-Crit', crit: 0.20 }
    ]
  },
  {
    uniqueId: 'unique_shadow_daggers',
    weaponTypeId: 'shadow_daggers',
    name: 'Nightstalker’s Fangs',
    lore: 'Twin phantom blades that strike before a drone can even blink.',
    affixes: [
      { id: 'crit', label: '+32% Eye-Crit', crit: 0.32 },
      { id: 'cd', label: '-1 Skill Cooldown/Hit', cdReduce: 1 },
      { id: 'mana', label: '+10 Mana/Hit', manaPerHit: 10 }
    ]
  },
  {
    uniqueId: 'unique_tide_trident',
    weaponTypeId: 'tide_trident',
    name: 'Leviathan’s Sea-Fork',
    lore: 'Crowned with abyssal pearls from the deepest trench of Sea Drown.',
    affixes: [
      { id: 'heal', label: '+8 HP/Hit', healPerHit: 8 },
      { id: 'crit', label: '+26% Eye-Crit', crit: 0.26 },
      { id: 'mf', label: '+25% Magic Find', magicFind: 0.25 }
    ]
  }
];

export const ORANGE_UNIQUES_BY_ID = Object.fromEntries(ORANGE_UNIQUES.map(u => [u.uniqueId, u]));

export const LANDS = [
  {
    id: 'barn',
    name: 'The Barn',
    subtitle: 'Safe Zone & Trading Post',
    icon: '🏚️',
    size: 20,
    isSafeZone: true,
    aliciaOnly: false,
    isBossCave: false,
    goldDroneQuota: 0,
    accentColor: '#F59E0B',
    bgTop: '#291D14',
    bgBottom: '#160F0A',
    description: 'Your cozy sanctuary! Heal up, switch heroes at the Campfire, buy or trade weapons at the Trading Table, and warp to the 5 wild lands.'
  },
  {
    id: 'hero_fail',
    name: 'Hero Fail',
    subtitle: 'Ruined Highland Plains',
    icon: '⚔️',
    size: 36,
    isSafeZone: false,
    aliciaOnly: false,
    isBossCave: false,
    goldDroneQuota: 2,
    accentColor: '#84CC16',
    bgTop: '#1A2B1D',
    bgBottom: '#0C160E',
    description: 'Cracked statues of ancient heroes and mossy stone causeways patrolled by Purple, Blue, and Red drones — plus 2 hidden Gold Drones!'
  },
  {
    id: 'grave_yard_dig',
    name: 'Grave Yard Dig',
    subtitle: 'Moonlit Gothic Cemetery',
    icon: '🪦',
    size: 36,
    isSafeZone: false,
    aliciaOnly: false,
    isBossCave: false,
    goldDroneQuota: 2,
    accentColor: '#94A3B8',
    bgTop: '#161B2E',
    bgBottom: '#0A0D18',
    description: 'Freshly dug graves, crooked tombstones, iron fences, and flickering lanterns swarming with bugs and stronger drones.'
  },
  {
    id: 'blood_spike',
    name: 'Blood Spike',
    subtitle: 'Volcanic Crimson Badlands',
    icon: '🩸',
    size: 36,
    isSafeZone: false,
    aliciaOnly: false,
    isBossCave: false,
    goldDroneQuota: 2,
    accentColor: '#EF4444',
    bgTop: '#2D0F14',
    bgBottom: '#130608',
    description: 'Jagged obsidian blood-crystal spires towering over molten lava rivers. Home to fierce Red, Yellow, and Silver drones!'
  },
  {
    id: 'ghost_hant',
    name: 'Ghost Hant',
    subtitle: 'Spectral Haunted Forest',
    icon: '👻',
    size: 36,
    isSafeZone: false,
    aliciaOnly: false,
    isBossCave: false,
    goldDroneQuota: 2,
    accentColor: '#A78BFA',
    bgTop: '#1B1433',
    bgBottom: '#0B0818',
    description: 'Eerie moonlit ruins, pale gnarled willows, and drifting phantom wisps guarding elite Yellow, Silver, and Gold drones.'
  },
  {
    id: 'sea_drown',
    name: 'Sea Drown',
    subtitle: 'Underwater Coral Kingdom (Alicia Only)',
    icon: '🌊',
    size: 36,
    isSafeZone: false,
    aliciaOnly: true,
    isBossCave: false,
    goldDroneQuota: 2,
    accentColor: '#06B6D4',
    bgTop: '#083344',
    bgBottom: '#031520',
    description: 'A glowing underwater kingdom of kelp, coral reefs, and sunken shipwrecks! Only Alicia can dive and swim here to hunt the last Gold Drones!'
  },
  {
    id: 'goma_cave',
    name: 'Goma’s Queen Cave',
    subtitle: 'Boss Lair — 100-Shot Queen Monster',
    icon: '🕳️',
    size: 24,
    isSafeZone: false,
    aliciaOnly: false,
    isBossCave: true,
    requiresGoldDrones: 10,
    goldDroneQuota: 0,
    accentColor: '#F43F5E',
    bgTop: '#220A29',
    bgBottom: '#0D0412',
    description: 'Appears only after all 10 true Gold Drones are defeated! Confront Goma, the 100-shot Queen Monster!'
  }
];

export const LANDS_BY_ID = Object.fromEntries(LANDS.map(l => [l.id, l]));
export const HUNTING_LAND_IDS = LANDS.filter(l => l.goldDroneQuota > 0).map(l => l.id);

export function getLandById(id) {
  return LANDS_BY_ID[id] || LANDS[0];
}

// 3 Heroes × 3 Branches × 3 Tiers = 27 Diablo II-style skills
export const SKILL_TREES = {
  misty: [
    {
      id: 'storm_claw',
      name: 'Storm Claw',
      icon: '⚡',
      color: '#38BDF8',
      skills: [
        {
          id: 'spark_bolt',
          name: 'Spark Bolt',
          icon: '⚡',
          tier: 1,
          type: 'active',
          manaCost: 15,
          cooldown: 2,
          maxRank: 3,
          prereq: null,
          desc: 'Blast the monster’s eye with lightning for +1 bonus hit (+1 extra hit at Rank 3).'
        },
        {
          id: 'static_fur',
          name: 'Static Fur',
          icon: '✨',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'spark_bolt',
          desc: '+8% Eye-Crit chance per rank on every math answer.'
        },
        {
          id: 'thunder_nova',
          name: 'Thunder Nova',
          icon: '🌩️',
          tier: 3,
          type: 'active',
          manaCost: 30,
          cooldown: 4,
          maxRank: 3,
          prereq: 'static_fur',
          desc: 'Unleash a chain-lightning ring for +2 eye hits (+1 at Rank 3) and stun the monster’s next counter!'
        }
      ]
    },
    {
      id: 'frost_whisker',
      name: 'Frost Whisker',
      icon: '❄️',
      color: '#60A5FA',
      skills: [
        {
          id: 'ice_shard',
          name: 'Ice Shard',
          icon: '🧊',
          tier: 1,
          type: 'active',
          manaCost: 15,
          cooldown: 3,
          maxRank: 3,
          prereq: null,
          desc: 'Freeze the monster’s claws! Your next 2 mistakes deal 0 damage (+1 block at Rank 3).'
        },
        {
          id: 'glacial_coat',
          name: 'Glacial Coat',
          icon: '🛡️',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'ice_shard',
          desc: '+15 Max HP and -2 damage taken per rank.'
        },
        {
          id: 'blizzard_purr',
          name: 'Blizzard Purr',
          icon: '🌨️',
          tier: 3,
          type: 'active',
          manaCost: 32,
          cooldown: 4,
          maxRank: 3,
          prereq: 'glacial_coat',
          desc: 'Summon a frost storm for +2 eye hits and gain 1 freeze shield!'
        }
      ]
    },
    {
      id: 'starlight_wisdom',
      name: 'Starlight Wisdom',
      icon: '🔮',
      color: '#C084FC',
      skills: [
        {
          id: 'eagle_eye',
          name: 'Eagle Eye',
          icon: '👁️',
          tier: 1,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: null,
          desc: 'Unlocks free Math Coach Hints in combat and +4 Focus Mana per answer per rank.'
        },
        {
          id: 'arcane_insight',
          name: 'Arcane Insight',
          icon: '📜',
          tier: 2,
          type: 'active',
          manaCost: 20,
          cooldown: 3,
          maxRank: 3,
          prereq: 'eagle_eye',
          desc: 'Simplifies the current monster puzzle by 2.5 difficulty tiers!'
        },
        {
          id: 'treasure_magnet',
          name: 'Treasure Magnet',
          icon: '💎',
          tier: 3,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'arcane_insight',
          desc: '+18% Gold & Magic Find per rank for Blue, Yellow, and Orange loot!'
        }
      ]
    }
  ],
  fang: [
    {
      id: 'fury_strikes',
      name: 'Fury Strikes',
      icon: '🔥',
      color: '#EF4444',
      skills: [
        {
          id: 'whirlwind_paw',
          name: 'Whirlwind Paw',
          icon: '🌀',
          tier: 1,
          type: 'active',
          manaCost: 18,
          cooldown: 3,
          maxRank: 3,
          prereq: null,
          desc: 'Spin like a Diablo Barbarian to deal +2 rapid eye hits (+1 at Rank 3)!'
        },
        {
          id: 'heavy_cleave',
          name: 'Heavy Cleave',
          icon: '🪓',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'whirlwind_paw',
          desc: 'Every 3rd consecutive correct answer deals +1 extra cleave hit!'
        },
        {
          id: 'berserk_roar',
          name: 'Berserk Roar',
          icon: '🦁',
          tier: 3,
          type: 'active',
          manaCost: 28,
          cooldown: 4,
          maxRank: 3,
          prereq: 'heavy_cleave',
          desc: 'Empower your next 3 correct answers with guaranteed +1 Eye-Crit hit each!'
        }
      ]
    },
    {
      id: 'iron_pelt',
      name: 'Iron Pelt',
      icon: '🛡️',
      color: '#94A3B8',
      skills: [
        {
          id: 'stone_fur',
          name: 'Stone Fur',
          icon: '🪨',
          tier: 1,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: null,
          desc: '+20 Max HP and +12% block chance per rank.'
        },
        {
          id: 'battle_howl',
          name: 'Battle Howl',
          icon: '📣',
          tier: 2,
          type: 'active',
          manaCost: 18,
          cooldown: 3,
          maxRank: 3,
          prereq: 'stone_fur',
          desc: 'Heal 30 HP (+10/rank) and gain 1 Iron Shield block!'
        },
        {
          id: 'unbreakable',
          name: 'Unbreakable',
          icon: '🏰',
          tier: 3,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'battle_howl',
          desc: 'Once per fight, survive a knock-out blow with 1 HP and +15 HP per extra rank!'
        }
      ]
    },
    {
      id: 'weapon_master',
      name: 'Weapon Master',
      icon: '⚔️',
      color: '#F59E0B',
      skills: [
        {
          id: 'blade_mastery',
          name: 'Blade Mastery',
          icon: '🗡️',
          tier: 1,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: null,
          desc: '+10% Eye-Crit chance per rank with all 8 weapon types.'
        },
        {
          id: 'eye_breaker',
          name: 'Eye-Breaker',
          icon: '🎯',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'blade_mastery',
          desc: '+15% Eye-Crit chance per rank against Bugs and Goma!'
        },
        {
          id: 'golden_spoils',
          name: 'Golden Spoils',
          icon: '🪙',
          tier: 3,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'eye_breaker',
          desc: '+22% Gold drops and higher chance of extra treasure per rank!'
        }
      ]
    }
  ],
  alicia: [
    {
      id: 'tide_magic',
      name: 'Tide Magic',
      icon: '🌊',
      color: '#06B6D4',
      skills: [
        {
          id: 'tidal_surge',
          name: 'Tidal Surge',
          icon: '🌊',
          tier: 1,
          type: 'active',
          manaCost: 16,
          cooldown: 2,
          maxRank: 3,
          prereq: null,
          desc: 'Crash a wave into the monster’s eye for +1 hit (+1 at Rank 3) and heal +10 HP!'
        },
        {
          id: 'ocean_breath',
          name: 'Ocean Breath',
          icon: '🫧',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'tidal_surge',
          desc: '+12% swim speed per rank and restores +4 HP per rank after every Sea Drown win!'
        },
        {
          id: 'abyssal_vortex',
          name: 'Abyssal Vortex',
          icon: '🌀',
          tier: 3,
          type: 'active',
          manaCost: 34,
          cooldown: 4,
          maxRank: 3,
          prereq: 'ocean_breath',
          desc: 'Summon a swirling deep-sea vortex for +3 massive eye hits!'
        }
      ]
    },
    {
      id: 'precision_eye',
      name: 'Precision Eye',
      icon: '🎯',
      color: '#EC4899',
      skills: [
        {
          id: 'guiding_ray',
          name: 'Guiding Ray',
          icon: '🔦',
          tier: 1,
          type: 'active',
          manaCost: 20,
          cooldown: 3,
          maxRank: 3,
          prereq: null,
          desc: 'Lock onto the weak-spot eye: your next 2 correct answers are guaranteed Eye-Crits!'
        },
        {
          id: 'silent_step',
          name: 'Silent Step',
          icon: '💨',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'guiding_ray',
          desc: '+12% dodge chance against monster counter-attacks per rank.'
        },
        {
          id: 'shadow_strike',
          name: 'Shadow Strike',
          icon: '⚡',
          tier: 3,
          type: 'active',
          manaCost: 24,
          cooldown: 3,
          maxRank: 3,
          prereq: 'silent_step',
          desc: 'Blink behind the monster and strike its eye for +2 instant hits!'
        }
      ]
    },
    {
      id: 'moonlit_grace',
      name: 'Moonlit Grace',
      icon: '🌙',
      color: '#FACC15',
      skills: [
        {
          id: 'pearl_shield',
          name: 'Pearl Shield',
          icon: '🦪',
          tier: 1,
          type: 'active',
          manaCost: 18,
          cooldown: 3,
          maxRank: 3,
          prereq: null,
          desc: 'Raise a radiant pearl barrier that absorbs the next 2 mistakes (+1 at Rank 3)!'
        },
        {
          id: 'starlight_fortune',
          name: 'Starlight Fortune',
          icon: '🌟',
          tier: 2,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'pearl_shield',
          desc: '+20% Magic Find per rank for Yellow and Orange Unique drops!'
        },
        {
          id: 'radiant_blessing',
          name: 'Radiant Blessing',
          icon: '👑',
          tier: 3,
          type: 'passive',
          manaCost: 0,
          cooldown: 0,
          maxRank: 3,
          prereq: 'starlight_fortune',
          desc: '+20% bonus XP and +4 bonus Gold on every math puzzle per rank!'
        }
      ]
    }
  ]
};

export function getHeroSkillList(heroId) {
  const branches = SKILL_TREES[heroId] || SKILL_TREES.misty;
  return branches.flatMap(b => b.skills.map(s => Object.assign({}, s, { branchId: b.id, branchName: b.name })));
}

export function getSkillDef(heroId, skillId) {
  return getHeroSkillList(heroId).find(s => s.id === skillId) || null;
}
