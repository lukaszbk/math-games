import {
  getModeCompanions,
  getStarterUnlockedIds,
  getTrainableCompanions,
  isSelectableBuddy,
  reconcileSprintMilestones
} from './progression.js';

export const FAMILY_STORAGE_KEY = 'math_arcade_save_v1';
export const DEVICE_SETTINGS_KEY = 'math_arcade_device_v1';
export const SUPER_SPECIAL_DEVICE_KEY = 'math_arcade_super_special_device_v1';
export const SUPER_MEOW_2_DEVICE_KEY = 'math_arcade_super_meow2_device_v1';
export const SUPER_MEOW_2_SECRET_COMBO = ['logo', 'grade3', 'grade1', 'sound', 'sound', 'logo'];
export const LEGACY_WINGS_KEY = 'wings_of_math_save_v1';
export const PARENT_PIN = '885174';
export const PROFILE_AVATAR_OPTIONS = ['🐉', '🐶', '🦄', '🦉', '🦊', '🦁', '🐼', '🚀', '🌟'];

export const SUPER_SPECIAL_PROFILE = {
  id: 'super_special',
  name: 'Super Special',
  avatar: '✨',
  preferredGrade: 'super_special',
  isSecret: true
};

export function createDefaultProfiles() {
  return [
    { id: 'grade3', name: '3rd Grader', avatar: '🐉', preferredGrade: 'grade3' },
    { id: 'grade1', name: '1st Grader', avatar: '🐶', preferredGrade: 'grade1' }
  ];
}

export function createDefaultModeStats(allModeIds) {
  const stats = {};
  allModeIds.forEach(m => {
    stats[m] = { rounds: 0, bestFirstTry: 0, totalFirstTry: 0, totalQuestions: 0, lastPlayedAt: 0 };
  });
  return stats;
}

export function createDefaultModeZeroMap(allModeIds) {
  const map = {};
  allModeIds.forEach(m => {
    map[m] = 0;
  });
  return map;
}

export function createDefaultSprintStats(allModeIds) {
  const stats = {};
  allModeIds.forEach(m => {
    stats[m] = {
      bestScore: 0,
      bestPacePerMin: 0,
      lastScore: 0,
      lastPacePerMin: 0,
      bestHundredMs: 0,
      bestTimeMs: 0,
      lastTimeMs: 0
    };
  });
  return stats;
}

export function createDefaultGameSave(gameDef) {
  const starterId = gameDef.starterId || (gameDef.companions[0] && gameDef.companions[0].id) || '';
  const starterIds = getStarterUnlockedIds(gameDef);
  const save = {
    stars: 0,
    activeBuddyId: starterId,
    soundOn: true,
    pace: gameDef.defaultPace === 'relaxed' ? 'relaxed' : 'brisk',
    totalSolved: 0,
    unlockedDragons: starterIds.length > 0 ? starterIds : (starterId ? [starterId] : []),
    modeBank: createDefaultModeZeroMap(gameDef.allModeIds),
    modeStarsEarned: createDefaultModeZeroMap(gameDef.allModeIds),
    modeStats: createDefaultModeStats(gameDef.allModeIds),
    skillStats: {},
    recentMistakes: [],
    v1LegacyStars: 0
  };
  if (gameDef.gameType === 'timed-sprint') {
    save.sprintStats = createDefaultSprintStats(gameDef.allModeIds);
  }
  if (gameDef.progressionType === 'sequential') {
    save.trainingBank = 0;
  }
  return save;
}

export function normalizeAndMigrateGameSave(parsed, gameDef) {
  const base = createDefaultGameSave(gameDef);
  if (!parsed || typeof parsed !== 'object') return base;

  const starterId = base.activeBuddyId;
  const allModeIds = gameDef.allModeIds;
  const merged = Object.assign({}, base, parsed);

  merged.stars = typeof parsed.stars === 'number' && parsed.stars >= 0 ? parsed.stars : 0;
  merged.totalSolved = typeof parsed.totalSolved === 'number' && parsed.totalSolved >= 0 ? parsed.totalSolved : 0;
  merged.soundOn = typeof parsed.soundOn === 'boolean' ? parsed.soundOn : true;
  merged.pace = parsed.pace === 'relaxed'
    ? 'relaxed'
    : (parsed.pace === 'brisk' ? 'brisk' : base.pace);

  const baseStats = createDefaultModeStats(allModeIds);
  const rawStats = (parsed.modeStats && typeof parsed.modeStats === 'object') ? parsed.modeStats : {};
  merged.modeStats = {};
  allModeIds.forEach(m => {
    merged.modeStats[m] = Object.assign({}, baseStats[m], rawStats[m] || {});
  });

  if (gameDef.gameType === 'timed-sprint') {
    const baseSprint = createDefaultSprintStats(allModeIds);
    const rawSprint = (parsed.sprintStats && typeof parsed.sprintStats === 'object') ? parsed.sprintStats : {};
    merged.sprintStats = {};
    allModeIds.forEach(m => {
      const src = rawSprint[m] && typeof rawSprint[m] === 'object' ? rawSprint[m] : {};
      merged.sprintStats[m] = {
        bestScore: typeof src.bestScore === 'number' && src.bestScore >= 0 ? src.bestScore : baseSprint[m].bestScore,
        bestPacePerMin: typeof src.bestPacePerMin === 'number' && src.bestPacePerMin >= 0 ? src.bestPacePerMin : baseSprint[m].bestPacePerMin,
        lastScore: typeof src.lastScore === 'number' && src.lastScore >= 0 ? src.lastScore : baseSprint[m].lastScore,
        lastPacePerMin: typeof src.lastPacePerMin === 'number' && src.lastPacePerMin >= 0 ? src.lastPacePerMin : baseSprint[m].lastPacePerMin,
        bestHundredMs: typeof src.bestHundredMs === 'number' && src.bestHundredMs >= 0 ? src.bestHundredMs : baseSprint[m].bestHundredMs,
        bestTimeMs: typeof src.bestTimeMs === 'number' && src.bestTimeMs >= 0 ? src.bestTimeMs : baseSprint[m].bestTimeMs,
        lastTimeMs: typeof src.lastTimeMs === 'number' && src.lastTimeMs >= 0 ? src.lastTimeMs : baseSprint[m].lastTimeMs
      };
    });
  }

  merged.modeBank = Object.assign(
    createDefaultModeZeroMap(allModeIds),
    (parsed.modeBank && typeof parsed.modeBank === 'object') ? parsed.modeBank : {}
  );
  merged.modeStarsEarned = Object.assign(
    createDefaultModeZeroMap(allModeIds),
    (parsed.modeStarsEarned && typeof parsed.modeStarsEarned === 'object') ? parsed.modeStarsEarned : {}
  );
  merged.skillStats = (parsed.skillStats && typeof parsed.skillStats === 'object' && !Array.isArray(parsed.skillStats))
    ? Object.assign({}, parsed.skillStats)
    : {};
  merged.recentMistakes = Array.isArray(parsed.recentMistakes) ? parsed.recentMistakes.slice(0, 25) : [];

  const rawUnlocked = Array.isArray(parsed.unlockedDragons)
    ? parsed.unlockedDragons
    : (Array.isArray(parsed.unlockedCompanions) ? parsed.unlockedCompanions : null);

  if (!rawUnlocked) {
    const unlocked = getStarterUnlockedIds(gameDef);
    allModeIds.forEach(m => {
      const mStat = merged.modeStats[m] || { rounds: 0 };
      const est = (mStat.rounds || 0) * 4;
      merged.modeStarsEarned[m] = est;
      if (gameDef.progressionType !== 'sequential') {
        const modeComps = getModeCompanions(gameDef, m);
        const count = Math.min(modeComps.length, Math.floor(est / 10));
        for (let i = 0; i < count; i++) {
          if (!unlocked.includes(modeComps[i].id)) unlocked.push(modeComps[i].id);
        }
        merged.modeBank[m] = count < modeComps.length ? (est % 10) : 0;
      } else {
        merged.modeBank[m] = 0;
      }
    });
    merged.unlockedDragons = unlocked;
    merged.v1LegacyStars = typeof parsed.stars === 'number' ? parsed.stars : 0;
  } else {
    const validIds = new Set(gameDef.companions.map(c => c.id));
    const cleanSet = getStarterUnlockedIds(gameDef);
    rawUnlocked.forEach(id => {
      if (validIds.has(id) && !cleanSet.includes(id)) cleanSet.push(id);
    });
    merged.unlockedDragons = cleanSet;
    merged.v1LegacyStars = typeof parsed.v1LegacyStars === 'number' ? parsed.v1LegacyStars : 0;
  }

  reconcileSprintMilestones(merged, gameDef);

  // Clamp banks to 0..9 and zero out completed queues
  if (gameDef.progressionType === 'sequential') {
    allModeIds.forEach(m => {
      merged.modeBank[m] = 0;
    });
    const hasLockedTrainable = getTrainableCompanions(gameDef).some(c => !merged.unlockedDragons.includes(c.id));
    if (!hasLockedTrainable) {
      merged.trainingBank = 0;
    } else {
      const b = Number(parsed.trainingBank) || 0;
      merged.trainingBank = Math.max(0, Math.min(9, Math.floor(b)));
    }
  } else {
    allModeIds.forEach(m => {
      const lockedInMode = getModeCompanions(gameDef, m).filter(c => !merged.unlockedDragons.includes(c.id));
      if (lockedInMode.length === 0) {
        merged.modeBank[m] = 0;
      } else {
        const b = Number(merged.modeBank[m]) || 0;
        merged.modeBank[m] = Math.max(0, Math.min(9, Math.floor(b)));
      }
    });
  }

  const activeComp = gameDef.companions.find(c => c.id === merged.activeBuddyId);
  if (!isSelectableBuddy(merged, gameDef, activeComp)) {
    const firstValid = gameDef.companions.find(c => isSelectableBuddy(merged, gameDef, c))
      || gameDef.companions.find(c => merged.unlockedDragons.includes(c.id));
    merged.activeBuddyId = firstValid ? firstValid.id : starterId;
  }

  return merged;
}

export function createDefaultFamilyState(gamesList) {
  const profiles = createDefaultProfiles();
  const saves = {};
  profiles.forEach(p => {
    saves[p.id] = {};
    gamesList.forEach(g => {
      saves[p.id][g.id] = createDefaultGameSave(g);
    });
  });
  return {
    version: 1,
    activeProfileId: 'grade3',
    soundOn: true,
    profiles,
    saves
  };
}

export function normalizeFamilyState(raw, gamesList) {
  const base = createDefaultFamilyState(gamesList);
  if (!raw || typeof raw !== 'object') return base;

  const defaultProfiles = createDefaultProfiles();
  let profiles = defaultProfiles;
  if (Array.isArray(raw.profiles) && raw.profiles.length > 0) {
    profiles = defaultProfiles.map(defP => {
      const found = raw.profiles.find(p => p && p.id === defP.id);
      if (!found) return defP;
      const name = typeof found.name === 'string' && found.name.trim() ? found.name.trim().slice(0, 24) : defP.name;
      const avatar = typeof found.avatar === 'string' && found.avatar.trim() ? found.avatar.trim() : defP.avatar;
      return {
        id: defP.id,
        name,
        avatar,
        preferredGrade: defP.preferredGrade
      };
    });
  }

  const validProfileIds = new Set(profiles.map(p => p.id));
  const activeProfileId = validProfileIds.has(raw.activeProfileId) ? raw.activeProfileId : 'grade3';
  const soundOn = typeof raw.soundOn === 'boolean' ? raw.soundOn : true;

  const saves = {};
  const rawSaves = (raw.saves && typeof raw.saves === 'object') ? raw.saves : {};
  profiles.forEach(p => {
    const pRaw = (rawSaves[p.id] && typeof rawSaves[p.id] === 'object') ? rawSaves[p.id] : {};
    saves[p.id] = {};
    gamesList.forEach(g => {
      let rawGameSave = pRaw[g.id];
      // Backward compatibility: migrate old 'primes-and-factors' key to 'factors-and-multiples'
      if (!rawGameSave && g.id === 'factors-and-multiples' && pRaw['primes-and-factors']) {
        rawGameSave = pRaw['primes-and-factors'];
      }
      saves[p.id][g.id] = normalizeAndMigrateGameSave(rawGameSave, g);
      saves[p.id][g.id].soundOn = soundOn;
    });
  });

  return {
    version: 1,
    activeProfileId,
    soundOn,
    profiles,
    saves
  };
}

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch (_) {}
  return null;
}

function didReconcileTimedSprintUnlocks(rawFamily, normalizedFamily, gamesList) {
  if (!rawFamily || typeof rawFamily !== 'object' || !rawFamily.saves || typeof rawFamily.saves !== 'object') {
    return false;
  }
  for (const p of normalizedFamily.profiles) {
    const pRaw = rawFamily.saves[p.id];
    if (!pRaw || typeof pRaw !== 'object') continue;
    for (const g of gamesList) {
      if (g.gameType !== 'timed-sprint') continue;
      const rawSave = pRaw[g.id];
      if (!rawSave || !Array.isArray(rawSave.unlockedDragons)) continue;
      const normSave = normalizedFamily.saves[p.id] && normalizedFamily.saves[p.id][g.id];
      if (!normSave || !Array.isArray(normSave.unlockedDragons)) continue;
      const rawSet = new Set(rawSave.unlockedDragons);
      if (normSave.unlockedDragons.some(id => !rawSet.has(id))) {
        return true;
      }
    }
  }
  return false;
}

export function loadFamilyState(gamesList, storage = getBrowserStorage()) {
  if (!storage) return createDefaultFamilyState(gamesList);

  try {
    const rawFamily = storage.getItem(FAMILY_STORAGE_KEY);
    if (rawFamily) {
      const parsedFamily = JSON.parse(rawFamily);
      const normalized = normalizeFamilyState(parsedFamily, gamesList);
      if (didReconcileTimedSprintUnlocks(parsedFamily, normalized, gamesList)) {
        saveFamilyState(normalized, storage);
      }
      return normalized;
    }

    // Automatic non-destructive migration from legacy single-HTML save
    const rawLegacy = storage.getItem(LEGACY_WINGS_KEY);
    if (rawLegacy) {
      const legacyParsed = JSON.parse(rawLegacy);
      const family = createDefaultFamilyState(gamesList);
      const factorsDef = gamesList.find(g => g.id === 'factors-and-multiples');
      if (factorsDef && legacyParsed && typeof legacyParsed === 'object') {
        const migrated = normalizeAndMigrateGameSave(legacyParsed, factorsDef);
        family.saves.grade3['factors-and-multiples'] = migrated;
        if (typeof legacyParsed.soundOn === 'boolean') {
          family.soundOn = legacyParsed.soundOn;
        }
        saveFamilyState(family, storage);
        return family;
      }
    }
  } catch (_) {}

  return createDefaultFamilyState(gamesList);
}

export function saveFamilyState(familyState, storage = getBrowserStorage()) {
  if (!storage) return;
  try {
    storage.setItem(FAMILY_STORAGE_KEY, JSON.stringify(familyState));
  } catch (_) {}
}

export function createDefaultDeviceSettings() {
  return {
    version: 1,
    disabledGameIds: []
  };
}

export function normalizeDeviceSettings(raw, gamesList) {
  const base = createDefaultDeviceSettings();
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.disabledGameIds)) {
    return base;
  }
  const validIds = new Set((gamesList || []).map(g => g && g.id).filter(Boolean));
  const seen = new Set();
  const disabledGameIds = [];
  raw.disabledGameIds.forEach(id => {
    if (typeof id === 'string' && validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      disabledGameIds.push(id);
    }
  });
  return {
    version: 1,
    disabledGameIds
  };
}

export function loadDeviceSettings(gamesList, storage = getBrowserStorage()) {
  if (!storage) return createDefaultDeviceSettings();
  try {
    const raw = storage.getItem(DEVICE_SETTINGS_KEY);
    if (!raw) return createDefaultDeviceSettings();
    return normalizeDeviceSettings(JSON.parse(raw), gamesList);
  } catch (_) {
    return createDefaultDeviceSettings();
  }
}

export function saveDeviceSettings(deviceSettings, storage = getBrowserStorage()) {
  if (!storage) return;
  try {
    storage.setItem(DEVICE_SETTINGS_KEY, JSON.stringify(deviceSettings));
  } catch (_) {}
}

export function isGamePackEnabled(deviceSettings, gameId) {
  return !(deviceSettings && Array.isArray(deviceSettings.disabledGameIds) && deviceSettings.disabledGameIds.includes(gameId));
}

export function getEnabledGames(gamesList, deviceSettings) {
  return (gamesList || []).filter(g => isGamePackEnabled(deviceSettings, g.id));
}

export function setGamePackEnabled(deviceSettings, gameId, enabled, gamesList) {
  const current = normalizeDeviceSettings(deviceSettings, gamesList);
  const validIds = new Set((gamesList || []).map(g => g && g.id).filter(Boolean));
  const nextDisabled = current.disabledGameIds.filter(id => id !== gameId);
  if (!enabled && typeof gameId === 'string' && validIds.has(gameId)) {
    nextDisabled.push(gameId);
  }
  return {
    version: 1,
    disabledGameIds: nextDisabled
  };
}

export function isSuperSpecialDeviceEnabled(storage = getBrowserStorage()) {
  if (!storage) return false;
  try {
    return storage.getItem(SUPER_SPECIAL_DEVICE_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function setSuperSpecialDeviceEnabled(enabled, storage = getBrowserStorage()) {
  if (!storage) return Boolean(enabled);
  try {
    if (enabled) {
      storage.setItem(SUPER_SPECIAL_DEVICE_KEY, '1');
    } else if (typeof storage.removeItem === 'function') {
      storage.removeItem(SUPER_SPECIAL_DEVICE_KEY);
    } else {
      storage.setItem(SUPER_SPECIAL_DEVICE_KEY, '0');
    }
  } catch (_) {}
  return Boolean(enabled);
}

export function isSuperMeow2DeviceEnabled(storage = getBrowserStorage()) {
  if (!storage) return false;
  try {
    return storage.getItem(SUPER_MEOW_2_DEVICE_KEY) === '1';
  } catch (_) {
    return false;
  }
}

export function setSuperMeow2DeviceEnabled(enabled, storage = getBrowserStorage()) {
  if (!storage) return Boolean(enabled);
  try {
    if (enabled) {
      storage.setItem(SUPER_MEOW_2_DEVICE_KEY, '1');
    } else if (typeof storage.removeItem === 'function') {
      storage.removeItem(SUPER_MEOW_2_DEVICE_KEY);
    } else {
      storage.setItem(SUPER_MEOW_2_DEVICE_KEY, '0');
    }
  } catch (_) {}
  return Boolean(enabled);
}

export function createSecretComboTracker({
  sequence = SUPER_MEOW_2_SECRET_COMBO,
  windowMs = 10000
} = {}) {
  let entries = [];
  return {
    tap(token, now = Date.now()) {
      entries = entries.filter(e => (now - e.ts) <= windowMs);
      entries.push({ token: String(token), ts: now });
      if (entries.length > sequence.length) {
        entries = entries.slice(entries.length - sequence.length);
      }
      if (entries.length === sequence.length) {
        const matched = sequence.every((expected, idx) => entries[idx].token === expected);
        if (matched && (entries[entries.length - 1].ts - entries[0].ts) <= windowMs) {
          entries = [];
          return true;
        }
      }
      return false;
    },
    reset() {
      entries = [];
    }
  };
}

export function createSecretTapTracker({ requiredTaps = 7, windowMs = 4000 } = {}) {
  let taps = [];
  return {
    tap(now = Date.now()) {
      taps = taps.filter(ts => (now - ts) <= windowMs);
      taps.push(now);
      if (taps.length >= requiredTaps) {
        taps = [];
        return true;
      }
      return false;
    },
    getCount(now = Date.now()) {
      taps = taps.filter(ts => (now - ts) <= windowMs);
      return taps.length;
    },
    reset() {
      taps = [];
    }
  };
}

export function getVisibleProfiles(familyState, superSpecialEnabled = false) {
  const base = (familyState && Array.isArray(familyState.profiles)) ? familyState.profiles.slice() : createDefaultProfiles();
  if (superSpecialEnabled) {
    base.push(SUPER_SPECIAL_PROFILE);
  }
  return base;
}

export function getActiveProfile(familyState, superSpecialEnabled = false) {
  if (superSpecialEnabled && familyState && familyState.activeProfileId === SUPER_SPECIAL_PROFILE.id) {
    return SUPER_SPECIAL_PROFILE;
  }
  return familyState.profiles.find(p => p.id === familyState.activeProfileId) || familyState.profiles[0];
}

export function getGameSave(familyState, profileId, gameDef) {
  if (!familyState.saves[profileId]) familyState.saves[profileId] = {};
  if (!familyState.saves[profileId][gameDef.id]) {
    familyState.saves[profileId][gameDef.id] = createDefaultGameSave(gameDef);
  }
  return familyState.saves[profileId][gameDef.id];
}

export function encodeBackupCode(obj) {
  const json = JSON.stringify(obj);
  const utf8Binary = encodeURIComponent(json).replace(/%([0-9A-F]{2})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
  return btoa(utf8Binary);
}

function decodeBytesToUtf8(bytes) {
  if (typeof TextDecoder !== 'undefined') {
    return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  }
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += String.fromCharCode(bytes[i]);
  }
  return out;
}

export function decodeBackupCode(code) {
  const clean = String(code || '').replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return JSON.parse(decodeBytesToUtf8(bytes));
}

/**
 * Recovers legacy `wings_of_math_save_v1` Base64 backup codes that were elided in the
 * middle with `...` by Chromium's 2,000-character `window.prompt()` limit in the old single-file app.
 */
export function recoverTruncatedLegacyBackup(rawCode) {
  const clean = String(rawCode || '').trim();
  const parts = clean.split(/\.{3,}|…/);
  if (parts.length !== 2) return null;

  const leftB64 = parts[0].replace(/\s+/g, '');
  const rightB64 = parts[1].replace(/\s+/g, '');
  if (!leftB64 || !rightB64) return null;

  // 1. Decode intact Base64 prefix (aligned to 4-char Base64 groups)
  const leftAligned = leftB64.slice(0, leftB64.length - (leftB64.length % 4));
  let leftText = '';
  try {
    const bin = atob(leftAligned);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    leftText = decodeBytesToUtf8(bytes);
  } catch (_) {
    return null;
  }

  // Extract any complete per-mode objects inside "modeStats":{...}
  const recoveredModeStats = {};
  const modeStatsIdx = leftText.indexOf(',"modeStats":');
  if (modeStatsIdx >= 0) {
    const statsTail = leftText.slice(modeStatsIdx + ',"modeStats":'.length);
    const entryRe = /"([a-z0-9_]+)"\s*:\s*(\{[^{}]*\})/gi;
    let match;
    while ((match = entryRe.exec(statsTail)) !== null) {
      try {
        const parsedStat = JSON.parse(match[2]);
        if (parsedStat && typeof parsedStat.rounds === 'number') {
          recoveredModeStats[match[1]] = parsedStat;
        }
      } catch (_) {}
    }
  }

  // Parse all intact top-level fields from the prefix
  let prefixCandidate = modeStatsIdx >= 0 ? leftText.slice(0, modeStatsIdx) : leftText;
  let recoveredObj = null;
  if (modeStatsIdx >= 0) {
    try {
      recoveredObj = JSON.parse(prefixCandidate + '}');
    } catch (_) {}
  }
  if (!recoveredObj) {
    // Walk prefix tracking nesting depth and cut at the last depth-1 comma
    let depth = 0;
    let inStr = false;
    let esc = false;
    let lastComma = -1;
    for (let i = 0; i < prefixCandidate.length; i++) {
      const ch = prefixCandidate[i];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
      } else if (ch === '"') {
        inStr = true;
      } else if (ch === '{' || ch === '[') {
        depth++;
      } else if (ch === '}' || ch === ']') {
        depth--;
      } else if (ch === ',' && depth === 1) {
        lastComma = i;
      }
    }
    if (lastComma > 0) {
      try {
        recoveredObj = JSON.parse(prefixCandidate.slice(0, lastComma) + '}');
      } catch (_) {}
    }
  }
  if (!recoveredObj || typeof recoveredObj.stars !== 'number') return null;

  // 2. Decode intact Base64 suffix across possible 0..3 Base64 alignment offsets
  let rightText = '';
  for (let offset = 0; offset < 4; offset++) {
    const sub = rightB64.slice(offset);
    if (sub.length < 4) continue;
    const padded = sub + '='.repeat((4 - (sub.length % 4)) % 4);
    try {
      const bin = atob(padded);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const cand = decodeBytesToUtf8(bytes).trim();
      if (cand.endsWith('}')) {
        rightText = cand;
        break;
      }
    } catch (_) {}
  }

  if (rightText) {
    const legMatch = rightText.match(/"v1LegacyStars"\s*:\s*(\d+)/);
    if (legMatch) {
      recoveredObj.v1LegacyStars = Number(legMatch[1]);
    }
    const recoveredMistakes = [];
    const mistakeRe = /\{\s*"ts"\s*:\s*\d+[^{}]*\}/g;
    let mMatch;
    while ((mMatch = mistakeRe.exec(rightText)) !== null) {
      try {
        recoveredMistakes.push(JSON.parse(mMatch[0]));
      } catch (_) {}
    }
    if (recoveredMistakes.length > 0 && !Array.isArray(recoveredObj.recentMistakes)) {
      recoveredObj.recentMistakes = recoveredMistakes;
    }
  }

  // 3. Reconstruct missing modeStats entries from intact modeStarsEarned
  if (recoveredObj.modeStarsEarned && typeof recoveredObj.modeStarsEarned === 'object') {
    for (const [m, rawEarned] of Object.entries(recoveredObj.modeStarsEarned)) {
      if (recoveredModeStats[m]) continue;
      const earned = Number(rawEarned) || 0;
      if (earned <= 0) {
        recoveredModeStats[m] = { rounds: 0, bestFirstTry: 0, totalFirstTry: 0, totalQuestions: 0, lastPlayedAt: 0 };
        continue;
      }
      const maxPerRound = m === 'mix' ? 6 : 5;
      const minRounds = Math.ceil(earned / maxPerRound);
      const maxRounds = Math.max(minRounds, Math.floor(earned / 3));
      const rounds = Math.max(minRounds, Math.min(maxRounds, Math.round(earned / 4)));
      const avgStars = earned / rounds;
      const avgFirstTry = avgStars <= 3.05 ? 7 : Math.min(10, 7 + (avgStars - 3) * 1.5);
      const totalQuestions = rounds * 10;
      const totalFirstTry = Math.min(totalQuestions, Math.round(rounds * avgFirstTry));
      const bestFirstTry = avgStars >= 4.8 ? 10 : (avgStars >= 3.9 ? 9 : (avgStars > 3.05 ? 8 : 7));
      recoveredModeStats[m] = { rounds, bestFirstTry, totalFirstTry, totalQuestions, lastPlayedAt: 0 };
    }
  }
  if (Object.keys(recoveredModeStats).length > 0) {
    recoveredObj.modeStats = Object.assign({}, recoveredModeStats, recoveredObj.modeStats || {});
  }

  return recoveredObj;
}

export function importBackupPayload(rawInput, currentFamilyState, gamesList, targetProfileId = 'grade3') {
  let decoded = rawInput;
  let recoveredTruncated = false;
  if (typeof rawInput === 'string') {
    const trimmed = rawInput.trim();
    if (trimmed.startsWith('{')) {
      decoded = JSON.parse(trimmed);
    } else if (/\.{3,}|…/.test(trimmed)) {
      decoded = recoverTruncatedLegacyBackup(trimmed);
      recoveredTruncated = Boolean(decoded);
    } else {
      decoded = decodeBackupCode(trimmed);
    }
  }

  if (!decoded || typeof decoded !== 'object') {
    return { ok: false, error: 'Invalid backup payload.' };
  }

  // Case 1: New family save format
  if (decoded.version === 1 && decoded.saves && typeof decoded.saves === 'object') {
    return {
      ok: true,
      kind: 'family',
      familyState: normalizeFamilyState(decoded, gamesList)
    };
  }

  // Case 2: Legacy single-game wings_of_math_save_v1 backup code
  if (typeof decoded.stars === 'number') {
    const factorsDef = gamesList.find(g => g.id === 'factors-and-multiples');
    if (!factorsDef) return { ok: false, error: 'Factors & Multiples game not registered.' };

    const nextFamily = normalizeFamilyState(JSON.parse(JSON.stringify(currentFamilyState)), gamesList);
    const profId = nextFamily.profiles.some(p => p.id === targetProfileId) ? targetProfileId : 'grade3';
    nextFamily.saves[profId]['factors-and-multiples'] = normalizeAndMigrateGameSave(decoded, factorsDef);
    return {
      ok: true,
      kind: 'legacy-factors',
      recoveredTruncated,
      profileId: profId,
      familyState: nextFamily
    };
  }

  return { ok: false, error: 'Unrecognized backup format.' };
}
