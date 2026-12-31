export function getModeCompanions(gameDef, modeId) {
  return (gameDef.companions || []).filter(c => c.modeId === modeId);
}

export function getStarterUnlockedIds(gameDef) {
  if (!gameDef) return [];
  const validIds = new Set((gameDef.companions || []).map(c => c.id));
  if (Array.isArray(gameDef.starterUnlockedIds) && gameDef.starterUnlockedIds.length > 0) {
    const out = [];
    gameDef.starterUnlockedIds.forEach(id => {
      if (validIds.has(id) && !out.includes(id)) out.push(id);
    });
    if (out.length > 0) return out;
  }
  return gameDef.starterId && validIds.has(gameDef.starterId) ? [gameDef.starterId] : [];
}

export function getTrainableCompanions(gameDef) {
  return (gameDef && Array.isArray(gameDef.companions) ? gameDef.companions : [])
    .slice()
    .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0))
    .filter(c => !c.isStarter && !c.isAutoMilestone);
}

export function getNextSequentialPrize(gameSave, gameDef) {
  return getTrainableCompanions(gameDef).find(c => !isCompanionUnlocked(gameSave, c.id)) || null;
}

export function isSelectableBuddy(gameSave, gameDef, comp) {
  if (!comp || !isCompanionUnlocked(gameSave, comp.id)) return false;
  if (gameDef && gameDef.onlyCatsAsBuddy) return Boolean(comp.isCat);
  return true;
}

export function resolveStudyBuddyId(gameSave, gameDef, companionId) {
  if (!gameDef || !companionId) return null;
  const list = gameDef.companions || [];
  const comp = list.find(c => c.id === companionId);
  if (!comp || !isCompanionUnlocked(gameSave, comp.id)) return null;
  if (gameDef.onlyCatsAsBuddy && !comp.isCat) {
    const owner = list.find(c => c.id === comp.ownerCatId);
    return isSelectableBuddy(gameSave, gameDef, owner) ? owner.id : null;
  }
  return isSelectableBuddy(gameSave, gameDef, comp) ? comp.id : null;
}

export function parseCompanionFactions(tribeStr) {
  return String(tribeStr || '')
    .split('•')
    .map(part => part.trim())
    .filter(Boolean);
}

export function getCompanionFactions(gameDef) {
  if (!gameDef) return [];
  const result = [];
  const seen = new Set();
  const addFaction = (f) => {
    if (typeof f !== 'string') return;
    const clean = f.trim();
    if (!clean || clean === 'All' || clean === 'Unlocked' || seen.has(clean)) return;
    seen.add(clean);
    result.push(clean);
  };

  if (Array.isArray(gameDef.sanctuaryFilters)) {
    gameDef.sanctuaryFilters.forEach(addFaction);
  }
  (gameDef.companions || []).forEach(c => {
    parseCompanionFactions(c && c.tribe).forEach(addFaction);
  });
  return result;
}

export function matchesCompanionFaction(companion, faction) {
  if (!faction || faction === 'All') return true;
  return parseCompanionFactions(companion && companion.tribe).includes(faction);
}

export function filterCompanionsByFaction(companions, faction) {
  if (!faction || faction === 'All') return (companions || []).slice();
  return (companions || []).filter(c => matchesCompanionFaction(c, faction));
}

export function isCompanionUnlocked(gameSave, id) {
  return Array.isArray(gameSave.unlockedDragons) && gameSave.unlockedDragons.includes(id);
}

export function getUnlockedCompanions(gameSave, gameDef) {
  return (gameDef.companions || []).filter(c => isCompanionUnlocked(gameSave, c.id));
}

export function getActiveBuddy(gameSave, gameDef) {
  const list = gameDef.companions || [];
  const active = list.find(c => c.id === gameSave.activeBuddyId);
  if (isSelectableBuddy(gameSave, gameDef, active)) {
    return active;
  }
  return list.find(c => isSelectableBuddy(gameSave, gameDef, c))
    || list.find(c => isCompanionUnlocked(gameSave, c.id))
    || list[0];
}

export function getModeMeta(gameDef, modeId) {
  if (modeId === 'starter') {
    return {
      id: 'starter',
      title: 'Starter Companion',
      shortTitle: 'Starter',
      icon: '🌟',
      iconBg: '#FEF3C7'
    };
  }
  return gameDef.allModesMeta.find(m => m.id === modeId) || gameDef.mixMeta;
}

export function getNextCompanionSpotlight(gameSave, gameDef, preferredExcludeMode) {
  if (gameDef && gameDef.progressionType === 'sequential') {
    const nextPrize = getNextSequentialPrize(gameSave, gameDef);
    if (!nextPrize) return null;
    const fallbackMode = (gameDef.modes && gameDef.modes[0] && gameDef.modes[0].id) || 'mix';
    const targetMode = preferredExcludeMode === 'mix' ? fallbackMode : 'mix';
    return {
      modeId: targetMode,
      companion: nextPrize,
      bank: gameSave.trainingBank || 0,
      rounds: (gameSave.modeStats && gameSave.modeStats[targetMode] && gameSave.modeStats[targetMode].rounds) || 0
    };
  }

  const allModeIds = gameDef.allModeIds;
  const candidates = allModeIds
    .filter(m => !preferredExcludeMode || m !== preferredExcludeMode)
    .map(m => {
      const locked = getModeCompanions(gameDef, m).filter(c => !isCompanionUnlocked(gameSave, c.id));
      if (locked.length === 0) return null;
      return {
        modeId: m,
        companion: locked[0],
        bank: (gameSave.modeBank && gameSave.modeBank[m]) || 0,
        rounds: (gameSave.modeStats && gameSave.modeStats[m] && gameSave.modeStats[m].rounds) || 0
      };
    })
    .filter(Boolean);

  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    if (b.bank !== a.bank) return b.bank - a.bank;
    if (a.rounds !== b.rounds) return a.rounds - b.rounds;
    return allModeIds.indexOf(a.modeId) - allModeIds.indexOf(b.modeId);
  });
  return candidates[0];
}

export function calculateRoundStars(modeId, firstTryCount, mixBonusLabel = '⛰️ Daily Mix Courage Bonus', gameDef = null) {
  // Games may define their own award scheme (e.g. Money Match awards 1 ⭐ per
  // first-try match so a flawless 10-puzzle run always hatches one egg).
  if (gameDef && typeof gameDef.calculateRoundStars === 'function') {
    return gameDef.calculateRoundStars(modeId, firstTryCount, mixBonusLabel);
  }

  let starsEarned = 3;
  const breakdown = [{ label: '✅ Completed 10-Puzzle Series', val: '+3 ⭐' }];

  if (firstTryCount >= 8) {
    starsEarned += 1;
    breakdown.push({ label: `🎯 Strong Accuracy (${firstTryCount}/10 First-Try)`, val: '+1 ⭐' });
  }
  if (firstTryCount === 10) {
    starsEarned += 1;
    breakdown.push({ label: '👑 Perfect 10/10 Flawless Mastery!', val: '+1 ⭐' });
  }
  if (modeId === 'mix' && firstTryCount >= 8) {
    starsEarned += 1;
    breakdown.push({ label: mixBonusLabel, val: '+1 ⭐' });
  }

  return { starsEarned, breakdown };
}

export function applyRoundCompletion({ gameSave, gameDef, modeId, firstTryCount, now = Date.now() }) {
  const mixLabel = gameDef.mixBonusLabel || `${gameDef.mixMeta.icon} ${gameDef.mixMeta.title} Courage Bonus`;
  const { starsEarned, breakdown } = calculateRoundStars(modeId, firstTryCount, mixLabel, gameDef);

  gameSave.stars += starsEarned;
  gameSave.totalSolved += 10;
  gameSave.modeStarsEarned[modeId] = (gameSave.modeStarsEarned[modeId] || 0) + starsEarned;

  const prev = gameSave.modeStats[modeId] || {
    rounds: 0,
    bestFirstTry: 0,
    totalFirstTry: 0,
    totalQuestions: 0,
    lastPlayedAt: 0
  };
  prev.rounds += 1;
  prev.bestFirstTry = Math.max(prev.bestFirstTry, firstTryCount);
  prev.totalFirstTry += firstTryCount;
  prev.totalQuestions += 10;
  prev.lastPlayedAt = now;
  gameSave.modeStats[modeId] = prev;

  const pendingUnlocks = [];
  if (gameDef.progressionType === 'sequential') {
    const lockedTrainable = getTrainableCompanions(gameDef).filter(c => !isCompanionUnlocked(gameSave, c.id));
    const autoMilestones = (gameDef.companions || [])
      .slice()
      .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0))
      .filter(c => c.isAutoMilestone && Array.isArray(c.prerequisiteIds) && c.prerequisiteIds.length > 0);

    if (lockedTrainable.length > 0) {
      let bank = (gameSave.trainingBank || 0) + starsEarned;
      while (bank >= 10 && lockedTrainable.length > 0) {
        bank -= 10;
        const unlockedPrize = lockedTrainable.shift();
        if (!isCompanionUnlocked(gameSave, unlockedPrize.id)) {
          gameSave.unlockedDragons.push(unlockedPrize.id);
        }
        pendingUnlocks.push(unlockedPrize);

        autoMilestones.forEach(cat => {
          if (
            !isCompanionUnlocked(gameSave, cat.id) &&
            cat.prerequisiteIds.every(pid => isCompanionUnlocked(gameSave, pid))
          ) {
            gameSave.unlockedDragons.push(cat.id);
            if (cat.starterGiftId && !isCompanionUnlocked(gameSave, cat.starterGiftId)) {
              gameSave.unlockedDragons.push(cat.starterGiftId);
            }
            pendingUnlocks.push(cat);
          }
        });
      }
      gameSave.trainingBank = lockedTrainable.length > 0 ? bank : 0;
    } else {
      gameSave.trainingBank = 0;
    }
  } else {
    const lockedInMode = getModeCompanions(gameDef, modeId).filter(c => !isCompanionUnlocked(gameSave, c.id));
    if (lockedInMode.length > 0) {
      let bank = (gameSave.modeBank[modeId] || 0) + starsEarned;
      while (bank >= 10 && lockedInMode.length > 0) {
        bank -= 10;
        const hatched = lockedInMode.shift();
        if (!isCompanionUnlocked(gameSave, hatched.id)) {
          gameSave.unlockedDragons.push(hatched.id);
        }
        pendingUnlocks.push(hatched);
      }
      gameSave.modeBank[modeId] = lockedInMode.length > 0 ? bank : 0;
    } else {
      gameSave.modeBank[modeId] = 0;
    }
  }

  return { starsEarned, breakdown, pendingUnlocks };
}

export function syncModeBanksAndBuddyAfterAdminEdit(gameSave, gameDef) {
  if (gameDef.progressionType === 'sequential') {
    gameDef.allModeIds.forEach(m => {
      gameSave.modeBank[m] = 0;
    });
    const hasLockedTrainable = getTrainableCompanions(gameDef).some(c => !isCompanionUnlocked(gameSave, c.id));
    if (!hasLockedTrainable) {
      gameSave.trainingBank = 0;
    } else {
      const b = Number(gameSave.trainingBank) || 0;
      gameSave.trainingBank = Math.max(0, Math.min(9, Math.floor(b)));
    }
  } else {
    gameDef.allModeIds.forEach(m => {
      const hasLocked = getModeCompanions(gameDef, m).some(c => !isCompanionUnlocked(gameSave, c.id));
      if (!hasLocked) gameSave.modeBank[m] = 0;
    });
  }

  const active = (gameDef.companions || []).find(c => c.id === gameSave.activeBuddyId);
  if (!isSelectableBuddy(gameSave, gameDef, active)) {
    const fallback = (gameDef.companions || []).find(c => isSelectableBuddy(gameSave, gameDef, c))
      || (gameDef.companions || []).find(c => isCompanionUnlocked(gameSave, c.id))
      || gameDef.companions[0];
    gameSave.activeBuddyId = fallback.id;
  }
}

export function formatDurationClock(totalSeconds) {
  const secs = Math.max(0, Math.round(Number(totalSeconds) || 0));
  const mins = Math.floor(secs / 60);
  const rem = secs % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

export function formatSprintTimeMs(ms) {
  const safeMs = Math.max(0, Number(ms) || 0);
  const totalTenths = Math.round(safeMs / 100);
  const tenths = totalTenths % 10;
  const totalSecs = Math.floor(totalTenths / 10);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function getSprintMilestones(gameDef) {
  if (!gameDef || !Array.isArray(gameDef.companions)) return [];
  return gameDef.companions
    .filter(c => typeof c.milestoneSec === 'number' && c.milestoneSec > 0)
    .slice()
    .sort((a, b) => b.milestoneSec - a.milestoneSec);
}

export function getNextSprintMilestone(gameSave, gameDef) {
  return getSprintMilestones(gameDef).find(c => !isCompanionUnlocked(gameSave, c.id)) || null;
}

export function reconcileSprintMilestones(gameSave, gameDef) {
  if (!gameSave || !gameDef || gameDef.gameType !== 'timed-sprint') return [];
  if (!Array.isArray(gameSave.unlockedDragons)) {
    gameSave.unlockedDragons = [];
  }

  const newlyUnlocked = [];
  if (gameDef.sprintStyle === 'race-to-target') {
    const milestoneModeId = gameDef.milestoneModeId || gameDef.grandPrizeModeId || 'mix';
    const sprintStat = gameSave.sprintStats && gameSave.sprintStats[milestoneModeId];
    const bestTimeMs = (sprintStat && typeof sprintStat.bestTimeMs === 'number' && sprintStat.bestTimeMs > 0)
      ? sprintStat.bestTimeMs
      : 0;
    if (bestTimeMs <= 0) return newlyUnlocked;

    const bestSec = Math.floor(bestTimeMs / 1000);
    const starterIds = new Set(getStarterUnlockedIds(gameDef));
    const ordered = (gameDef.companions || [])
      .slice()
      .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0));
    ordered.forEach(c => {
      if (starterIds.has(c.id) || isCompanionUnlocked(gameSave, c.id)) return;
      const qualifiesFirst = Boolean(c.unlockOnFirstCompletion);
      const qualifiesTime = typeof c.unlockTimeSec === 'number' && bestSec <= c.unlockTimeSec;
      if (qualifiesFirst || qualifiesTime) {
        gameSave.unlockedDragons.push(c.id);
        newlyUnlocked.push(c);
      }
    });
    return newlyUnlocked;
  }

  const grandModeId = gameDef.grandPrizeModeId || 'mix';
  const sprintStat = gameSave.sprintStats && gameSave.sprintStats[grandModeId];
  const bestHundredMs = (sprintStat && typeof sprintStat.bestHundredMs === 'number' && sprintStat.bestHundredMs > 0)
    ? sprintStat.bestHundredMs
    : 0;
  if (bestHundredMs <= 0) return newlyUnlocked;

  const milestones = getSprintMilestones(gameDef);
  if (milestones.length > 0) {
    for (const m of milestones) {
      if (bestHundredMs <= m.milestoneSec * 1000 && !isCompanionUnlocked(gameSave, m.id)) {
        gameSave.unlockedDragons.push(m.id);
        newlyUnlocked.push(m);
      }
    }
  } else if (gameDef.grandPrizeId) {
    const maxSec = gameDef.grandPrizeDurationSec || 300;
    if (bestHundredMs <= maxSec * 1000 && !isCompanionUnlocked(gameSave, gameDef.grandPrizeId)) {
      gameSave.unlockedDragons.push(gameDef.grandPrizeId);
      const prize = (gameDef.companions || []).find(c => c.id === gameDef.grandPrizeId);
      if (prize) newlyUnlocked.push(prize);
    }
  }
  return newlyUnlocked;
}

export function formatBountyCents(cents) {
  const safe = Math.max(0, Math.round(Number(cents) || 0));
  return `$${(safe / 100).toFixed(2)}`;
}

export function getSavingsBountySummary(gameSave, gameDef) {
  const ordered = (gameDef && Array.isArray(gameDef.companions) ? gameDef.companions : [])
    .slice()
    .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0));

  let runningCents = 0;
  const checkpoints = ordered
    .filter(c => typeof c.rewardCents === 'number' && c.rewardCents > 0)
    .map(c => {
      runningCents += c.rewardCents;
      return {
        companion: c,
        rewardCents: c.rewardCents,
        unlocked: isCompanionUnlocked(gameSave, c.id),
        cumulativeCents: runningCents
      };
    });

  const totalCents = runningCents;
  const earnedCents = checkpoints.reduce((sum, item) => sum + (item.unlocked ? item.rewardCents : 0), 0);
  const remainingCents = Math.max(0, totalCents - earnedCents);
  const earnedCount = checkpoints.filter(item => item.unlocked).length;
  const totalCount = checkpoints.length;
  const progressPct = totalCents > 0 ? Math.min(100, Math.round((earnedCents / totalCents) * 100)) : 0;
  const nextCheckpoint = checkpoints.find(item => !item.unlocked) || null;

  return {
    hasBounties: totalCount > 0,
    checkpoints,
    totalCents,
    earnedCents,
    remainingCents,
    earnedCount,
    totalCount,
    progressPct,
    nextCheckpoint
  };
}

export function getNextTimeMilestone(gameSave, gameDef) {
  if (!gameDef || gameDef.sprintStyle !== 'race-to-target') return null;
  const starterIds = new Set(getStarterUnlockedIds(gameDef));
  return (gameDef.companions || [])
    .slice()
    .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0))
    .find(c => !starterIds.has(c.id) && !isCompanionUnlocked(gameSave, c.id)) || null;
}

export function getRaceTargetDurationSec(gameSave, gameDef, modeMeta) {
  const fallback = (modeMeta && modeMeta.durationSec) || (gameDef && gameDef.grandPrizeDurationSec) || 360;
  if (!gameDef || gameDef.sprintStyle !== 'race-to-target') return fallback;
  const milestoneModeId = gameDef.milestoneModeId || gameDef.grandPrizeModeId || 'mix';
  if (!modeMeta || modeMeta.id !== milestoneModeId) return fallback;

  const starterIds = new Set(getStarterUnlockedIds(gameDef));
  const nextTimed = (gameDef.companions || [])
    .slice()
    .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0))
    .find(c =>
      !starterIds.has(c.id) &&
      !isCompanionUnlocked(gameSave, c.id) &&
      typeof c.unlockTimeSec === 'number' &&
      c.unlockTimeSec > 0
    );

  if (nextTimed) return nextTimed.unlockTimeSec;
  return gameDef.grandPrizeMaxTimeSec || fallback;
}

export function layoutSprintMarkerRail(items, trackWidthPx, gapPx = 4) {
  const result = {};
  if (!Array.isArray(items) || items.length === 0) return result;
  const safeWidth = Math.max(0, Number(trackWidthPx) || 0);
  if (safeWidth <= 0) return result;

  const list = items
    .map((item, idx) => {
      const pct = Math.max(0, Math.min(100, Number(item.pct) || 0));
      const widthPx = Math.max(1, Number(item.widthPx) || 24);
      const anchorPx = (pct / 100) * safeWidth;
      const half = Math.min(widthPx / 2, safeWidth / 2);
      return {
        id: item.id,
        pct,
        widthPx,
        order: typeof item.order === 'number' ? item.order : idx,
        anchorPx,
        headPx: Math.max(half, Math.min(safeWidth - half, anchorPx))
      };
    })
    .sort((a, b) => (a.anchorPx - b.anchorPx) || (a.order - b.order));

  const totalWidth = list.reduce((sum, item) => sum + item.widthPx, 0);
  if (list.length > 1 && totalWidth >= safeWidth) {
    const step = safeWidth / list.length;
    list.forEach((item, idx) => {
      item.headPx = step * (idx + 0.5);
    });
  } else if (list.length > 1) {
    const maxEvenGap = (safeWidth - totalWidth) / (list.length - 1);
    const effectiveGap = Math.max(0, Math.min(Math.max(0, Number(gapPx) || 0), maxEvenGap));

    for (let pass = 0; pass < 16; pass++) {
      let moved = false;
      for (let i = 0; i < list.length - 1; i++) {
        const a = list[i];
        const b = list[i + 1];
        const minDist = (a.widthPx + b.widthPx) / 2 + effectiveGap;
        const dist = b.headPx - a.headPx;
        if (dist < minDist) {
          const push = (minDist - dist) / 2;
          a.headPx -= push;
          b.headPx += push;
          moved = true;
        }
      }
      for (let i = 0; i < list.length; i++) {
        const lo = i === 0
          ? list[i].widthPx / 2
          : list[i - 1].headPx + (list[i - 1].widthPx + list[i].widthPx) / 2 + effectiveGap;
        if (list[i].headPx < lo) {
          list[i].headPx = lo;
          moved = true;
        }
      }
      for (let i = list.length - 1; i >= 0; i--) {
        const hi = i === list.length - 1
          ? safeWidth - list[i].widthPx / 2
          : list[i + 1].headPx - (list[i].widthPx + list[i + 1].widthPx) / 2 - effectiveGap;
        if (list[i].headPx > hi) {
          list[i].headPx = hi;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }

  for (const item of list) {
    result[item.id] = {
      id: item.id,
      pct: item.pct,
      anchorPx: item.anchorPx,
      headPx: item.headPx
    };
  }
  return result;
}

function computeBountyPace({ safeSolved, safeTarget, elapsedSec, bountyDurationSec, bountyRewardCents }) {
  const safeBountySec = Math.max(0, Number(bountyDurationSec) || 0);
  if (safeBountySec <= 0) {
    return {
      bountyExpectedByNow: 0,
      bountyDelta: 0,
      bountyPct: 0,
      bountyState: 'none',
      bountyStatusText: ''
    };
  }
  const bountyExpectedByNow = (elapsedSec / safeBountySec) * safeTarget;
  const bountyDelta = safeSolved - bountyExpectedByNow;
  const bountyPct = Math.min(100, (elapsedSec / safeBountySec) * 100);
  const amt = formatBountyCents(bountyRewardCents);
  const clock = formatDurationClock(safeBountySec);

  let bountyState;
  let bountyStatusText;
  if (safeSolved >= safeTarget) {
    if (elapsedSec <= safeBountySec) {
      bountyState = 'goal-met';
      bountyStatusText = `💰 +${amt} Earned!`;
    } else {
      bountyState = 'missed';
      bountyStatusText = `💰 +${amt} (≤ ${clock})`;
    }
  } else if (elapsedSec > safeBountySec) {
    bountyState = 'missed';
    bountyStatusText = `💰 +${amt} past ${clock}`;
  } else if (elapsedSec < 3 && safeSolved === 0) {
    bountyState = 'ready';
    bountyStatusText = `💰 +${amt} ≤ ${clock}`;
  } else if (bountyDelta >= 0.6) {
    bountyState = 'ahead';
    bountyStatusText = `💰 +${amt} (+${bountyDelta.toFixed(1)})`;
  } else if (bountyDelta <= -0.6) {
    bountyState = 'behind';
    bountyStatusText = `💰 +${amt} (−${Math.abs(bountyDelta).toFixed(1)})`;
  } else {
    bountyState = 'on-pace';
    bountyStatusText = `💰 +${amt} on pace`;
  }

  return {
    bountyExpectedByNow,
    bountyDelta,
    bountyPct,
    bountyState,
    bountyStatusText
  };
}

export function computeSprintPaceTelemetry({
  correctSolved = 0,
  elapsedMs = 0,
  durationSec = 300,
  goalDurationSec = null,
  countUp = false,
  targetFacts = 100,
  bestPacePerMin = 0,
  bestScore = 0,
  bestTimeMs = 0,
  sprintStyle = 'countdown',
  goalLabel = '',
  bountyDurationSec = 0,
  bountyRewardCents = 0
}) {
  const safeDuration = Math.max(1, Number(durationSec) || 300);
  const safeGoalDuration = Math.max(1, Number(goalDurationSec) || safeDuration);
  const safeTarget = Math.max(1, Number(targetFacts) || 100);
  const safeSolved = Math.max(0, Number(correctSolved) || 0);
  const totalMs = safeDuration * 1000;
  const isRace = sprintStyle === 'race-to-target';

  if (isRace) {
    const rawElapsedMs = Math.max(0, Number(elapsedMs) || 0);
    const elapsedSec = rawElapsedMs / 1000;
    const remainingMs = Math.max(0, totalMs - rawElapsedMs);
    const formattedClock = formatDurationClock(Math.floor(elapsedSec));

    const expectedByNow = (elapsedSec / safeDuration) * safeTarget;
    const paceDelta = safeSolved - expectedByNow;
    const youPct = Math.min(100, (safeSolved / safeTarget) * 100);
    const targetPct = Math.min(100, (elapsedSec / safeDuration) * 100);
    const label = goalLabel || formatDurationClock(safeDuration);

    let targetState;
    let targetStatusText;
    if (safeSolved >= safeTarget) {
      targetState = 'goal-met';
      targetStatusText = `🏆 Finished in ${formattedClock}!`;
    } else if (elapsedSec > safeDuration) {
      targetState = 'behind';
      targetStatusText = `⏱️ Past ${label} — finish strong! (${safeTarget - safeSolved} left)`;
    } else if (elapsedSec < 3 && safeSolved === 0) {
      targetState = 'ready';
      targetStatusText = `🎯 Goal: ${safeTarget} facts in ≤ ${label}`;
    } else if (paceDelta >= 0.6) {
      targetState = 'ahead';
      targetStatusText = `🚀 Ahead of ${label} pace (+${paceDelta.toFixed(1)} facts)`;
    } else if (paceDelta <= -0.6) {
      targetState = 'behind';
      targetStatusText = `🔥 ${Math.abs(paceDelta).toFixed(1)} behind ${label} pace`;
    } else {
      targetState = 'on-pace';
      targetStatusText = `✨ Right on ${label} pace!`;
    }

    const livePacePerMin = elapsedSec >= 1 ? (safeSolved / (elapsedSec / 60)) : 0;
    const safeBestTimeMs = Math.max(0, Number(bestTimeMs) || 0);
    const derivedBestPace = safeBestTimeMs > 0
      ? (safeTarget / (safeBestTimeMs / 60000))
      : Math.max(0, Number(bestPacePerMin) || 0);
    const ghostExpectedByNow = derivedBestPace > 0 ? (derivedBestPace / 60) * elapsedSec : 0;
    const ghostDelta = safeSolved - ghostExpectedByNow;
    const ghostPct = derivedBestPace > 0 ? Math.min(100, (ghostExpectedByNow / safeTarget) * 100) : 0;
    const bestTimeStr = safeBestTimeMs > 0 ? formatDurationClock(Math.floor(safeBestTimeMs / 1000)) : '';

    let ghostState;
    let ghostStatusText;
    if (derivedBestPace <= 0) {
      ghostState = 'no-ghost';
      ghostStatusText = '👻 Setting your first Personal Best Ghost!';
    } else if (elapsedSec < 2 && safeSolved === 0) {
      ghostState = 'ready';
      ghostStatusText = bestTimeStr
        ? `👻 Ghost Best: ${bestTimeStr} (${derivedBestPace.toFixed(1)}/min)`
        : `👻 Ghost Pace: ${derivedBestPace.toFixed(1)}/min`;
    } else if (ghostDelta >= 0.5) {
      ghostState = 'ahead';
      ghostStatusText = `⚡ Faster than Best! (${livePacePerMin.toFixed(1)} vs ${derivedBestPace.toFixed(1)}/min • +${ghostDelta.toFixed(1)})`;
    } else if (ghostDelta <= -0.5) {
      ghostState = 'behind';
      ghostStatusText = `👻 Chasing Ghost (${livePacePerMin.toFixed(1)} vs ${derivedBestPace.toFixed(1)}/min • ${ghostDelta.toFixed(1)})`;
    } else {
      ghostState = 'even';
      ghostStatusText = `🤝 Neck & neck with Best (${derivedBestPace.toFixed(1)}/min)!`;
    }

    const bountyPace = computeBountyPace({ safeSolved, safeTarget, elapsedSec, bountyDurationSec, bountyRewardCents });

    return {
      elapsedSec,
      remainingMs,
      formattedClock,
      expectedByNow,
      paceDelta,
      youPct,
      targetPct,
      targetState,
      targetStatusText,
      livePacePerMin,
      ghostExpectedByNow,
      ghostDelta,
      ghostPct,
      ghostState,
      ghostStatusText,
      ...bountyPace
    };
  }

  const clampedElapsedMs = Math.max(0, Math.min(totalMs, Number(elapsedMs) || 0));
  const elapsedSec = clampedElapsedMs / 1000;
  const remainingMs = Math.max(0, totalMs - clampedElapsedMs);
  const remClockSec = Math.ceil(remainingMs / 1000);
  const formattedElapsed = formatDurationClock(Math.floor(elapsedSec));
  const formattedRemaining = formatDurationClock(remClockSec);
  const formattedClock = countUp ? formattedElapsed : formattedRemaining;

  const expectedByNow = (elapsedSec / safeGoalDuration) * safeTarget;
  const paceDelta = safeSolved - expectedByNow;
  const youPct = Math.min(100, (safeSolved / safeTarget) * 100);
  const targetPct = Math.min(100, (elapsedSec / safeGoalDuration) * 100);

  let goalPaceLabel;
  if (safeTarget === 100 && safeGoalDuration > 0) {
    goalPaceLabel = `100-in-${formatDurationClock(safeGoalDuration)}`;
  } else {
    goalPaceLabel = `${Math.round(safeTarget / (safeGoalDuration / 60))}/min`;
  }

  let targetState;
  let targetStatusText;
  if (safeSolved >= safeTarget) {
    targetState = 'goal-met';
    targetStatusText = `🏆 Goal Reached! (${safeSolved}/${safeTarget})`;
  } else if (elapsedSec < 3 && safeSolved === 0) {
    targetState = 'ready';
    targetStatusText = `🎯 Target: ${safeTarget} facts in ${formatDurationClock(safeGoalDuration)}`;
  } else if (countUp && elapsedSec > safeGoalDuration) {
    targetState = 'behind';
    targetStatusText = `⚔️ Beat ${formatDurationClock(safeDuration)} Cap — ${formattedRemaining} left for milestones!`;
  } else if (paceDelta >= 0.6) {
    targetState = 'ahead';
    targetStatusText = `🚀 Ahead of ${goalPaceLabel} pace (+${paceDelta.toFixed(1)} facts)`;
  } else if (paceDelta <= -0.6) {
    targetState = 'behind';
    targetStatusText = `🔥 ${Math.abs(paceDelta).toFixed(1)} behind ${goalPaceLabel} pace`;
  } else {
    targetState = 'on-pace';
    targetStatusText = `✨ Right on ${goalPaceLabel} pace!`;
  }

  const livePacePerMin = elapsedSec >= 1 ? (safeSolved / (elapsedSec / 60)) : 0;
  const safeBestPace = Math.max(0, Number(bestPacePerMin) || 0);
  const safeBestScore = Math.max(0, Number(bestScore) || 0);
  const ghostExpectedByNow = safeBestPace > 0 ? (safeBestPace / 60) * elapsedSec : 0;
  const ghostDelta = safeSolved - ghostExpectedByNow;
  const ghostPct = safeBestPace > 0 ? Math.min(100, (ghostExpectedByNow / safeTarget) * 100) : 0;

  let ghostState;
  let ghostStatusText;
  if (safeBestPace <= 0) {
    ghostState = 'no-ghost';
    ghostStatusText = '👻 Setting your first Personal Best Ghost!';
  } else if (elapsedSec < 2 && safeSolved === 0) {
    ghostState = 'ready';
    ghostStatusText = `👻 Ghost Pace: ${safeBestPace.toFixed(1)}/min (${safeBestScore} facts)`;
  } else if (ghostDelta >= 0.5) {
    ghostState = 'ahead';
    ghostStatusText = `⚡ Faster than Best! (${livePacePerMin.toFixed(1)} vs ${safeBestPace.toFixed(1)}/min • +${ghostDelta.toFixed(1)})`;
  } else if (ghostDelta <= -0.5) {
    ghostState = 'behind';
    ghostStatusText = `👻 Chasing Ghost (${livePacePerMin.toFixed(1)} vs ${safeBestPace.toFixed(1)}/min • ${ghostDelta.toFixed(1)})`;
  } else {
    ghostState = 'even';
    ghostStatusText = `🤝 Neck & neck with Best (${safeBestPace.toFixed(1)}/min)!`;
  }

  const bountyPace = computeBountyPace({ safeSolved, safeTarget, elapsedSec, bountyDurationSec, bountyRewardCents });

  return {
    elapsedSec,
    remainingMs,
    formattedClock,
    formattedElapsed,
    formattedRemaining,
    expectedByNow,
    paceDelta,
    youPct,
    targetPct,
    targetState,
    targetStatusText,
    livePacePerMin,
    ghostExpectedByNow,
    ghostDelta,
    ghostPct,
    ghostState,
    ghostStatusText,
    ...bountyPace
  };
}

export function applySprintCompletion({
  gameSave,
  gameDef,
  modeId,
  correctSolved = 0,
  attempted = 0,
  durationSec = 300,
  elapsedMs = 0,
  hundredthFactMs = 0,
  now = Date.now()
}) {
  if (!gameSave.sprintStats || typeof gameSave.sprintStats !== 'object') {
    gameSave.sprintStats = {};
  }
  const prevSprint = Object.assign(
    { bestScore: 0, bestPacePerMin: 0, lastScore: 0, lastPacePerMin: 0, bestHundredMs: 0, bestTimeMs: 0, lastTimeMs: 0 },
    gameSave.sprintStats[modeId] || {}
  );

  const safeSolved = Math.max(0, Number(correctSolved) || 0);
  const safeAttempted = Math.max(safeSolved, Number(attempted) || 0);
  const safeDuration = Math.max(1, Number(durationSec) || 300);
  if (gameDef && gameDef.sprintStyle === 'race-to-target') {
    const modeMeta = getModeMeta(gameDef, modeId);
    const targetFacts = (modeMeta && modeMeta.targetFacts) || gameDef.grandPrizeGoalFacts || 100;
    const modeGoalSec = (modeMeta && modeMeta.durationSec) || safeDuration;
    const safeElapsedMs = Math.max(1000, Number(elapsedMs) || safeDuration * 1000);
    const completedSec = Math.floor(safeElapsedMs / 1000);
    const pacePerMin = Math.round((safeSolved / (safeElapsedMs / 60000)) * 100) / 100;
    const completedTarget = safeSolved >= targetFacts;
    const prevBestTimeMs = prevSprint.bestTimeMs || 0;
    const isNewBestTime = completedTarget && (prevBestTimeMs === 0 || safeElapsedMs < prevBestTimeMs);
    const isNewBestScore = safeSolved > prevSprint.bestScore;
    const isNewBestPace = pacePerMin > prevSprint.bestPacePerMin && safeSolved > 0;

    const milestoneModeId = gameDef.milestoneModeId || gameDef.grandPrizeModeId || 'mix';
    const nextBestTimeMs = completedTarget
      ? (prevBestTimeMs > 0 ? Math.min(prevBestTimeMs, safeElapsedMs) : safeElapsedMs)
      : prevBestTimeMs;

    gameSave.sprintStats[modeId] = {
      bestScore: Math.max(prevSprint.bestScore, safeSolved),
      bestPacePerMin: Math.max(prevSprint.bestPacePerMin, pacePerMin),
      lastScore: safeSolved,
      lastPacePerMin: pacePerMin,
      bestHundredMs: (modeId === milestoneModeId && completedTarget)
        ? (prevSprint.bestHundredMs > 0 ? Math.min(prevSprint.bestHundredMs, safeElapsedMs) : safeElapsedMs)
        : prevSprint.bestHundredMs,
      bestTimeMs: nextBestTimeMs,
      lastTimeMs: safeElapsedMs
    };

    const starterIds = new Set(getStarterUnlockedIds(gameDef));
    const pendingUnlocks = [];
    if (modeId === milestoneModeId && completedTarget) {
      const ordered = (gameDef.companions || [])
        .slice()
        .sort((a, b) => (a.orderNum || 0) - (b.orderNum || 0));
      ordered.forEach(c => {
        if (starterIds.has(c.id) || isCompanionUnlocked(gameSave, c.id)) return;
        const qualifiesFirst = Boolean(c.unlockOnFirstCompletion);
        const qualifiesTime = typeof c.unlockTimeSec === 'number' && completedSec <= c.unlockTimeSec;
        if (qualifiesFirst || qualifiesTime) {
          gameSave.unlockedDragons.push(c.id);
          pendingUnlocks.push(c);
        }
      });
    }

    let starsEarned = completedTarget ? 3 : 1;
    const breakdown = [
      {
        label: `⏱️ Completed ${targetFacts}-Fact Race (${formatDurationClock(completedSec)})`,
        val: `+${starsEarned} ⭐`
      }
    ];
    if (completedTarget && completedSec <= modeGoalSec) {
      starsEarned += 1;
      breakdown.push({
        label: `🎯 Beat Target Goal (≤ ${formatDurationClock(modeGoalSec)}!)`,
        val: '+1 ⭐'
      });
    }
    if (isNewBestTime) {
      starsEarned += 1;
      breakdown.push({
        label: '⚡ New Personal Best Time!',
        val: '+1 ⭐'
      });
    }
    if (pendingUnlocks.length > 0) {
      starsEarned += 2;
      breakdown.push({
        label: gameDef.mixBonusLabel || '⚔️ New Speed Milestone Unlocked!',
        val: '+2 ⭐'
      });
    }

    gameSave.stars += starsEarned;
    gameSave.totalSolved += safeSolved;
    gameSave.modeStarsEarned[modeId] = (gameSave.modeStarsEarned[modeId] || 0) + starsEarned;

    const prevMode = gameSave.modeStats[modeId] || {
      rounds: 0,
      bestFirstTry: 0,
      totalFirstTry: 0,
      totalQuestions: 0,
      lastPlayedAt: 0
    };
    prevMode.rounds += 1;
    prevMode.bestFirstTry = Math.max(prevMode.bestFirstTry, safeSolved);
    prevMode.totalFirstTry += safeSolved;
    prevMode.totalQuestions += safeAttempted;
    prevMode.lastPlayedAt = now;
    gameSave.modeStats[modeId] = prevMode;

    return {
      starsEarned,
      breakdown,
      pendingUnlocks,
      pacePerMin,
      completedSec,
      prevBestScore: prevSprint.bestScore,
      prevBestPacePerMin: prevSprint.bestPacePerMin,
      prevBestTimeMs,
      isNewBestScore,
      isNewBestPace,
      isNewBestTime
    };
  }

  const safeElapsedMs = Math.max(0, Number(elapsedMs) || 0);
  const safeHundredthMs = Math.max(0, Number(hundredthFactMs) || 0);
  const effectiveDurationSec = safeElapsedMs > 0 ? Math.max(1, safeElapsedMs / 1000) : safeDuration;
  const pacePerMin = Math.round((safeSolved / (effectiveDurationSec / 60)) * 100) / 100;

  const goalFacts = gameDef.grandPrizeGoalFacts || 100;
  const completionMs = safeSolved >= goalFacts
    ? (safeHundredthMs > 0 ? safeHundredthMs : (safeElapsedMs > 0 ? safeElapsedMs : safeDuration * 1000))
    : 0;

  const isNewBestScore = safeSolved > prevSprint.bestScore;
  const isNewBestPace = pacePerMin > prevSprint.bestPacePerMin && safeSolved > 0;
  const isNewBestHundredMs = completionMs > 0 && (prevSprint.bestHundredMs <= 0 || completionMs < prevSprint.bestHundredMs);

  gameSave.sprintStats[modeId] = {
    bestScore: Math.max(prevSprint.bestScore, safeSolved),
    bestPacePerMin: Math.max(prevSprint.bestPacePerMin, pacePerMin),
    lastScore: safeSolved,
    lastPacePerMin: pacePerMin,
    bestHundredMs: completionMs > 0
      ? (prevSprint.bestHundredMs > 0 ? Math.min(prevSprint.bestHundredMs, completionMs) : completionMs)
      : prevSprint.bestHundredMs,
    bestTimeMs: prevSprint.bestTimeMs || 0,
    lastTimeMs: prevSprint.lastTimeMs || 0
  };

  let starsEarned = safeSolved >= 1 ? 3 : 1;
  const breakdown = [
    {
      label: `⏱️ Completed ${formatDurationClock(effectiveDurationSec)} Fluency Sprint`,
      val: `+${starsEarned} ⭐`
    }
  ];

  if (pacePerMin >= 12) {
    starsEarned += 1;
    breakdown.push({ label: `⚡ Strong Speed (${pacePerMin.toFixed(1)} facts/min)`, val: '+1 ⭐' });
  }
  if (pacePerMin >= 20) {
    starsEarned += 1;
    breakdown.push({ label: '🚀 5-Minute Fluency Pace (20+ facts/min!)', val: '+1 ⭐' });
  }
  if (pacePerMin >= 25) {
    starsEarned += 1;
    breakdown.push({ label: '🔥 4-Minute Goal Pace (25+ facts/min!)', val: '+1 ⭐' });
  }
  if (pacePerMin >= 33.33) {
    starsEarned += 1;
    breakdown.push({ label: '🐾 Sub-3:00 Warrior Pace (33+ facts/min!)', val: '+1 ⭐' });
  }
  if (pacePerMin >= 50) {
    starsEarned += 1;
    breakdown.push({ label: '🌌 2-Minute StarClan Pace (50+ facts/min!)', val: '+1 ⭐' });
  }
  if (modeId === gameDef.grandPrizeModeId && safeSolved >= goalFacts) {
    if (gameDef.goalDurationSec && completionMs > 0 && completionMs <= gameDef.goalDurationSec * 1000) {
      starsEarned += 3;
      breakdown.push({
        label: gameDef.mixBonusLabel || '⚡ Under-4:00 100-Fact Champion Bonus',
        val: '+3 ⭐'
      });
    } else {
      starsEarned += 2;
      breakdown.push({
        label: '⚡ 100-Fact Mastery Bonus',
        val: '+2 ⭐'
      });
    }
  }

  gameSave.stars += starsEarned;
  gameSave.totalSolved += safeSolved;
  gameSave.modeStarsEarned[modeId] = (gameSave.modeStarsEarned[modeId] || 0) + starsEarned;

  const prevMode = gameSave.modeStats[modeId] || {
    rounds: 0,
    bestFirstTry: 0,
    totalFirstTry: 0,
    totalQuestions: 0,
    lastPlayedAt: 0
  };
  prevMode.rounds += 1;
  prevMode.bestFirstTry = Math.max(prevMode.bestFirstTry, safeSolved);
  prevMode.totalFirstTry += safeSolved;
  prevMode.totalQuestions += safeAttempted;
  prevMode.lastPlayedAt = now;
  gameSave.modeStats[modeId] = prevMode;

  const maxSec = gameDef.grandPrizeDurationSec || 300;
  const pendingUnlocks = [];
  const milestones = getSprintMilestones(gameDef);
  if (modeId === gameDef.grandPrizeModeId && safeSolved >= goalFacts) {
    if (milestones.length > 0) {
      for (const m of milestones) {
        if (completionMs > 0 && completionMs <= m.milestoneSec * 1000 && !isCompanionUnlocked(gameSave, m.id)) {
          gameSave.unlockedDragons.push(m.id);
          pendingUnlocks.push(m);
        }
      }
    } else if (
      gameDef.grandPrizeId &&
      safeDuration <= maxSec &&
      !isCompanionUnlocked(gameSave, gameDef.grandPrizeId)
    ) {
      gameSave.unlockedDragons.push(gameDef.grandPrizeId);
      const prize = (gameDef.companions || []).find(c => c.id === gameDef.grandPrizeId);
      if (prize) pendingUnlocks.push(prize);
    }
  }

  return {
    starsEarned,
    breakdown,
    pendingUnlocks,
    pacePerMin,
    completionMs,
    prevBestScore: prevSprint.bestScore,
    prevBestPacePerMin: prevSprint.bestPacePerMin,
    isNewBestScore,
    isNewBestPace,
    isNewBestHundredMs
  };
}
