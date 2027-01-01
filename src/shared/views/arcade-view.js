import { escapeHtml } from '../dom.js';
import {
  getActiveProfile,
  getGameSave,
  getVisibleProfiles,
  isGamePackEnabled,
  loadDeviceSettings
} from '../storage.js';
import { formatDurationClock, formatSprintTimeMs, getActiveBuddy, getSprintMilestones, getUnlockedCompanions, isCompanionUnlocked } from '../progression.js';
import { getSuperMeowSummary, loadSuperMeowSave } from '../../games/super-meow-training/state.js';
import { getCatProfileById } from '../../games/super-meow-training/config.js';
import { getSuperMeow2Summary, loadSuperMeow2Save } from '../../games/super-meow-training-2/state.js';
import { getHeroById } from '../../games/super-meow-training-2/config.js';

export function renderArcadeView({
  container,
  familyState,
  games,
  deviceSettings = null,
  superSpecialEnabled = false,
  superMeow2Enabled = false,
  secretToastMsg = ''
}) {
  if (!container) return;
  const visibleProfiles = getVisibleProfiles(familyState, superSpecialEnabled);
  const activeProfile = getActiveProfile(familyState, superSpecialEnabled);
  const effectiveDeviceSettings = deviceSettings || loadDeviceSettings(games);
  const profileOwnedGames = games.filter(g => g.assignedProfileId === activeProfile.id);
  const assignedGames = profileOwnedGames.filter(g => {
    if (g.isSecretComboGame) return Boolean(superSpecialEnabled && superMeow2Enabled);
    if (g.isSecretDeviceGame) return Boolean(superSpecialEnabled);
    return isGamePackEnabled(effectiveDeviceSettings, g.id);
  });

  const renderGameCard = (game) => {
    if (game.gameType === 'custom-world' && game.id === 'super-meow-training-2') {
      const sm2Save = loadSuperMeow2Save();
      const summary = getSuperMeow2Summary(sm2Save);
      const selectedHero = getHeroById(summary.selectedHeroId);
      return `
        <button
          type="button"
          class="arcade-game-card featured super-meow-2-arcade-card"
          data-card-theme="super-meow-2"
          data-action="open-game"
          data-game-id="${escapeHtml(game.id)}"
        >
          <div class="arcade-game-top">
            <div class="arcade-buddy-thumb">
              <img src="${escapeHtml(selectedHero.avatar)}" alt="${escapeHtml(selectedHero.name)}" />
            </div>
            <div class="arcade-game-title-wrap">
              <div class="arcade-game-badges">
                <span class="tribe-pill super-special-pill">${escapeHtml(game.gradeLabel)}</span>
                ${game.authorCredit ? `<span class="author-credit-pill">✨ ${escapeHtml(game.authorCredit)}</span>` : ''}
              </div>
              <h3>${escapeHtml(game.title)}</h3>
              <p>⚔️ Hero: ${escapeHtml(selectedHero.name)} (${escapeHtml(selectedHero.colorLabel)} • ${escapeHtml(selectedHero.archetype)})</p>
            </div>
          </div>
          <p class="arcade-game-desc">${escapeHtml(game.cardDescription)}</p>
          <div class="arcade-game-stats">
            <span>⭐ Lv.${summary.heroLevel} • 🪙 ${summary.gold} Gold</span>
            <span>🏆 Gold Drones: ${summary.goldDronesKilled} / 10</span>
            <span>👑 Goma Wins: ${summary.gomaVictories}</span>
          </div>
          <div class="arcade-play-cta">
            <span>Enter the Barn &amp; Hunt</span>
            <span>Play →</span>
          </div>
        </button>
      `;
    }

    if (game.gameType === 'custom-world' && game.id === 'super-meow-training') {
      const meowSave = loadSuperMeowSave();
      const summary = getSuperMeowSummary(meowSave);
      const selectedCat = getCatProfileById(summary.selectedCatId);
      return `
        <button
          type="button"
          class="arcade-game-card featured super-meow-arcade-card"
          data-card-theme="super-meow"
          data-action="open-game"
          data-game-id="${escapeHtml(game.id)}"
        >
          <div class="arcade-game-top">
            <div class="arcade-buddy-thumb">
              <img src="${escapeHtml(selectedCat.avatar)}" alt="${escapeHtml(selectedCat.name)}" />
            </div>
            <div class="arcade-game-title-wrap">
              <div class="arcade-game-badges">
                <span class="tribe-pill super-special-pill">${escapeHtml(game.gradeLabel)}</span>
                ${game.authorCredit ? `<span class="author-credit-pill">✨ ${escapeHtml(game.authorCredit)}</span>` : ''}
              </div>
              <h3>${escapeHtml(game.title)}</h3>
              <p>🐱 Hero Cat: ${escapeHtml(selectedCat.name)} (${escapeHtml(selectedCat.colorLabel)}) • Misty, Fang &amp; Alicia</p>
            </div>
          </div>
          <p class="arcade-game-desc">${escapeHtml(game.cardDescription)}</p>
          <div class="arcade-game-stats">
            <span>⚡ Abilities: ${summary.abilitiesCount} / 3</span>
            <span>📸 Realistic Photos: ${summary.realisticUnlocked ? 'Unlocked! ✨' : '1st Grade Goal (65)'}</span>
            <span>👑 Queen Wins: ${summary.totalQueenWins}</span>
          </div>
          <div class="arcade-play-cta">
            <span>Enter the Barn &amp; Join War</span>
            <span>Play →</span>
          </div>
        </button>
      `;
    }

    const save = getGameSave(familyState, activeProfile.id, game);
    const buddy = getActiveBuddy(save, game);
    const isTimedSprint = game.gameType === 'timed-sprint';
    const unlockedCount = getUnlockedCompanions(save, game).length;
    const totalCompanions = game.companions.length;

    let statsHTML = '';
    if (isTimedSprint && game.sprintStyle === 'race-to-target') {
      const grandModeId = game.grandPrizeModeId || 'mix';
      const bestTimeMs = (save.sprintStats && save.sprintStats[grandModeId] && save.sprintStats[grandModeId].bestTimeMs) || 0;
      const bestStr = bestTimeMs > 0 ? formatDurationClock(Math.floor(bestTimeMs / 1000)) : '—';
      statsHTML = `
        <span>⏱️ Best 100: ${bestStr}</span>
        <span>${game.companionEmoji} ${unlockedCount} / ${totalCompanions} ${escapeHtml(game.companionNounPlural)}</span>
        <span>🎯 ${save.totalSolved} Solved</span>
      `;
    } else if (isTimedSprint) {
      const grandModeId = game.grandPrizeModeId || 'mix';
      const grandGoal = game.grandPrizeGoalFacts || 100;
      const grandStat = (save.sprintStats && save.sprintStats[grandModeId]) || { bestScore: 0, bestHundredMs: 0 };
      const best5m = grandStat.bestScore || 0;
      const bestHundredMs = grandStat.bestHundredMs || 0;
      const hasMultiMilestones = getSprintMilestones(game).length > 1;
      if (hasMultiMilestones) {
        const bestText = bestHundredMs > 0
          ? `⏱️ Best 100: ${formatSprintTimeMs(bestHundredMs)}`
          : `🏆 Best: ${best5m}/${grandGoal}`;
        statsHTML = `
          <span>${bestText}</span>
          <span>${game.companionEmoji} ${unlockedCount} / ${totalCompanions} ${escapeHtml(game.companionNounPlural)}</span>
          <span>🎯 ${save.totalSolved} Solved</span>
        `;
      } else {
        const prizeUnlocked = game.grandPrizeId ? isCompanionUnlocked(save, game.grandPrizeId) : false;
        statsHTML = `
          <span>🏆 Best 5m: ${best5m}/${grandGoal}</span>
          <span>${game.companionEmoji} ${prizeUnlocked ? 'Darkstalker Awakened!' : 'Grand Prize Locked'}</span>
          <span>🎯 ${save.totalSolved} Solved</span>
        `;
      }
    } else {
      statsHTML = `
        <span>⭐ ${save.stars} Stars</span>
        <span>${game.companionEmoji} ${unlockedCount} / ${totalCompanions} ${escapeHtml(game.companionNounPlural)}</span>
        <span>🎯 ${save.totalSolved} Solved</span>
      `;
    }

    return `
      <button
        type="button"
        class="arcade-game-card featured"
        data-card-theme="${escapeHtml(game.theme)}"
        data-action="open-game"
        data-game-id="${escapeHtml(game.id)}"
      >
        <div class="arcade-game-top">
          <div class="arcade-buddy-thumb">
            <img src="${escapeHtml(buddy.image)}" alt="${escapeHtml(buddy.name)}" />
          </div>
          <div class="arcade-game-title-wrap">
            <div class="arcade-game-badges">
              <span class="tribe-pill">${escapeHtml(game.gradeLabel)}</span>
              ${game.authorCredit ? `<span class="author-credit-pill">✨ ${escapeHtml(game.authorCredit)}</span>` : ''}
            </div>
            <h3>${escapeHtml(game.title)}</h3>
            <p>${game.companionEmoji} Buddy: ${escapeHtml(buddy.name)}</p>
          </div>
        </div>
        <p class="arcade-game-desc">${escapeHtml(game.cardDescription)}</p>
        <div class="arcade-game-stats">
          ${statsHTML}
        </div>
        <div class="arcade-play-cta">
          <span>Open ${escapeHtml(game.title)}</span>
          <span>Play →</span>
        </div>
      </button>
    `;
  };

  const isSuperSpecialShelf = activeProfile.id === 'super_special';
  const shelfHeading = isSuperSpecialShelf
    ? `<span>✨ Super Special</span><span class="shelf-badge super-special-badge">Secret Device World</span>`
    : `<span>${escapeHtml(activeProfile.avatar)} ${escapeHtml(activeProfile.name)}’s Math Quest</span><span class="shelf-badge">Picked for You</span>`;

  container.innerHTML = `
    ${secretToastMsg ? `<div id="secret-device-toast" class="secret-device-toast" role="status">${escapeHtml(secretToastMsg)}</div>` : ''}
    <header class="arcade-topbar">
      <div class="arcade-brand">
        <button type="button" class="arcade-logo-badge" style="cursor:default;" data-action="arcade-logo-secret-tap" aria-label="Family Math Arcade">🎓</button>
        <div>
          <h1>Family Math Arcade</h1>
          <p>Choose your profile and jump into your math adventure!</p>
        </div>
      </div>
      <div class="arcade-right-controls">
        <div class="profile-switcher" role="group" aria-label="Kid Profiles">
          ${visibleProfiles.map(p => `
            <button
              type="button"
              class="profile-pill ${p.id === activeProfile.id ? 'active' : ''} ${p.isSecret ? 'secret-profile-pill' : ''}"
              data-action="select-profile"
              data-profile-id="${escapeHtml(p.id)}"
            >
              <span>${escapeHtml(p.avatar)}</span>
              <span>${escapeHtml(p.name)}</span>
            </button>
          `).join('')}
        </div>
        <button type="button" class="icon-pill-btn" data-action="toggle-sound">
          ${familyState.soundOn ? '🔊 Sound On' : '🔇 Muted'}
        </button>
        <button type="button" class="icon-pill-btn" data-action="open-arcade-parents">
          🔒 Parents
        </button>
      </div>
    </header>

    <section class="arcade-shelf">
      <div class="arcade-shelf-header">
        <h2 class="arcade-shelf-title">
          ${shelfHeading}
        </h2>
      </div>
      ${assignedGames.length > 0 ? `
        <div class="arcade-games-grid">
          ${assignedGames.map(renderGameCard).join('')}
        </div>
      ` : `
        <div class="arcade-empty-card">
          <div class="arcade-empty-icon" aria-hidden="true">📵</div>
          <h3>No game packs enabled on this device</h3>
          <p>Game packs for <strong>${escapeHtml(activeProfile.name)}</strong> are currently turned off on this device. A parent can re-enable them anytime in Parent Settings.</p>
          <button type="button" class="secondary-action-btn" data-action="open-arcade-parents">🔒 Open Parent Settings</button>
        </div>
      `}
    </section>
  `;
}
