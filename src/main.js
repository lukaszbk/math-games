import { GAMES, getGameById, getVisibleGames } from './games/registry.js';
import { SFX, setSoundEnabled } from './shared/audio.js';
import { resolveStudyBuddyId } from './shared/progression.js';
import {
  SUPER_SPECIAL_PROFILE,
  createSecretComboTracker,
  createSecretTapTracker,
  getActiveProfile,
  getGameSave,
  isGamePackEnabled,
  isSuperMeow2DeviceEnabled,
  isSuperSpecialDeviceEnabled,
  loadDeviceSettings,
  loadFamilyState,
  saveDeviceSettings,
  saveFamilyState,
  setSuperMeow2DeviceEnabled,
  setSuperSpecialDeviceEnabled
} from './shared/storage.js';
import { renderArcadeView } from './shared/views/arcade-view.js?v=19';
import { renderGameHubShell } from './shared/views/game-hub-view.js?v=19';
import { createArenaController } from './shared/views/arena-view.js?v=19';
import { createParentsController } from './shared/views/parents-view.js?v=19';
import { createSuperMeowController } from './games/super-meow-training/controller.js?v=19';
import { createSuperMeow2Controller } from './games/super-meow-training-2/controller.js?v=19';

let familyState = loadFamilyState(GAMES);
let deviceSettings = loadDeviceSettings(GAMES);
let superSpecialEnabled = isSuperSpecialDeviceEnabled();
let superMeow2Enabled = isSuperMeow2DeviceEnabled();
const secretTapTracker = createSecretTapTracker({ requiredTaps: 7, windowMs: 4000 });
const secretComboTracker = createSecretComboTracker({ windowMs: 10000 });
let secretToastMsg = '';
let secretToastTimer = null;

setSoundEnabled(familyState.soundOn);

let currentGameId = GAMES[0].id;
let currentTab = 'play';
let activeSanctuaryFilter = 'All';

const shellEl = document.getElementById('shell-main');
const superMeowEl = document.getElementById('super-meow-screen');
const superMeow2El = document.getElementById('super-meow-2-screen');
const arenaEl = document.getElementById('arena-screen');
const confettiLayerEl = document.getElementById('confetti-layer');
const modalResultsEl = document.getElementById('modal-results');
const modalUnlockEl = document.getElementById('modal-unlock');
const modalDetailEl = document.getElementById('modal-dragon-detail');

function persistFamily() {
  // Never leak the device-only secret profile selection into shared family saves
  const prevActive = familyState.activeProfileId;
  if (prevActive === SUPER_SPECIAL_PROFILE.id) {
    familyState.activeProfileId = 'grade3';
  }
  saveFamilyState(familyState);
  familyState.activeProfileId = prevActive;
}

function persistDeviceSettings() {
  saveDeviceSettings(deviceSettings);
}

function showSecretToast(msg) {
  if (secretToastTimer) clearTimeout(secretToastTimer);
  secretToastMsg = msg;
  secretToastTimer = setTimeout(() => {
    secretToastMsg = '';
    secretToastTimer = null;
    const toastEl = document.getElementById('secret-device-toast');
    if (toastEl) toastEl.remove();
  }, 3200);
}

function isGameAvailableForProfile(game, profile) {
  if (!game || !profile || game.assignedProfileId !== profile.id) return false;
  if (game.isSecretComboGame) return Boolean(superSpecialEnabled && superMeow2Enabled);
  if (game.isSecretDeviceGame) return Boolean(superSpecialEnabled);
  return isGamePackEnabled(deviceSettings, game.id);
}

function handleSecretComboToken(token) {
  const route = parseRoute(window.location.hash);
  if (route.screen !== 'arcade') return false;
  if ((arenaController && arenaController.isActive()) || (superMeowController && superMeowController.isActive()) || (superMeow2Controller && superMeow2Controller.isActive())) {
    return false;
  }
  if (secretComboTracker.tap(token)) {
    superMeow2Enabled = !superMeow2Enabled;
    setSuperMeow2DeviceEnabled(superMeow2Enabled);
    if (superMeow2Enabled) {
      superSpecialEnabled = true;
      setSuperSpecialDeviceEnabled(true);
      familyState.activeProfileId = SUPER_SPECIAL_PROFILE.id;
      secretTapTracker.reset();
      SFX.hatchFanfare();
      showSecretToast('⚔️ SUPER MEOW TRIANING 2 unlocked in Super Special!');
    } else {
      SFX.tap();
      showSecretToast('🔒 SUPER MEOW TRIANING 2 hidden on this device.');
    }
    renderCurrentView();
    return true;
  }
  return false;
}

const VALID_GAME_TABS = new Set(['play', 'sanctuary', 'guide', 'parents']);

function parseRoute(hashStr) {
  const clean = String(hashStr || '').replace(/^#/, '');
  if (!clean || clean === '/') {
    return { screen: 'arcade' };
  }
  if (clean === '/parents') {
    return { screen: 'arcade-parents' };
  }
  const gameTabMatch = clean.match(/^\/game\/([^/]+)(?:\/([^/]+))?$/);
  if (gameTabMatch) {
    const g = getGameById(gameTabMatch[1]);
    if (!g) return { screen: 'arcade' };
    const tab = gameTabMatch[2] && VALID_GAME_TABS.has(gameTabMatch[2]) ? gameTabMatch[2] : 'play';
    return { screen: 'game', gameId: g.id, tab };
  }
  return { screen: 'arcade' };
}

function navigateHash(hash) {
  if (window.location.hash === hash) {
    renderRoute();
  } else {
    window.location.hash = hash;
  }
}

function getActiveContext() {
  const profile = getActiveProfile(familyState, false);
  const owned = GAMES.find(g => isGameAvailableForProfile(g, profile))
    || GAMES.find(g => g.assignedProfileId === profile.id)
    || GAMES[0];
  const candidate = getGameById(currentGameId);
  const gameDef = (candidate && !candidate.isSecretDeviceGame && isGameAvailableForProfile(candidate, profile))
    ? candidate
    : owned;
  const gameSave = getGameSave(familyState, profile.id, gameDef);
  return { familyState, profile, gameDef, gameSave };
}

let arenaController = null;
let parentsController = null;
let superMeowController = null;
let superMeow2Controller = null;

function renderCurrentView() {
  const route = parseRoute(window.location.hash);

  if (route.screen === 'game' && route.gameId === 'super-meow-training-2') {
    if (!superSpecialEnabled || !superMeow2Enabled) {
      if (superMeow2Controller && superMeow2Controller.isActive()) superMeow2Controller.close();
      shellEl.classList.remove('hidden');
      window.history.replaceState(null, '', '#/');
      renderArcadeView({
        container: shellEl,
        familyState,
        games: getVisibleGames(superSpecialEnabled, false),
        deviceSettings,
        superSpecialEnabled,
        superMeow2Enabled: false,
        secretToastMsg
      });
      return;
    }
    if (superMeowController && superMeowController.isActive()) superMeowController.close();
    shellEl.classList.add('hidden');
    document.title = 'SUPER MEOW TRIANING 2';
    if (superMeow2Controller && !superMeow2Controller.isActive()) {
      superMeow2Controller.open();
    }
    return;
  }

  if (superMeow2Controller && superMeow2Controller.isActive()) {
    superMeow2Controller.close();
  }

  if (route.screen === 'game' && route.gameId === 'super-meow-training') {
    if (!superSpecialEnabled) {
      if (superMeowController && superMeowController.isActive()) superMeowController.close();
      shellEl.classList.remove('hidden');
      window.history.replaceState(null, '', '#/');
      renderArcadeView({
        container: shellEl,
        familyState,
        games: getVisibleGames(false, false),
        deviceSettings,
        superSpecialEnabled: false,
        superMeow2Enabled: false,
        secretToastMsg
      });
      return;
    }
    shellEl.classList.add('hidden');
    document.title = 'SUPER MEOW TRIANING!!!!!!!!!!!!!!';
    if (superMeowController && !superMeowController.isActive()) {
      superMeowController.open();
    }
    return;
  }

  if (superMeowController && superMeowController.isActive()) {
    superMeowController.close();
  }
  shellEl.classList.remove('hidden');

  if (route.screen === 'arcade') {
    document.body.dataset.theme = 'parchment';
    document.title = 'Family Math Arcade';
    renderArcadeView({
      container: shellEl,
      familyState,
      games: getVisibleGames(superSpecialEnabled, superMeow2Enabled),
      deviceSettings,
      superSpecialEnabled,
      superMeow2Enabled,
      secretToastMsg
    });
    return;
  }

  if (route.screen === 'arcade-parents') {
    document.body.dataset.theme = 'parchment';
    document.title = 'Parents Dashboard — Family Math Arcade';
    parentsController.render(shellEl, {
      backLabel: '← Back to Family Arcade',
      showContextHeader: true
    });
    return;
  }

  // Standard Game screen (enforcing per-profile ownership and device-enabled packs)
  const profile = getActiveProfile(familyState, superSpecialEnabled);
  const requestedGame = getGameById(route.gameId);
  const editingCurrentParentsTab = Boolean(
    requestedGame &&
    !requestedGame.isSecretDeviceGame &&
    currentTab === 'parents' &&
    parentsController.isUnlocked()
  );
  if (!requestedGame || (!isGameAvailableForProfile(requestedGame, profile) && !editingCurrentParentsTab)) {
    parentsController.lock();
    window.location.hash = '#/';
    return;
  }

  currentGameId = requestedGame.id;
  const gameDef = requestedGame;
  const gameSave = getGameSave(familyState, profile.id, gameDef);
  document.body.dataset.theme = gameDef.theme || 'parchment';
  document.title = `${gameDef.title} — Family Math Arcade`;

  renderGameHubShell({
    container: shellEl,
    gameDef,
    gameSave,
    profile,
    soundOn: familyState.soundOn,
    currentTab,
    activeFilter: activeSanctuaryFilter
  });

  if (currentTab === 'parents') {
    const pMount = document.getElementById('tab-parents');
    parentsController.render(pMount, {
      backLabel: '← Back to Math Quests',
      showContextHeader: false
    });
  }
}

function renderRoute() {
  const route = parseRoute(window.location.hash);
  if (arenaController && arenaController.isActive()) {
    arenaController.resetRound();
  }

  if (route.screen === 'game' && route.gameId === 'super-meow-training-2') {
    if (!superSpecialEnabled || !superMeow2Enabled) {
      if (superMeow2Controller && superMeow2Controller.isActive()) superMeow2Controller.close();
      parentsController.lock();
      window.history.replaceState(null, '', '#/');
      shellEl.classList.remove('hidden');
      document.body.dataset.theme = 'parchment';
      document.title = 'Family Math Arcade';
      renderArcadeView({
        container: shellEl,
        familyState,
        games: getVisibleGames(superSpecialEnabled, false),
        deviceSettings,
        superSpecialEnabled,
        superMeow2Enabled: false,
        secretToastMsg
      });
      return;
    }
    parentsController.lock();
    familyState.activeProfileId = SUPER_SPECIAL_PROFILE.id;
    renderCurrentView();
    return;
  }

  if (route.screen === 'game' && route.gameId === 'super-meow-training') {
    if (!superSpecialEnabled) {
      if (superMeowController && superMeowController.isActive()) superMeowController.close();
      parentsController.lock();
      window.history.replaceState(null, '', '#/');
      shellEl.classList.remove('hidden');
      document.body.dataset.theme = 'parchment';
      document.title = 'Family Math Arcade';
      renderArcadeView({
        container: shellEl,
        familyState,
        games: getVisibleGames(false, false),
        deviceSettings,
        superSpecialEnabled: false,
        superMeow2Enabled: false,
        secretToastMsg
      });
      return;
    }
    parentsController.lock();
    familyState.activeProfileId = SUPER_SPECIAL_PROFILE.id;
    renderCurrentView();
    return;
  }

  if (superMeowController && superMeowController.isActive()) {
    superMeowController.close();
  }
  if (superMeow2Controller && superMeow2Controller.isActive()) {
    superMeow2Controller.close();
  }
  shellEl.classList.remove('hidden');

  if (route.screen === 'game') {
    const profile = getActiveProfile(familyState, superSpecialEnabled);
    const requestedGame = getGameById(route.gameId);
    const editingCurrentParentsTab = Boolean(
      requestedGame &&
      !requestedGame.isSecretDeviceGame &&
      route.tab === 'parents' &&
      parentsController.isUnlocked()
    );
    if (!requestedGame || (!isGameAvailableForProfile(requestedGame, profile) && !editingCurrentParentsTab)) {
      parentsController.lock();
      window.history.replaceState(null, '', '#/');
      document.body.dataset.theme = 'parchment';
      document.title = 'Family Math Arcade';
      renderArcadeView({
        container: shellEl,
        familyState,
        games: getVisibleGames(superSpecialEnabled, superMeow2Enabled),
        deviceSettings,
        superSpecialEnabled,
        superMeow2Enabled,
        secretToastMsg
      });
      return;
    }

    if (route.gameId !== currentGameId) {
      activeSanctuaryFilter = 'All';
    }
    currentGameId = route.gameId;
    currentTab = route.tab || 'play';
    if (currentTab !== 'parents') {
      parentsController.lock();
    } else {
      parentsController.setContext(profile.id, currentGameId);
    }
  } else if (route.screen === 'arcade-parents') {
    const profile = getActiveProfile(familyState, false);
    const assignedGame = GAMES.find(g => isGameAvailableForProfile(g, profile))
      || GAMES.find(g => g.assignedProfileId === profile.id)
      || GAMES[0];
    parentsController.setContext(profile.id, assignedGame.id);
  } else {
    parentsController.lock();
  }

  renderCurrentView();
}

arenaController = createArenaController({
  arenaEl,
  shellEl,
  confettiLayerEl,
  modalResultsEl,
  modalUnlockEl,
  modalDetailEl,
  getContext: getActiveContext,
  onSave: persistFamily,
  onRenderHub: renderCurrentView
});

parentsController = createParentsController({
  games: GAMES,
  getFamilyState: () => familyState,
  setFamilyState: (next) => {
    familyState = next;
    setSoundEnabled(familyState.soundOn);
  },
  onSave: persistFamily,
  getDeviceSettings: () => deviceSettings,
  setDeviceSettings: (next) => {
    deviceSettings = next;
  },
  onSaveDeviceSettings: persistDeviceSettings,
  onStartModeForProfile: (profileId, gameId, modeId) => {
    const targetGame = getGameById(gameId);
    if (!targetGame || targetGame.assignedProfileId !== profileId || !isGamePackEnabled(deviceSettings, gameId)) {
      return;
    }
    parentsController.lock();
    familyState.activeProfileId = profileId;
    currentGameId = gameId;
    currentTab = 'play';
    persistFamily();
    window.history.replaceState(null, '', `#/game/${gameId}`);
    renderCurrentView();
    arenaController.startRound(modeId);
  },
  onBackToGameOrArcade: () => {
    const route = parseRoute(window.location.hash);
    const profile = getActiveProfile(familyState, false);
    const currentGame = getGameById(currentGameId);
    if (route.screen === 'arcade-parents' || !isGameAvailableForProfile(currentGame, profile)) {
      navigateHash('#/');
    } else {
      currentTab = 'play';
      if (window.location.hash.endsWith('/parents')) {
        navigateHash(`#/game/${currentGameId}`);
      } else {
        renderCurrentView();
      }
    }
  }
});

superMeowController = createSuperMeowController({
  mountEl: superMeowEl,
  confettiLayerEl,
  onExitToArcade: () => {
    familyState.activeProfileId = superSpecialEnabled ? SUPER_SPECIAL_PROFILE.id : 'grade3';
    navigateHash('#/');
  },
  onToggleSound: () => {
    toggleSoundGlobal();
  }
});

superMeow2Controller = createSuperMeow2Controller({
  mountEl: superMeow2El,
  confettiLayerEl,
  onExitToArcade: () => {
    familyState.activeProfileId = superSpecialEnabled ? SUPER_SPECIAL_PROFILE.id : 'grade3';
    navigateHash('#/');
  },
  onToggleSound: () => {
    toggleSoundGlobal();
  }
});

function toggleSoundGlobal() {
  familyState.soundOn = !familyState.soundOn;
  setSoundEnabled(familyState.soundOn);
  GAMES.forEach(g => {
    familyState.profiles.forEach(p => {
      const save = getGameSave(familyState, p.id, g);
      save.soundOn = familyState.soundOn;
    });
  });
  persistFamily();
  if (familyState.soundOn) SFX.tap();
  if (superMeowController.isActive() || superMeow2Controller.isActive()) {
    return;
  }
  if (arenaController.isActive()) {
    arenaController.updateArenaTopControls();
  } else {
    renderCurrentView();
  }
}

function handleDocumentClick(e) {
  if (superMeow2Controller && superMeow2Controller.isActive()) {
    if (superMeow2Controller.handleClick(e)) return;
  }
  if (superMeowController && superMeowController.isActive()) {
    if (superMeowController.handleClick(e)) return;
  }

  if (e.target === modalDetailEl) {
    modalDetailEl.classList.add('hidden');
    return;
  }

  const clickTarget = (e.target && typeof e.target.closest === 'function')
    ? e.target
    : (e.target && e.target.parentElement);
  const actionEl = clickTarget ? clickTarget.closest('[data-action]') : null;
  if (!actionEl) return;

  const action = actionEl.dataset.action;

  if (arenaController.handleAction(actionEl)) return;
  if (parentsController.handleAction(actionEl, renderCurrentView)) return;

  switch (action) {
    case 'arcade-logo-secret-tap': {
      // Hidden multi-button combo for SUPER MEOW TRIANING 2
      if (handleSecretComboToken('logo')) return;
      // Hidden 7-tap device unlock for Super Special (no visible hints anywhere!)
      if (secretTapTracker.tap()) {
        superSpecialEnabled = !superSpecialEnabled;
        setSuperSpecialDeviceEnabled(superSpecialEnabled);
        if (superSpecialEnabled) {
          familyState.activeProfileId = SUPER_SPECIAL_PROFILE.id;
          SFX.hatchFanfare();
          showSecretToast('✨ Super Special unlocked on this device!');
        } else {
          if (familyState.activeProfileId === SUPER_SPECIAL_PROFILE.id) {
            familyState.activeProfileId = 'grade3';
          }
          SFX.tap();
          showSecretToast('🔒 Super Special hidden on this device.');
        }
        renderCurrentView();
      }
      return;
    }
    case 'select-profile': {
      SFX.tap();
      const pid = actionEl.dataset.profileId;
      if (pid === 'grade3' || pid === 'grade1') {
        if (handleSecretComboToken(pid)) return;
      }
      if (pid === SUPER_SPECIAL_PROFILE.id && superSpecialEnabled) {
        familyState.activeProfileId = SUPER_SPECIAL_PROFILE.id;
        renderCurrentView();
        return;
      }
      if (familyState.profiles.some(p => p.id === pid)) {
        familyState.activeProfileId = pid;
        persistFamily();
        renderCurrentView();
      }
      return;
    }
    case 'open-game': {
      SFX.tap();
      const gid = actionEl.dataset.gameId;
      const profile = getActiveProfile(familyState, superSpecialEnabled);
      const targetGame = getGameById(gid);
      if (!isGameAvailableForProfile(targetGame, profile)) return;
      if (targetGame.id === 'super-meow-training' || targetGame.id === 'super-meow-training-2') {
        navigateHash(`#/game/${targetGame.id}`);
        return;
      }
      currentTab = 'play';
      activeSanctuaryFilter = 'All';
      navigateHash(`#/game/${gid}`);
      return;
    }
    case 'go-arcade':
      SFX.tap();
      parentsController.lock();
      navigateHash('#/');
      return;
    case 'open-arcade-parents':
      SFX.tap();
      navigateHash('#/parents');
      return;
    case 'toggle-sound':
      toggleSoundGlobal();
      handleSecretComboToken('sound');
      return;
    case 'switch-tab': {
      SFX.tap();
      const nextTab = VALID_GAME_TABS.has(actionEl.dataset.tab) ? actionEl.dataset.tab : 'play';
      const profile = getActiveProfile(familyState, superSpecialEnabled);
      const activeGame = getGameById(currentGameId);
      if (nextTab !== 'parents') {
        parentsController.lock();
        if (!isGameAvailableForProfile(activeGame, profile)) {
          navigateHash('#/');
          return;
        }
      } else {
        if (!isGameAvailableForProfile(activeGame, profile) && !parentsController.isUnlocked()) {
          navigateHash('#/');
          return;
        }
        parentsController.setContext(profile.id, currentGameId);
      }
      const targetHash = nextTab === 'play'
        ? `#/game/${currentGameId}`
        : `#/game/${currentGameId}/${nextTab}`;
      navigateHash(targetHash);
      return;
    }
    case 'start-round': {
      const profile = getActiveProfile(familyState, superSpecialEnabled);
      const activeGame = getGameById(currentGameId);
      if (!isGameAvailableForProfile(activeGame, profile)) {
        parentsController.lock();
        navigateHash('#/');
        return;
      }
      parentsController.lock();
      currentTab = 'play';
      arenaController.startRound(actionEl.dataset.modeId);
      return;
    }
    case 'set-sanctuary-filter':
      SFX.tap();
      activeSanctuaryFilter = actionEl.dataset.filter || 'All';
      renderCurrentView();
      return;
    case 'open-companion-detail':
      arenaController.openCompanionDetail(actionEl.dataset.companionId);
      return;
    case 'choose-study-buddy': {
      e.stopPropagation();
      const { gameDef, gameSave } = getActiveContext();
      const cid = actionEl.dataset.companionId;
      const targetId = resolveStudyBuddyId(gameSave, gameDef, cid);
      if (targetId) {
        SFX.correct(false);
        gameSave.activeBuddyId = targetId;
        persistFamily();
        renderCurrentView();
      }
      return;
    }
    default:
      break;
  }
}

document.addEventListener('click', handleDocumentClick);

document.addEventListener('input', (e) => {
  parentsController.handleInputEvent(e.target);
});

document.addEventListener('change', (e) => {
  parentsController.handleChangeEvent(e.target, renderCurrentView);
});

window.addEventListener('keydown', (e) => {
  if (superMeow2Controller && superMeow2Controller.isActive()) {
    if (superMeow2Controller.handleKeyDown(e)) return;
  }
  if (superMeowController && superMeowController.isActive()) {
    if (superMeowController.handleKeyDown(e)) return;
  }
  if (parentsController.handleKeyDown(e, renderCurrentView)) return;
  if (e.target && e.target.id === 'card-mode-mix' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    const profile = getActiveProfile(familyState, superSpecialEnabled);
    const activeGame = getGameById(currentGameId);
    if (!isGameAvailableForProfile(activeGame, profile)) {
      parentsController.lock();
      navigateHash('#/');
      return;
    }
    arenaController.startRound('mix');
    return;
  }
  arenaController.handleKeyDown(e);
});

window.addEventListener('resize', () => {
  if (superMeow2Controller && superMeow2Controller.isActive()) {
    superMeow2Controller.handleResize();
  }
  if (superMeowController && superMeowController.isActive()) {
    superMeowController.handleResize();
  }
});

window.addEventListener('hashchange', renderRoute);

renderRoute();
