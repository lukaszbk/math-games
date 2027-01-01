import { AUTHOR_CREDIT, GAME_ID, GAME_TITLE, HEROES } from './config.js';

export const SUPER_MEOW_TRAINING_2_GAME = {
  id: GAME_ID,
  title: GAME_TITLE,
  gradeId: 'super_special',
  assignedProfileId: 'super_special',
  gradeLabel: '3rd Grade • Diablo II Isometric RPG',
  authorCredit: AUTHOR_CREDIT,
  theme: 'super-meow-2',
  gameType: 'custom-world',
  isSecretDeviceGame: true,
  isSecretComboGame: true,
  companionEmoji: '⚔️',
  companionNoun: 'Hero Cat',
  companionNounPlural: 'Hero Cats',
  companionNounPluralLower: 'hero cats',
  starterId: 'misty',
  cardDescription: 'Explore 5 huge isometric lands (Hero Fail, Grave Yard Dig, Blood Spike, Ghost Hant, & Alicia-only Sea Drown!) as Misty, Fang, or Alicia. Hunt 10 unlabelled Gold Drones, collect 8 weapon types & 1-of-1 Orange Uniques, upgrade Diablo II skill trees, trade at the Barn, and defeat Goma the 100-shot Queen Monster!',
  companions: HEROES.map((h, idx) => ({
    id: h.id,
    orderNum: idx + 1,
    name: h.name,
    tribe: `${h.colorLabel} • ${h.archetype}`,
    image: h.avatar,
    bio: h.tagline,
    quotes: [h.tagline]
  })),
  allModeIds: [],
  allModesMeta: []
};
