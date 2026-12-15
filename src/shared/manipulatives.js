import { escapeHtml } from './dom.js';
import { gcd } from './math.js';

export function renderSieveDrawerHTML(sieveCrossed) {
  let cells = '<div class="sieve-grid">';
  for (let n = 1; n <= 100; n++) {
    const crossed = sieveCrossed && sieveCrossed.has(n) ? 'crossed' : '';
    cells += `<button type="button" class="sieve-cell ${crossed}" data-action="toggle-sieve-num" data-num="${n}">${n}</button>`;
  }
  cells += '</div><div style="font-size:0.74rem; color:var(--ink-500); margin-top:3px;">Tap numbers to cross out suspects!</div>';
  return cells;
}

export function renderTenFrameDrawerHTML(counterStates) {
  const states = Array.isArray(counterStates) ? counterStates : new Array(20).fill(0);
  let greenCount = 0;
  let goldCount = 0;
  states.forEach(s => {
    if (s === 1) greenCount++;
    else if (s === 2) goldCount++;
  });

  const renderFrame = (offset) => {
    let cells = '';
    for (let i = 0; i < 10; i++) {
      const idx = offset + i;
      const st = states[idx] || 0;
      const dot = st === 1
        ? '<span class="tf-dot green"></span>'
        : (st === 2 ? '<span class="tf-dot gold"></span>' : '');
      cells += `<button type="button" class="tenframe-interactive-cell" data-action="toggle-tenframe-cell" data-index="${idx}" data-state="${st}" aria-label="Counter ${idx + 1}">${dot}</button>`;
    }
    return `<div class="ten-frame-grid">${cells}</div>`;
  };

  return `
    <div class="tenframe-drawer">
      <div class="ten-frames-row">
        ${renderFrame(0)}
        ${renderFrame(10)}
      </div>
      <div class="tenframe-toolbar">
        <span>🟢 ${greenCount} + 🟡 ${goldCount} = <strong>${greenCount + goldCount}</strong> counters</span>
        <button type="button" class="tenframe-clear-btn" data-action="clear-tenframe">Clear Counters</button>
      </div>
    </div>
  `;
}

export function buildStaticTenFrameHTML({ green = 0, red = 0, gold = 0, crossed = 0, qmark = 0, totalSlots = 10 }) {
  const slots = [];
  for (let i = 0; i < red; i++) slots.push('<span class="tf-dot red"></span>');
  for (let i = 0; i < green; i++) slots.push('<span class="tf-dot green"></span>');
  for (let i = 0; i < gold; i++) slots.push('<span class="tf-dot gold"></span>');
  for (let i = 0; i < crossed; i++) slots.push('<span class="tf-dot crossed">✕</span>');
  for (let i = 0; i < qmark; i++) slots.push('<span class="tf-dot qmark"></span>');
  while (slots.length < totalSlots) slots.push('');

  const framesCount = totalSlots > 10 ? 2 : 1;
  let html = '<div class="ten-frames-row">';
  for (let f = 0; f < framesCount; f++) {
    html += '<div class="ten-frame-grid">';
    for (let i = 0; i < 10; i++) {
      html += `<div class="tf-cell">${slots[f * 10 + i] || ''}</div>`;
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}

export function buildNumberLineHTML(maxVal = 10, startVal = null, highlightVals = []) {
  const hi = new Set(highlightVals);
  let html = '<div class="numberline-strip" aria-hidden="true">';
  for (let n = 0; n <= maxVal; n++) {
    const cls = n === startVal ? 'start' : (hi.has(n) ? 'hop' : '');
    html += `<span class="nl-tick ${cls}">${n}</span>`;
  }
  html += '</div>';
  return html;
}

/**
 * Make-a-Ten Addition Bond:
 * [ a ] + [ b ] where [ b ] splits via SVG lines into [ partToTen ] and [ leftoverPart ],
 * with a blue dashed badge grouping a and partToTen labeled "Makes 10!".
 */
export function buildMakeTenAddBondHTML({ a, b, partToTen, leftoverPart, hidePart = null }) {
  const leftVal = (hidePart === 'left' || hidePart === 'both') ? '?' : partToTen;
  const rightVal = (hidePart === 'right' || hidePart === 'both') ? '?' : leftoverPart;
  return `
    <div class="iready-bond-card" aria-label="Break apart ${b} to make 10">
      <div class="bond-top-row">
        <div class="bond-ten-group">
          <span class="bond-make10-badge">Makes 10!</span>
          <span class="bond-num-box primary">${a}</span>
          <span class="bond-op">+</span>
          <span class="bond-part-anchor">
            <span class="bond-num-box">${b}</span>
            <svg class="bond-lines-svg" viewBox="0 0 110 34" aria-hidden="true">
              <line x1="55" y1="2" x2="22" y2="32" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>
              <line x1="55" y1="2" x2="88" y2="32" stroke="#64748B" stroke-width="3" stroke-linecap="round"/>
            </svg>
            <div class="bond-children-row">
              <span class="bond-split-box ${leftVal === '?' ? 'mystery' : 'ten-partner'}">${leftVal}</span>
              <span class="bond-split-box ${rightVal === '?' ? 'mystery' : ''}">${rightVal}</span>
            </div>
          </span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Use-a-Ten Subtraction Bond:
 * teen - [ sub ] where [ sub ] branches to [ partToTen ] ("to make 10") and [ leftoverPart ] ("left").
 */
export function buildUseTenSubBondHTML({ teen, sub, partToTen, leftoverPart, hidePart = null }) {
  const leftVal = (hidePart === 'left' || hidePart === 'both') ? '?' : partToTen;
  const rightVal = (hidePart === 'right' || hidePart === 'both') ? '?' : leftoverPart;
  return `
    <div class="iready-bond-card" aria-label="Break apart ${sub} to subtract to 10">
      <div class="bond-top-row">
        <span class="bond-num-box primary">${teen}</span>
        <span class="bond-op">−</span>
        <span class="bond-part-anchor">
          <span class="bond-num-box">${sub}</span>
          <svg class="bond-lines-svg" viewBox="0 0 120 34" aria-hidden="true">
            <line x1="60" y1="2" x2="26" y2="32" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>
            <line x1="60" y1="2" x2="94" y2="32" stroke="#EA580C" stroke-width="3" stroke-linecap="round"/>
          </svg>
          <div class="bond-children-row wide">
            <div class="bond-child-col">
              <span class="bond-split-box ${leftVal === '?' ? 'mystery' : 'ten-partner'}">${leftVal}</span>
              <span class="bond-caption">to make 10</span>
            </div>
            <div class="bond-child-col">
              <span class="bond-split-box ${rightVal === '?' ? 'mystery' : 'leftover'}">${rightVal}</span>
              <span class="bond-caption">left</span>
            </div>
          </div>
        </span>
      </div>
    </div>
  `;
}

/**
 * Make-a-Ten Counter Slide visual:
 * 10-frame with `a` red counters, `(10 - a)` yellow counters inside remaining slots,
 * plus dotted slide indicators below showing those moved up from `b` yellow counters,
 * leaving `a + b - 10` yellow counters below the frame.
 */
export function buildMakeTenCounterSlideHTML(a, b) {
  const toTen = Math.max(0, 10 - a);
  const leftover = Math.max(0, a + b - 10);

  let frameCells = '';
  for (let i = 0; i < 10; i++) {
    if (i < a) {
      frameCells += '<div class="tf-cell"><span class="tf-dot red"></span></div>';
    } else {
      frameCells += '<div class="tf-cell slide-filled"><span class="tf-dot gold"></span></div>';
    }
  }

  let movedRow = '';
  for (let i = 0; i < toTen; i++) {
    movedRow += '<span class="slide-ghost-wrap"><span class="tf-dot ghost"></span><span class="slide-arrow">↗</span></span>';
  }
  let leftoverRow = '';
  for (let i = 0; i < leftover; i++) {
    leftoverRow += '<span class="tf-dot gold"></span>';
  }

  return `
    <div class="counter-slide-box">
      <div class="ten-frame-grid">${frameCells}</div>
      <div class="slide-below-row">
        ${movedRow}
        ${leftoverRow ? `<span class="slide-divider">|</span>${leftoverRow}` : ''}
      </div>
      <div class="slide-caption">Slide <strong>${toTen}</strong> yellow into the frame to make <strong>10</strong>, with <strong>${leftover}</strong> below → <strong>10 + ${leftover}</strong></div>
    </div>
  `;
}

/**
 * Use-a-Ten Stacked Double 10-Frame Subtraction visual:
 * Top frame: 10 red counters (last `sub - (teen - 10)` crossed out).
 * Bottom frame: `teen - 10` red counters (all crossed out first to reach 10).
 */
export function buildUseTenSubFramesHTML(teen, sub) {
  const ones = Math.max(0, teen - 10);
  const crossTop = Math.max(0, sub - ones);
  const keepTop = Math.max(0, 10 - crossTop);

  let topCells = '';
  for (let i = 0; i < 10; i++) {
    if (i < keepTop) {
      topCells += '<div class="tf-cell"><span class="tf-dot red"></span></div>';
    } else {
      topCells += '<div class="tf-cell"><span class="tf-dot crossed">✕</span></div>';
    }
  }

  let botCells = '';
  for (let i = 0; i < 10; i++) {
    if (i < ones) {
      botCells += '<div class="tf-cell"><span class="tf-dot crossed">✕</span></div>';
    } else {
      botCells += '<div class="tf-cell"></div>';
    }
  }

  return `
    <div class="sub-frames-stack">
      <div class="ten-frame-grid">${topCells}</div>
      <div class="ten-frame-grid">${botCells}</div>
      <div class="slide-caption">Cross out <strong>${ones}</strong> to get to 10, then cross out <strong>${crossTop}</strong> more!</div>
    </div>
  `;
}

/**
 * Contiguous boxed horizontal Number Path with inline SVG curved jump arcs above.
 */
export function buildNumberPathHopsHTML({
  min = 1,
  max = 20,
  start,
  mid = 10,
  end,
  showEndQuestion = false,
  benchmarkAfter10 = false
}) {
  const count = max - min + 1;
  const colW = 40;
  const svgW = count * colW;
  const svgH = 54;

  const xOf = (val) => ((val - min) + 0.5) * colW;
  const hasArcs = typeof start === 'number' && typeof end === 'number';

  let arcsSVG = '';
  if (hasArcs) {
    const xStart = xOf(start);
    const xMid = xOf(mid);
    const xEnd = xOf(end);
    const diff1 = mid - start;
    const diff2 = end - mid;

    if (diff1 !== 0) {
      const lbl1 = diff1 > 0 ? `+${diff1}` : `${diff1}`;
      const cx1 = (xStart + xMid) / 2;
      arcsSVG += `
        <path d="M ${xStart} 48 Q ${cx1} 8 ${xMid} 48" fill="none" stroke="#0284C7" stroke-width="3" stroke-linecap="round"/>
        <polygon points="${xMid},48 ${xMid + (diff1 < 0 ? 6 : -6)},41 ${xMid + (diff1 < 0 ? 1 : -1)},39" fill="#0284C7"/>
        <rect x="${cx1 - 15}" y="2" width="30" height="17" rx="8" fill="#E0F2FE" stroke="#0284C7" stroke-width="1.5"/>
        <text x="${cx1}" y="14" text-anchor="middle" font-size="11" font-weight="900" fill="#0369A1">${lbl1}</text>
      `;
    }

    if (diff2 !== 0) {
      const lbl2 = diff2 > 0 ? `+${diff2}` : `${diff2}`;
      const cx2 = (xMid + xEnd) / 2;
      arcsSVG += `
        <path d="M ${xMid} 48 Q ${cx2} 14 ${xEnd} 48" fill="none" stroke="#EA580C" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round"/>
        <polygon points="${xEnd},48 ${xEnd + (diff2 < 0 ? 6 : -6)},41 ${xEnd + (diff2 < 0 ? 1 : -1)},39" fill="#EA580C"/>
        <rect x="${cx2 - 15}" y="6" width="30" height="17" rx="8" fill="#FFEDD5" stroke="#EA580C" stroke-width="1.5"/>
        <text x="${cx2}" y="18" text-anchor="middle" font-size="11" font-weight="900" fill="#C2410C">${lbl2}</text>
      `;
    }
  }

  let tilesHTML = '';
  for (let n = min; n <= max; n++) {
    const classes = ['np-tile'];
    if (n === start) classes.push('np-start');
    if (n === mid) classes.push('np-mid');
    if (n === end) classes.push(showEndQuestion ? 'np-end-q' : 'np-end');
    if (benchmarkAfter10 && n === 10) classes.push('np-ten-divider');
    const display = (n === end && showEndQuestion) ? '?' : n;
    tilesHTML += `<div class="${classes.join(' ')}" title="${n}">${display}</div>`;
  }

  return `
    <div class="number-path-wrap">
      ${hasArcs ? `<svg class="number-path-arcs" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true">${arcsSVG}</svg>` : ''}
      <div class="number-path-row" style="grid-template-columns: repeat(${count}, 1fr);">
        ${tilesHTML}
      </div>
    </div>
  `;
}

const CROSS_DIR_BADGES = {
  top: '↑ −10',
  bottom: '↓ +10',
  left: '← −1',
  right: '→ +1'
};

const CROSS_POS_ARIA = {
  top: 'Top square (10 less)',
  left: 'Left square (1 less)',
  center: 'Middle square',
  right: 'Right square (1 more)',
  bottom: 'Bottom square (10 more)'
};

/**
 * 100-Chart / 120-Chart 5-cell Cross Cutout Puzzle.
 */
export function buildCrossPuzzleHTML({
  center,
  givenPositions = [],
  blankSlots = [],
  singleMainSlotPos = null,
  showDirectionBadges = false,
  highlightCenterFirst = false,
  overrideValues = {}
}) {
  const trueVals = {
    top: center - 10,
    left: center - 1,
    center,
    right: center + 1,
    bottom: center + 10
  };
  const givenSet = new Set(givenPositions);
  const blankSet = new Set(blankSlots);

  const badgeFor = (pos) => {
    if (highlightCenterFirst && pos === 'center') {
      return '<span class="cross-dir-tag center-first-tag">1st: Middle</span>';
    }
    if (showDirectionBadges && CROSS_DIR_BADGES[pos]) {
      return `<span class="cross-dir-tag">${CROSS_DIR_BADGES[pos]}</span>`;
    }
    return '';
  };

  const renderCell = (pos) => {
    if (givenSet.has(pos)) {
      const val = overrideValues[pos] !== undefined ? overrideValues[pos] : trueVals[pos];
      return `<div class="cross-cell pos-${pos} given">${val}</div>`;
    }
    if (singleMainSlotPos === pos) {
      return `<div id="slot-main" class="cross-cell pos-${pos} blank answer-slot active">${badgeFor(pos)}<span class="cross-slot-val">?</span></div>`;
    }
    if (blankSet.has(pos)) {
      const isFirst = blankSlots[0] === pos;
      return `<button type="button" id="mslot-${pos}" class="cross-cell pos-${pos} blank answer-slot ${isFirst ? 'active' : ''}" data-action="focus-multi-slot" data-slot="${pos}" aria-label="${escapeHtml(CROSS_POS_ARIA[pos] || pos)}">${badgeFor(pos)}<span class="cross-slot-val">?</span></button>`;
    }
    return '<div class="cross-spacer"></div>';
  };

  return `
    <div class="chart-cross-wrap">
      <div class="chart-cross-grid">
        <div class="cross-spacer"></div>
        ${renderCell('top')}
        <div class="cross-spacer"></div>
        ${renderCell('left')}
        ${renderCell('center')}
        ${renderCell('right')}
        <div class="cross-spacer"></div>
        ${renderCell('bottom')}
        <div class="cross-spacer"></div>
      </div>
    </div>
  `;
}

/**
 * Contiguous 2- or 3-cell vertical column or horizontal row cutout from a 100/120-chart.
 */
export function buildChartStripHTML({ cells, orientation = 'vertical', arrowBadge = '', captionHTML = '' }) {
  const cellsHTML = (cells || []).map(cell => {
    if (cell.val !== undefined && cell.val !== null) {
      return `<div class="strip-cell given">${cell.val}</div>`;
    }
    const badgeHTML = cell.badge ? `<span class="cross-dir-tag">${escapeHtml(cell.badge)}</span>` : '';
    if (cell.slotId) {
      return `<div id="${escapeHtml(cell.slotId)}" class="strip-cell blank answer-slot active">${badgeHTML}<span class="cross-slot-val">?</span></div>`;
    }
    if (cell.multiSlotId) {
      const sid = escapeHtml(cell.multiSlotId);
      const aria = escapeHtml(cell.ariaLabel || cell.badge || cell.multiSlotId);
      return `<button type="button" id="mslot-${sid}" class="strip-cell blank answer-slot ${cell.active ? 'active' : ''}" data-action="focus-multi-slot" data-slot="${sid}" aria-label="${aria}">${badgeHTML}<span class="cross-slot-val">?</span></button>`;
    }
    return '';
  }).join('');

  return `
    <div class="chart-strip-wrap">
      ${arrowBadge ? `<div class="chart-strip-badge">${escapeHtml(arrowBadge)}</div>` : ''}
      <div class="chart-strip-grid ${orientation === 'horizontal' ? 'horizontal' : 'vertical'}">
        ${cellsHTML}
      </div>
      ${captionHTML ? `<div class="slide-caption">${captionHTML}</div>` : ''}
    </div>
  `;
}

/**
 * 3x3 window cutout from a 100-chart with 1 mystery square (`#slot-main`).
 */
export function buildMiniWindow3x3HTML({ topLeft, givenNums, mysteryNum, blankPosLabel = 'Mystery Square' }) {
  const givenSet = Array.isArray(givenNums) ? new Set(givenNums) : null;
  let cellsHTML = '';
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const n = topLeft + dr * 10 + dc;
      if (n === mysteryNum) {
        cellsHTML += `<div id="slot-main" class="mini-win-cell blank answer-slot active" aria-label="${escapeHtml(blankPosLabel)}"><span class="cross-slot-val">?</span></div>`;
      } else if (!givenSet || givenSet.has(n)) {
        cellsHTML += `<div class="mini-win-cell given">${n}</div>`;
      } else {
        cellsHTML += '<div class="mini-win-cell blank-muted">•</div>';
      }
    }
  }
  return `
    <div class="mini-window-wrap">
      <div class="mini-window-3x3">${cellsHTML}</div>
    </div>
  `;
}

/**
 * Interactive 10-column 1..100 or 1..120 chart helper drawer with clue highlights & cross spotlighting.
 */
export function renderHundredsChartDrawerHTML({ maxNum = 100, spotlightNum = null, clueNums = [] }) {
  const clueSet = new Set(Array.isArray(clueNums) ? clueNums : []);
  const s = (typeof spotlightNum === 'number' && Number.isInteger(spotlightNum) && spotlightNum >= 1 && spotlightNum <= maxNum)
    ? spotlightNum
    : null;

  const up = s !== null && s - 10 >= 1 ? s - 10 : null;
  const down = s !== null && s + 10 <= maxNum ? s + 10 : null;
  const left = s !== null && (s - 1) % 10 !== 0 && s - 1 >= 1 ? s - 1 : null;
  const right = s !== null && s % 10 !== 0 && s + 1 <= maxNum ? s + 1 : null;

  let cellsHTML = '';
  for (let n = 1; n <= maxNum; n++) {
    const cls = ['hc-cell'];
    if (clueSet.has(n)) cls.push('is-clue');
    if (n === s) cls.push('spot-center');
    else if (n === up) cls.push('spot-up');
    else if (n === down) cls.push('spot-down');
    else if (n === left || n === right) cls.push('spot-side');
    cellsHTML += `<button type="button" class="${cls.join(' ')}" data-action="spotlight-chart-num" data-num="${n}">${n}</button>`;
  }

  let captionHTML;
  if (s === null) {
    captionHTML = '✨ Gold boxes show your puzzle clues! Tap any number to light up its + Cross neighbors!';
  } else {
    const parts = [
      up !== null ? `↑ ${up} (−10)` : '↑ top edge',
      left !== null ? `← ${left} (−1)` : '← row edge',
      right !== null ? `→ ${right} (+1)` : '→ row edge',
      down !== null ? `↓ ${down} (+10)` : '↓ bottom edge'
    ];
    captionHTML = `<strong>Cross at ${s}:</strong> ${parts.join(' • ')}`;
  }

  return `
    <div class="hundreds-chart-drawer">
      <div class="hc-grid">${cellsHTML}</div>
      <div class="hc-caption">${captionHTML}</div>
    </div>
  `;
}

/**
 * Interactive Pack & Slice Lab drawer for division & leftovers word problems.
 * Lets learners pack full groups one at a time (separating Groups vs. Total Packed
 * vs. Leftovers) and optionally slice leftover items into equal fractional parts.
 */
export function renderPackLabDrawerHTML(packLab, packedGroups = 0, sliced = false) {
  if (!packLab || typeof packLab !== 'object') return '';
  const total = Math.max(1, Number(packLab.total) || 1);
  const groupSize = Math.max(1, Number(packLab.groupSize) || 1);
  const itemLabel = escapeHtml(packLab.itemLabel || 'items');
  const groupLabel = escapeHtml(packLab.groupLabel || 'groups');
  const itemEmoji = escapeHtml(packLab.itemEmoji || '●');
  const canSlice = packLab.canSlice !== false;

  const maxFull = Math.floor(total / groupSize);
  const groups = Math.max(0, Math.min(maxFull, Math.floor(Number(packedGroups) || 0)));
  const packed = groups * groupSize;
  const unpacked = total - packed;
  const allPacked = groups === maxFull;
  const remainder = total % groupSize;

  let boxesHTML = '';
  for (let g = 1; g <= groups; g++) {
    let dots = '';
    for (let i = 0; i < groupSize; i++) {
      dots += '<span class="pack-lab-dot packed"></span>';
    }
    boxesHTML += `
      <div class="pack-lab-box" aria-label="Group ${g} of ${groupSize}">
        <div class="pack-lab-box-head">#${g} <span>(${g * groupSize})</span></div>
        <div class="pack-lab-dots">${dots}</div>
      </div>
    `;
  }

  let unpackedVisualHTML = '';
  if (unpacked === 0) {
    unpackedVisualHTML = '<span class="pack-lab-empty-note">0 unpacked — none left over!</span>';
  } else if (unpacked <= 24) {
    let uDots = '';
    for (let i = 0; i < unpacked; i++) {
      uDots += `<span class="pack-lab-dot ${allPacked ? 'leftover' : 'unpacked'}"></span>`;
    }
    unpackedVisualHTML = `<div class="pack-lab-dots leftover-dots">${uDots}</div>`;
  } else {
    let previewDots = '';
    for (let i = 0; i < 12; i++) {
      previewDots += '<span class="pack-lab-dot unpacked"></span>';
    }
    unpackedVisualHTML = `
      <div class="pack-lab-dots leftover-dots">${previewDots}<span class="pack-lab-more-badge">+${unpacked - 12} more</span></div>
    `;
  }

  let sliceHTML = '';
  if (sliced && allPacked && remainder > 0 && canSlice) {
    const g = gcd(remainder, groupSize);
    const simpNum = remainder / g;
    const simpDen = groupSize / g;
    const barW = 72;
    const barH = 28;
    const gap = 10;
    const svgW = Math.max(180, remainder * (barW + gap) + 16);
    let barsSVG = '';
    for (let i = 0; i < remainder; i++) {
      const x = 8 + i * (barW + gap);
      const segW = barW / simpDen;
      barsSVG += `<rect x="${x}" y="8" width="${barW}" height="${barH}" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>`;
      // Shade one slice on the first simpNum bars (or simpNum slices total)
      for (let s = 0; s < simpDen; s++) {
        const sx = x + s * segW;
        const isShaded = (i === 0 && s < simpNum) || (simpNum > simpDen ? false : false);
        if (isShaded) {
          barsSVG += `<rect x="${sx.toFixed(1)}" y="8" width="${segW.toFixed(1)}" height="${barH}" rx="3" fill="#0D9488" opacity="0.72"/>`;
        }
        if (s > 0) {
          barsSVG += `<line x1="${sx.toFixed(1)}" y1="8" x2="${sx.toFixed(1)}" y2="${8 + barH}" stroke="#92400E" stroke-width="1.6" stroke-dasharray="3 2"/>`;
        }
      }
      barsSVG += `<rect x="${x}" y="8" width="${barW}" height="${barH}" rx="6" fill="none" stroke="#B45309" stroke-width="2"/>`;
    }
    const simplifiedNote = g > 1
      ? ` = <strong>${simpNum}/${simpDen}</strong> each!`
      : ' each!';
    sliceHTML = `
      <div class="pack-lab-slice-box">
        <div class="pack-lab-slice-title">✂️ Slicing ${remainder} leftover ${itemLabel} among ${groupSize}:</div>
        <svg class="pack-lab-slice-svg" viewBox="0 0 ${svgW} 44" role="img" aria-label="Sliced leftovers showing ${simpNum}/${simpDen}">
          ${barsSVG}
        </svg>
        <div class="pack-lab-slice-caption">
          Each leftover cut into <strong>${simpDen}</strong> equal parts → <strong>${remainder}/${groupSize}</strong>${simplifiedNote}
        </div>
      </div>
    `;
  }

  return `
    <div class="pack-lab-drawer" role="region" aria-label="Pack and Slice Visualizer">
      <div class="pack-lab-stats">
        <span class="pack-lab-pill total">${itemEmoji} Total: <strong>${total}</strong></span>
        <span class="pack-lab-pill groups">📦 Full ${groupLabel}: <strong>${groups}</strong></span>
        <span class="pack-lab-pill packed">✓ Packed: <strong>${groups} × ${groupSize} = ${packed}</strong></span>
        <span class="pack-lab-pill ${allPacked ? 'leftover' : 'unpacked'}">${allPacked ? '🌟 Left Over' : '⏳ Unpacked'}: <strong>${unpacked}</strong></span>
      </div>

      ${groups > 0
        ? `<div class="pack-lab-groups">${boxesHTML}</div>`
        : `<div class="pack-lab-start-hint">Tap <strong>+ Pack 1 Group</strong> to fill containers of <strong>${groupSize}</strong> one by one!</div>`}

      <div class="pack-lab-leftover-tray ${allPacked ? 'is-final' : ''}">
        <div class="pack-lab-tray-title">
          ${allPacked
            ? `🌟 Leftover Tray: <strong>${total} − ${packed} = ${unpacked}</strong> ${itemLabel} left (smaller than ${groupSize}!)`
            : `Unpacked Pile: <strong>${unpacked}</strong> ${itemLabel} remaining (each group holds ${groupSize})`}
        </div>
        ${unpackedVisualHTML}
      </div>

      ${sliceHTML}

      <div class="pack-lab-toolbar">
        <button type="button" class="pack-lab-btn primary" data-action="pack-lab-add" ${groups >= maxFull ? 'disabled' : ''}>+ Pack 1 Group of ${groupSize}</button>
        <button type="button" class="pack-lab-btn" data-action="pack-lab-sub" ${groups <= 0 ? 'disabled' : ''}>− Unpack 1</button>
        <button type="button" class="pack-lab-btn accent" data-action="pack-lab-fill" ${groups >= maxFull ? 'disabled' : ''}>⚡ Pack All Full</button>
        <button type="button" class="pack-lab-btn" data-action="pack-lab-reset" ${groups === 0 && !sliced ? 'disabled' : ''}>Reset</button>
        ${allPacked && remainder > 0 && canSlice
          ? `<button type="button" class="pack-lab-btn slice ${sliced ? 'active' : ''}" data-action="pack-lab-slice">${sliced ? '✂️ Hide Slices' : '✂️ Slice Leftovers into Fractions'}</button>`
          : ''}
      </div>
    </div>
  `;
}
