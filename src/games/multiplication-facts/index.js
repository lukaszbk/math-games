import { COMPANIONS } from './companions.js';
import { MODES, MIX_META, ALL_MODE_IDS, ALL_MODES_META } from './modes.js';
import { GUIDE_TITLE, GUIDE_SUBTITLE, GUIDE_HTML } from './guide.js';
import { createSprintQuestionDeck, buildRoundQuestions } from './generators/index.js';
import { escapeHtml } from '../../shared/dom.js';
import {
  formatSprintTimeMs,
  getNextSprintMilestone,
  getSprintMilestones,
  getUnlockedCompanions,
  isCompanionUnlocked
} from '../../shared/progression.js';

function renderSanctuaryOverviewHTML(gameSave, gameDef) {
  const milestones = getSprintMilestones(gameDef);
  const nextMilestone = getNextSprintMilestone(gameSave, gameDef);
  const unlockedCount = getUnlockedCompanions(gameSave, gameDef).length;
  const totalCount = (gameDef.companions || []).length;
  const grandModeId = gameDef.grandPrizeModeId || 'mix';
  const grandStat = (gameSave.sprintStats && gameSave.sprintStats[grandModeId]) || { bestScore: 0, bestHundredMs: 0 };
  const bestHundredMs = grandStat.bestHundredMs || 0;
  const bestScore = grandStat.bestScore || 0;

  const fastestMilestone = milestones[milestones.length - 1] || null;
  const fastestLabel = fastestMilestone ? fastestMilestone.milestoneLabel : '2:00';

  let statusLine;
  if (!nextMilestone) {
    statusLine = `🌌 <strong>Ultimate ${escapeHtml(fastestLabel)} StarClan Grandmaster!</strong> All ${totalCount} rewards unlocked (Best 100-Fact Time: <strong>${bestHundredMs > 0 ? formatSprintTimeMs(bestHundredMs) : `≤ ${escapeHtml(fastestLabel)}`}</strong>)!`;
  } else if (bestHundredMs > 0) {
    const diffSec = Math.max(0.1, (bestHundredMs - nextMilestone.milestoneSec * 1000) / 1000).toFixed(1);
    statusLine = `⏱️ Best 100-Fact Time: <strong>${formatSprintTimeMs(bestHundredMs)}</strong> • Next Milestone: <strong>≤ ${escapeHtml(nextMilestone.milestoneLabel)}</strong> (${escapeHtml(nextMilestone.name)} — shave <strong>${diffSec}s</strong>!)`;
  } else {
    statusLine = `🏆 Best Run: <strong>${bestScore} / 100</strong> facts • Hit 100 in <strong>≤ 5:00</strong> to awaken King Darkstalker, then unlock Diablo II (4:55→3:30) &amp; Warrior Cats (3:25→2:00) rewards every 5 seconds!`;
  }

  const renderPill = (m) => {
    const isUnl = isCompanionUnlocked(gameSave, m.id);
    const isNext = nextMilestone && nextMilestone.id === m.id;
    const isWarrior = m.milestoneTier === 'warrior';
    const isStarClan = Boolean(m.isUltimateChampion || m.milestoneTier === 'starclan');
    const classes = ['ladder-pill'];
    if (isUnl) classes.push('unlocked');
    if (isNext) classes.push('is-next');
    if (m.isGoalChampion) classes.push('is-goal');
    if (m.isMythicChampion) classes.push('is-mythic');
    if (isWarrior) classes.push('is-warrior');
    if (isStarClan) classes.push('is-starclan');
    const prefix = isUnl
      ? '✓ '
      : (m.isGoalChampion
        ? '✨ '
        : (m.isMythicChampion
          ? '🔥 '
          : (isStarClan ? '🌌 ' : (isWarrior ? '🐾 ' : ''))));
    const titleText = isUnl
      ? `${m.milestoneLabel} — ${m.name} (Unlocked)`
      : `Finish 100 facts in ≤ ${m.milestoneLabel} to unlock ${m.name}`;
    return `<span class="${classes.join(' ')}" title="${escapeHtml(titleText)}">${prefix}${escapeHtml(m.milestoneLabel)}</span>`;
  };

  const sanctuaryMilestones = milestones.filter(m => m.milestoneSec >= 210);
  const warriorMilestones = milestones.filter(m => m.milestoneSec < 210);
  const sanctuaryPillsHTML = sanctuaryMilestones.map(renderPill).join('');
  const warriorPillsHTML = warriorMilestones.map(renderPill).join('');

  return `
    <div class="speed-ladder-panel">
      <div class="speed-ladder-header">
        <div>
          <div class="speed-ladder-kicker">⚔️ SANCTUARY &amp; 🐾 WARRIOR CATS 100-FACT SPEED LADDER (${unlockedCount}/${totalCount} UNLOCKED)</div>
          <p class="speed-ladder-status">${statusLine}</p>
        </div>
        <button type="button" class="primary-action-btn speed-ladder-cta" data-action="start-round" data-mode-id="${escapeHtml(grandModeId)}">⚡ Run Gauntlet →</button>
      </div>
      <div class="speed-ladder-tier-label">⚔️ Sanctuary Ladder (5:00 → 3:30)</div>
      <div class="speed-ladder-pills" aria-label="100-Fact Speed Milestones from 5:00 down to 3:30">
        ${sanctuaryPillsHTML}
      </div>
      ${warriorMilestones.length > 0 ? `
        <div class="speed-ladder-tier-label is-warrior">🐾 Warrior Cats Clans (3:25 → 2:00)</div>
        <div class="speed-ladder-pills" aria-label="100-Fact Speed Milestones from 3:25 down to 2:00">
          ${warriorPillsHTML}
        </div>
      ` : ''}
    </div>
  `;
}

export const MULTIPLICATION_FACTS_GAME = {
  id: 'multiplication-facts',
  title: 'Multiplication Facts',
  gradeId: 'grade3',
  assignedProfileId: 'grade3',
  gradeLabel: '3rd Grade',
  theme: 'sky',
  gameType: 'timed-sprint',
  defaultPace: 'brisk',
  enableReadAloud: false,
  cardDescription: 'Race to finish 100 multiplication facts (1×1 to 12×12) in under 4 minutes! Awaken King Darkstalker at 5:00, unlock 18 Diablo II heroes & monsters (4:55→3:30), then unlock 18 Warrior Cats Clan legends every 5 seconds from 3:25 all the way down to 2:00!',
  starterId: 'moonwatcher_coach',
  grandPrizeId: 'colossal_darkstalker',
  grandPrizeModeId: 'mix',
  grandPrizeGoalFacts: 100,
  grandPrizeDurationSec: 300,
  goalDurationSec: 240,
  goalChampionId: 'd2_tyrael',
  mythicChampionId: 'd2_diablo',
  ultimateChampionId: 'wc_firestar',
  ultimateDurationSec: 120,
  stopAtGoalFacts: true,
  companions: COMPANIONS,
  companionNoun: 'Champion',
  companionNounPlural: 'Rewards',
  companionNounPluralLower: 'rewards',
  companionEmoji: '⚔️',
  unlockHeading: 'King Darkstalker Awakens!',
  unlockPodEmoji: '📜',
  groupLabel: 'Faction',
  sanctuaryTabLabel: '⚔️ Rewards',
  sanctuaryTitle: '⚔️ Sanctuary, 🐾 Warrior Cats &amp; Dragon Rewards',
  sanctuarySubtitle: 'Solve <strong>100 multiplication facts</strong> in <strong>5:00</strong> to awaken King Darkstalker, unlock <strong>18 Diablo II rewards</strong> (4:55 → 3:30), then unlock <strong>18 Warrior Cats heroes</strong> every 5 seconds from <strong>Tawnypelt (3:25)</strong> all the way to <strong>Firestar (2:00)</strong>!',
  milestonesSubhead: '⚔️ Sanctuary (4:55 → 3:30), 🐾 Warrior Cats (3:25 → 2:00) &amp; Study Coach',
  sanctuaryFilters: [
    'All',
    'Unlocked',
    'Sanctuary Monsters',
    'Sanctuary Heroes',
    'High Heavens',
    'Mythic Bosses',
    'ThunderClan',
    'ShadowClan',
    'RiverClan',
    'WindClan',
    'StarClan',
    'NightWing',
    'IceWing'
  ],
  guideTabLabel: '📜 Speed Scroll',
  guideTitle: GUIDE_TITLE,
  guideSubtitle: GUIDE_SUBTITLE,
  guideHTML: GUIDE_HTML,
  mixBonusLabel: '⚡ Under-4:00 100-Fact Champion Bonus',
  modes: MODES,
  mixMeta: MIX_META,
  allModeIds: ALL_MODE_IDS,
  allModesMeta: ALL_MODES_META,
  renderSanctuaryOverviewHTML,
  createSprintQuestionDeck,
  buildRoundQuestions
};
