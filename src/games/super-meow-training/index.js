import { AUTHOR_CREDIT, CAT_PROFILES, GAME_ID, GAME_TITLE } from './config.js';

export const SUPER_MEOW_TRAINING_GAME = {
  id: GAME_ID,
  title: GAME_TITLE,
  gradeId: 'super_special',
  assignedProfileId: 'super_special',
  gradeLabel: '1st & 3rd Grade • Super Special',
  authorCredit: AUTHOR_CREDIT,
  theme: 'super-meow',
  gameType: 'custom-world',
  isSecretDeviceGame: true,
  companionEmoji: '🐱',
  companionNoun: 'Hero Cat',
  companionNounPlural: 'Hero Cats',
  companionNounPluralLower: 'hero cats',
  starterId: 'misty',
  cardDescription: 'Pick Misty, Fang, or Alicia! Step into the Barn’s Blood Circle (1st Grade 4:30 test) or Fire Circle (3rd Grade 4:00 test) to win realistic cat pictures & epic abilities (Silk Song, Scare of the Wind, Mirror Force), then Join War and conquer the Queen Monster’s long obstacle palace!',
  companions: CAT_PROFILES.map((c, idx) => ({
    id: c.id,
    orderNum: idx + 1,
    name: c.name,
    tribe: c.colorLabel,
    image: c.avatar,
    bio: c.tagline,
    quotes: [c.tagline]
  })),
  allModeIds: [],
  allModesMeta: []
};
