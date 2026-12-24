import { COMPANIONS } from './companions.js';
import { MODES, MIX_META, ALL_MODE_IDS, ALL_MODES_META } from './modes.js';
import { GUIDE_TITLE, GUIDE_SUBTITLE, GUIDE_HTML } from './guide.js';
import { createSprintQuestionDeck, buildRoundQuestions } from './generators/index.js';
import { escapeHtml } from '../../shared/dom.js';
import {
  formatBountyCents,
  formatDurationClock,
  getSavingsBountySummary
} from '../../shared/progression.js';

const SHORT_LEGEND_NAMES = {
  '03_amazon': 'Amazon',
  '05_charsi': 'Charsi',
  '08_andariel': 'Andariel',
  '11_duriel': 'Duriel',
  '15_mephisto': 'Mephisto',
  '19_tyrael': 'Tyrael',
  '21_diablo': 'Diablo'
};

function renderSavingsJarSVG(earnedCents, totalCents, idPrefix = 'sanctuary') {
  const ratio = totalCents > 0 ? Math.max(0, Math.min(1, earnedCents / totalCents)) : 0;
  const pct = Math.round(ratio * 100);
  // Interior liquid/gold fill area inside the glass jar: y from 40 (top) to 116 (bottom), height 76
  const maxFillH = 74;
  const fillH = ratio > 0 ? Math.max(10, Math.round(ratio * maxFillH)) : 0;
  const fillY = 116 - fillH;

  // Render gleaming gold coins inside the jar based on fill ratio (0 to 9 coins)
  const coinDefs = [
    { cx: 40, cy: 108, rx: 12, ry: 4.5 },
    { cx: 64, cy: 109, rx: 13, ry: 4.5 },
    { cx: 76, cy: 102, rx: 11, ry: 4.2 },
    { cx: 48, cy: 98, rx: 12, ry: 4.3 },
    { cx: 68, cy: 92, rx: 12, ry: 4.3 },
    { cx: 43, cy: 86, rx: 11.5, ry: 4.2 },
    { cx: 61, cy: 79, rx: 12.5, ry: 4.4 },
    { cx: 47, cy: 70, rx: 11.5, ry: 4.2 },
    { cx: 66, cy: 61, rx: 12, ry: 4.3 }
  ];
  const visibleCoins = ratio === 0 ? 0 : Math.min(coinDefs.length, Math.max(1, Math.ceil(ratio * coinDefs.length)));

  const coinsHTML = coinDefs.slice(0, visibleCoins).map(c => `
    <g>
      <ellipse cx="${c.cx}" cy="${c.cy + 2.4}" rx="${c.rx}" ry="${c.ry}" fill="#B45309" opacity="0.88" />
      <ellipse cx="${c.cx}" cy="${c.cy}" rx="${c.rx}" ry="${c.ry}" fill="url(#jar-coin-${idPrefix})" stroke="#FEF08A" stroke-width="1" />
    </g>
  `).join('');

  const sparklesHTML = ratio > 0 ? `
    <g fill="#FDE047">
      <path d="M16 32 L18.2 37.8 L24 40 L18.2 42.2 L16 48 L13.8 42.2 L8 40 L13.8 37.8 Z" opacity="${ratio >= 0.5 ? '0.95' : '0.65'}" />
      <path d="M100 44 L101.6 48.4 L106 50 L101.6 51.6 L100 56 L98.4 51.6 L94 50 L98.4 48.4 Z" opacity="0.9" />
      ${ratio >= 1 ? '<path d="M98 18 L100.2 23.8 L106 26 L100.2 28.2 L98 34 L95.8 28.2 L90 26 L95.8 23.8 Z" fill="#FBBF24" />' : ''}
    </g>
  ` : '';

  const emptyGuideHTML = ratio === 0 ? `
    <ellipse cx="58" cy="105" rx="22" ry="6" fill="none" stroke="#FDE68A" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.45" />
    <text x="58" y="88" text-anchor="middle" fill="#FDE68A" font-size="11" font-weight="800" opacity="0.72">FILL ME!</text>
  ` : '';

  const label = `Savings jar ${pct}% full: ${formatBountyCents(earnedCents)} earned out of ${formatBountyCents(totalCents)}`;

  return `
    <svg class="savings-jar-svg" viewBox="0 0 116 132" width="104" height="118" role="img" aria-label="${escapeHtml(label)}">
      <defs>
        <clipPath id="jar-clip-${idPrefix}">
          <rect x="26" y="38" width="64" height="80" rx="18" />
        </clipPath>
        <linearGradient id="jar-glass-${idPrefix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFFBEB" stop-opacity="0.28" />
          <stop offset="50%" stop-color="#FDE68A" stop-opacity="0.1" />
          <stop offset="100%" stop-color="#F59E0B" stop-opacity="0.22" />
        </linearGradient>
        <linearGradient id="jar-gold-${idPrefix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE047" />
          <stop offset="55%" stop-color="#F59E0B" />
          <stop offset="100%" stop-color="#B45309" />
        </linearGradient>
        <linearGradient id="jar-coin-${idPrefix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FEF08A" />
          <stop offset="55%" stop-color="#FBBF24" />
          <stop offset="100%" stop-color="#D97706" />
        </linearGradient>
        <linearGradient id="jar-lid-${idPrefix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FDE68A" />
          <stop offset="50%" stop-color="#D97706" />
          <stop offset="100%" stop-color="#92400E" />
        </linearGradient>
      </defs>

      <!-- Soft ground shadow -->
      <ellipse cx="58" cy="124" rx="34" ry="5" fill="#000000" opacity="0.28" />

      <!-- Floating coin dropping into slot -->
      <g opacity="${ratio >= 1 ? '1' : '0.92'}">
        <circle cx="58" cy="11" r="9" fill="url(#jar-coin-${idPrefix})" stroke="#FEF08A" stroke-width="1.5" />
        <text x="58" y="15" text-anchor="middle" fill="#78350F" font-size="11" font-weight="900">$</text>
      </g>

      <!-- Jar lid & neck -->
      <rect x="36" y="22" width="44" height="11" rx="5" fill="url(#jar-lid-${idPrefix})" stroke="#FEF08A" stroke-width="1.4" />
      <rect x="46" y="25.5" width="24" height="3.2" rx="1.6" fill="#451A03" opacity="0.7" />
      <rect x="41" y="33" width="34" height="6" rx="2" fill="#FDE68A" opacity="0.35" />

      <!-- Clipped interior: glowing gold fill + stacked coins -->
      <g clip-path="url(#jar-clip-${idPrefix})">
        <rect x="26" y="38" width="64" height="80" rx="18" fill="#1F0B0A" opacity="0.45" />
        ${fillH > 0 ? `<rect x="24" y="${fillY}" width="68" height="${fillH + 6}" fill="url(#jar-gold-${idPrefix})" opacity="0.42" />` : ''}
        ${coinsHTML}
        ${emptyGuideHTML}
      </g>

      <!-- Jar glass body & shine -->
      <rect x="26" y="38" width="64" height="80" rx="18" fill="url(#jar-glass-${idPrefix})" stroke="#FDE68A" stroke-width="2.4" />
      <path d="M34 48 C31 60, 31 86, 35 104" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.42" />
      <path d="M82 54 C84 64, 84 82, 81 96" fill="none" stroke="#FEF08A" stroke-width="1.6" stroke-linecap="round" opacity="0.32" />

      <!-- Front badge medallion -->
      <circle cx="58" cy="64" r="13.5" fill="#7F1D1D" stroke="#FBBF24" stroke-width="2" />
      <text x="58" y="69" text-anchor="middle" fill="#FEF08A" font-size="14" font-weight="900">$</text>

      ${sparklesHTML}
    </svg>
  `;
}

function renderSavingsBountyPanelHTML(gameSave, gameDef, idPrefix = 'sanctuary') {
  const summary = getSavingsBountySummary(gameSave, gameDef);
  if (!summary.hasBounties) return '';

  const grandModeId = gameDef.grandPrizeModeId || 'mix';
  const grandStat = (gameSave.sprintStats && gameSave.sprintStats[grandModeId]) || { bestTimeMs: 0 };
  const bestMixSec = grandStat.bestTimeMs > 0 ? Math.floor(grandStat.bestTimeMs / 1000) : 0;

  let nextCalloutHTML;
  if (summary.nextCheckpoint) {
    const nextComp = summary.nextCheckpoint.companion;
    const nextTimeStr = formatDurationClock(nextComp.unlockTimeSec);
    const shaveDiff = bestMixSec > nextComp.unlockTimeSec ? bestMixSec - nextComp.unlockTimeSec : 0;
    const shaveLabel = shaveDiff >= 60 ? formatDurationClock(shaveDiff) : `${shaveDiff}s`;
    const shaveSuffix = shaveDiff > 0
      ? ` <span class="savings-shave-hint">(shave <strong>${shaveLabel}</strong> off your ${formatDurationClock(bestMixSec)} best!)</span>`
      : '';
    nextCalloutHTML = `🎯 Next Savings Bonus: <strong>+${formatBountyCents(summary.nextCheckpoint.rewardCents)}</strong> — Finish 100 facts in <strong>≤ ${nextTimeStr}</strong> (${escapeHtml(nextComp.name)})${shaveSuffix}`;
  } else {
    nextCalloutHTML = `👑 Every single Savings Account checkpoint conquered — <strong>${formatBountyCents(summary.totalCents)}</strong> earned!`;
  }

  const remainingPillText = summary.remainingCents > 0
    ? `${formatBountyCents(summary.remainingCents)} left to win`
    : '🎉 All $10.00 Earned!';

  const stepsHTML = summary.checkpoints.map(cp => {
    const isNext = Boolean(summary.nextCheckpoint && summary.nextCheckpoint.companion.id === cp.companion.id);
    const stateClass = cp.unlocked ? 'earned' : (isNext ? 'is-next' : 'upcoming');
    const statusIcon = cp.unlocked ? '✅' : (isNext ? '🎯' : '🪙');
    const shortName = SHORT_LEGEND_NAMES[cp.companion.id] || cp.companion.name;
    const timeLabel = formatDurationClock(cp.companion.unlockTimeSec);
    const titleText = cp.unlocked
      ? `${shortName} (≤ ${timeLabel}): ${formatBountyCents(cp.rewardCents)} earned!`
      : `Finish 100 facts in ≤ ${timeLabel} (${shortName}) to earn ${formatBountyCents(cp.rewardCents)}`;

    return `
      <div class="savings-step ${stateClass}" title="${escapeHtml(titleText)}">
        <div class="savings-step-top">
          <span class="savings-step-icon">${statusIcon}</span>
          <span class="savings-step-amount">+${formatBountyCents(cp.rewardCents)}</span>
        </div>
        <div class="savings-step-time">≤ ${timeLabel}</div>
        <div class="savings-step-name">${escapeHtml(shortName)}</div>
        <div class="savings-step-running">Total ${formatBountyCents(cp.cumulativeCents)}</div>
      </div>
    `;
  }).join('');

  return `
    <section class="savings-bounty-panel" aria-label="Savings Account Treasure Jar and Money Checkpoints">
      <div class="savings-bounty-top">
        <div class="savings-jar-wrap">
          ${renderSavingsJarSVG(summary.earnedCents, summary.totalCents, idPrefix)}
        </div>
        <div class="savings-summary-col">
          <div class="savings-kicker">🏦 SAVINGS ACCOUNT TREASURE JAR (${summary.earnedCount}/${summary.totalCount} CHECKPOINTS)</div>
          <div class="savings-balance-row">
            <span class="savings-earned-amount">${formatBountyCents(summary.earnedCents)}</span>
            <span class="savings-total-cap">of ${formatBountyCents(summary.totalCents)} earned</span>
            <span class="savings-remaining-pill ${summary.remainingCents === 0 ? 'complete' : ''}">${remainingPillText}</span>
          </div>
          <div class="savings-meter-track" role="progressbar" aria-valuenow="${summary.progressPct}" aria-valuemin="0" aria-valuemax="100">
            <div class="savings-meter-fill" style="width:${summary.progressPct}%"></div>
          </div>
          <p class="savings-next-callout">${nextCalloutHTML}</p>
        </div>
        <button type="button" class="primary-action-btn savings-bounty-cta" data-action="start-round" data-mode-id="${escapeHtml(grandModeId)}">⚔️ Race 100 Facts →</button>
      </div>
      <div class="savings-roadmap" aria-label="Seven Savings Checkpoints totaling $10.00">
        ${stepsHTML}
      </div>
    </section>
  `;
}

export const ADDITION_SUBTRACTION_FACTS_GAME = {
  id: 'addition-subtraction-facts',
  title: 'Addition & Subtraction Facts',
  gradeId: 'grade1',
  assignedProfileId: 'grade1',
  gradeLabel: '1st Grade',
  theme: 'sanctuary',
  gameType: 'timed-sprint',
  sprintStyle: 'race-to-target',
  defaultPace: 'brisk',
  enableReadAloud: false,
  cardDescription: 'Race the stopwatch across 100 addition & subtraction facts within 20! Unlock your first Diablo II legend on clear #1, climb the speed ladder from 18:00 down to 4:30, and earn up to $10.00 in savings bonuses!',
  starterId: '01_deckard_cain',
  grandPrizeId: '21_diablo',
  grandPrizeModeId: 'mix',
  milestoneModeId: 'mix',
  grandPrizeGoalFacts: 100,
  grandPrizeDurationSec: 600,
  grandPrizeMaxTimeSec: 270,
  companions: COMPANIONS,
  companionNoun: 'Legend',
  companionNounPlural: 'Legends',
  companionNounPluralLower: 'legends',
  companionEmoji: '⚔️',
  unlockHeading: 'A Horadric Portal Opens!',
  unlockPodEmoji: '💎',
  groupLabel: 'Faction',
  sanctuaryTabLabel: '⚔️ Sanctuary Gallery',
  sanctuaryTitle: '⚔️ Sanctuary Heroes &amp; Monsters Gallery',
  sanctuarySubtitle: 'Finish the <strong>100-Fact Timed Challenge</strong> to unlock your first legend, then climb the progressive speed ladder from <strong>18:00 down to 4:30</strong> to summon all 21 Diablo II legends and fill your <strong>$10.00 Savings Jar</strong>!',
  sanctuaryFilters: ['All', 'Unlocked', 'Horadrim & Allies', 'Heroes', 'Monsters', 'Act Bosses', 'Prime Evils'],
  guideTabLabel: '📜 Horadric Scroll',
  guideTitle: GUIDE_TITLE,
  guideSubtitle: GUIDE_SUBTITLE,
  guideHTML: GUIDE_HTML,
  mixBonusLabel: '⚔️ New Sanctuary Speed Milestone Bonus',
  victoryBannerText: 'Lord of Terror Conquered — Sanctuary Champion!',
  confettiSymbols: ['⚔️', '🔥', '💎', '⭐', '👑'],
  modes: MODES,
  mixMeta: MIX_META,
  allModeIds: ALL_MODE_IDS,
  allModesMeta: ALL_MODES_META,
  renderPlayOverviewHTML: (gameSave, gameDef) => renderSavingsBountyPanelHTML(gameSave, gameDef, 'play'),
  renderSanctuaryOverviewHTML: (gameSave, gameDef) => renderSavingsBountyPanelHTML(gameSave, gameDef, 'sanctuary'),
  createSprintQuestionDeck,
  buildRoundQuestions
};
