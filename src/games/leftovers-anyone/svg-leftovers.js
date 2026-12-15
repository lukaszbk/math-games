import { escapeHtml } from '../../shared/dom.js';
import { gcd } from '../../shared/math.js';

const UNICODE_FRACTIONS = {
  '1/2': '½',
  '1/3': '⅓',
  '2/3': '⅔',
  '1/4': '¼',
  '3/4': '¾',
  '1/5': '⅕',
  '2/5': '⅖',
  '3/5': '⅗',
  '4/5': '⅘',
  '1/6': '⅙',
  '5/6': '⅚',
  '1/8': '⅛',
  '3/8': '⅜',
  '5/8': '⅝',
  '7/8': '⅞'
};

export function simplifyFraction(num, den) {
  const g = gcd(num, den);
  return { num: num / g, den: den / g, divisor: g };
}

export function formatFractionPretty(num, den) {
  const key = `${num}/${den}`;
  return UNICODE_FRACTIONS[key] || key;
}

export function formatMixedNumber(whole, num, den, { simplify = true } = {}) {
  if (!num) return String(whole);
  const f = simplify ? simplifyFraction(num, den) : { num, den };
  return `${whole} ${formatFractionPretty(f.num, f.den)}`;
}

export function buildAnswerBarHTML({ label, unit = '', slotId = 'slot-main' }) {
  return `
    <div class="lo-answer-bar">
      <span class="lo-answer-lbl">${escapeHtml(label)}</span>
      <span id="${escapeHtml(slotId)}" class="answer-slot active">?</span>
      ${unit ? `<span class="lo-unit-pill">${escapeHtml(unit)}</span>` : ''}
    </div>
  `;
}

const CONTAINER_STYLES = {
  van: { fill: '#E0F2FE', stroke: '#0284C7', header: '#0369A1', dot: '#0284C7', icon: '🚐' },
  box: { fill: '#FEF3C7', stroke: '#D97706', header: '#92400E', dot: '#D97706', icon: '📦' },
  plate: { fill: '#FCE7F3', stroke: '#DB2777', header: '#9D174D', dot: '#EC4899', icon: '🧁' },
  row: { fill: '#EDE9FE', stroke: '#7C3AED', header: '#5B21B6', dot: '#7C3AED', icon: '🪑' },
  page: { fill: '#DCFCE7', stroke: '#16A34A', header: '#166534', dot: '#16A34A', icon: '🖼️' },
  pack: { fill: '#FFEDD5', stroke: '#EA580C', header: '#9A3412', dot: '#EA580C', icon: '✏️' },
  bag: { fill: '#CCFBF1', stroke: '#0D9488', header: '#0F766E', dot: '#0D9488', icon: '🎒' },
  tent: { fill: '#E0E7FF', stroke: '#4F46E5', header: '#3730A3', dot: '#4F46E5', icon: '⛺' },
  person: { fill: '#ECFDF5', stroke: '#059669', header: '#065F46', dot: '#10B981', icon: '🧑' }
};

/**
 * Renders grouped visual containers (full groups of `groupSize`) plus the
 * glowing Leftover Tray (`remainder` items).
 */
export function buildGroupedContainersSVG({
  total,
  groupSize,
  quotient,
  remainder,
  containerKind = 'box',
  containerLabel = 'Group',
  itemLabel = 'items',
  mode = 'decide-round-drop'
}) {
  const st = CONTAINER_STYLES[containerKind] || CONTAINER_STYLES.box;
  const cols = Math.min(5, Math.max(3, Math.ceil(quotient / 2)));
  const rows = Math.ceil(quotient / cols);
  const cardW = 86;
  const cardH = 62;
  const gapX = 10;
  const gapY = 10;
  const padX = 14;
  const topY = 30;

  const gridW = cols * cardW + (cols - 1) * gapX;
  const gridH = rows * cardH + (rows - 1) * gapY;

  const trayH = mode === 'fill-next' ? 76 : 66;
  const svgW = Math.max(400, gridW + padX * 2);
  const trayY = topY + gridH + 14;
  const svgH = trayY + trayH + 12;

  const startX = (svgW - gridW) / 2;

  const drawDotsInCard = (x, y, count, maxCapacity, dotColor, showEmpty = false) => {
    const perRow = maxCapacity <= 4 ? maxCapacity : Math.ceil(maxCapacity / 2);
    const numRows = Math.ceil(maxCapacity / perRow);
    const dotR = maxCapacity >= 8 ? 5.2 : 6.2;
    const spacingX = Math.min(16, (cardW - 18) / Math.max(1, perRow - 1 || 1));
    const spacingY = numRows === 1 ? 0 : 15;
    let out = '';
    for (let i = 0; i < maxCapacity; i++) {
      const r = Math.floor(i / perRow);
      const c = i % perRow;
      const inThisRow = r === numRows - 1 ? maxCapacity - r * perRow : perRow;
      const rowW = (inThisRow - 1) * spacingX;
      const cx = x + cardW / 2 - rowW / 2 + c * spacingX;
      const cy = y + 36 + (numRows === 1 ? 6 : (r === 0 ? -1 : spacingY - 1));
      if (i < count) {
        out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR}" fill="${dotColor}" stroke="#FFFFFF" stroke-width="1.2"/>`;
      } else if (showEmpty) {
        out += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${dotR}" fill="#FFFFFF" stroke="#D97706" stroke-width="1.6" stroke-dasharray="2.5 2"/>`;
      }
    }
    return out;
  };

  let cardsSVG = '';
  for (let i = 0; i < quotient; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const x = startX + c * (cardW + gapX);
    const y = topY + r * (cardH + gapY);
    const badge = mode === 'pack-mystery' ? `${st.icon} ${groupSize}` : `${st.icon} #${i + 1}`;
    cardsSVG += `
      <g>
        <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="12" fill="${st.fill}" stroke="${st.stroke}" stroke-width="2"/>
        <text x="${x + cardW / 2}" y="${y + 17}" text-anchor="middle" font-size="11" font-weight="900" fill="${st.header}">${escapeHtml(badge)}</text>
        ${drawDotsInCard(x, y, groupSize, groupSize, st.dot, false)}
      </g>
    `;
  }

  // Top caption
  const topTitle = mode === 'pack-mystery'
    ? `Total: ${total} ${itemLabel} • Each ${containerLabel.toLowerCase()} holds ${groupSize}`
    : `${total} ${itemLabel} packed into ${quotient} full ${containerLabel.toLowerCase()}s of ${groupSize} (= ${quotient * groupSize} packed)`;

  // Bottom Leftover Tray
  const trayW = svgW - padX * 2;
  let trayInner = '';
  if (mode === 'fill-next') {
    const missing = groupSize - remainder;
    const slotW = Math.min(28, (trayW - 40) / groupSize);
    const rowW = (groupSize - 1) * slotW;
    const baseX = svgW / 2 - rowW / 2;
    for (let i = 0; i < groupSize; i++) {
      const cx = baseX + i * slotW;
      const cy = trayY + 48;
      if (i < remainder) {
        trayInner += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="9" fill="#F59E0B" stroke="#B45309" stroke-width="2"/>`;
      } else {
        trayInner += `
          <circle cx="${cx.toFixed(1)}" cy="${cy}" r="9" fill="#FFFFFF" stroke="#EA580C" stroke-width="2" stroke-dasharray="3 2"/>
          <text x="${cx.toFixed(1)}" y="${cy + 3.5}" text-anchor="middle" font-size="10" font-weight="900" fill="#EA580C">?</text>
        `;
      }
    }
    trayInner += `
      <text x="${svgW / 2}" y="${trayY + 21}" text-anchor="middle" font-size="11.5" font-weight="900" fill="#9A3412">
        Partial ${escapeHtml(containerLabel)}: ${remainder} filled • How many empty ? spots to reach ${groupSize}?
      </text>
    `;
    void missing;
  } else {
    const trayBg = mode === 'spotlight-remainder' ? '#FEF3C7' : '#FFFBEB';
    const trayStroke = mode === 'spotlight-remainder' ? '#D97706' : '#F59E0B';
    const dotSpace = 22;
    const dotsRowW = (remainder - 1) * dotSpace;
    const dotCenterX = mode === 'decide-round-drop' ? svgW * 0.36 : svgW / 2;
    let remDots = '';
    for (let i = 0; i < remainder; i++) {
      const cx = dotCenterX - dotsRowW / 2 + i * dotSpace;
      remDots += `<circle cx="${cx.toFixed(1)}" cy="${trayY + 44}" r="7.5" fill="#F59E0B" stroke="#B45309" stroke-width="1.8"/>`;
    }
    const trayLabel = mode === 'pack-mystery'
      ? `🌟 Leftover Tray (cannot make another full group of ${groupSize})`
      : (mode === 'spotlight-remainder'
        ? `🎯 Leftover Tray: ${total} − ${quotient * groupSize} = ? left over`
        : `🌟 ${remainder} Leftover ${itemLabel}`);
    trayInner = `
      <rect x="${padX}" y="${trayY}" width="${trayW}" height="${trayH}" rx="14" fill="${trayBg}" stroke="${trayStroke}" stroke-width="2.2" stroke-dasharray="6 4"/>
      <text x="${dotCenterX}" y="${trayY + 20}" text-anchor="middle" font-size="11.5" font-weight="900" fill="#92400E">${escapeHtml(trayLabel)}</text>
      ${remDots}
    `;
    if (mode === 'decide-round-drop') {
      const qx = svgW * 0.64;
      trayInner += `
        <rect x="${qx}" y="${trayY + 12}" width="${Math.min(130, svgW * 0.31)}" height="42" rx="10" fill="#FFFFFF" stroke="#0284C7" stroke-width="2" stroke-dasharray="4 3"/>
        <text x="${qx + Math.min(130, svgW * 0.31) / 2}" y="${trayY + 30}" text-anchor="middle" font-size="10.5" font-weight="900" fill="#0369A1">Extra ${escapeHtml(containerLabel)}?</text>
        <text x="${qx + Math.min(130, svgW * 0.31) / 2}" y="${trayY + 45}" text-anchor="middle" font-size="10" font-weight="800" fill="#64748B">Round Up (+1) or Drop?</text>
      `;
    }
  }

  const fillNextTrayRect = mode === 'fill-next'
    ? `<rect x="${padX}" y="${trayY}" width="${trayW}" height="${trayH}" rx="14" fill="#FFF7ED" stroke="#EA580C" stroke-width="2.2" stroke-dasharray="6 4"/>`
    : '';

  return `
    <div class="lo-svg-wrap">
      <svg viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="${escapeHtml(topTitle)}">
        <rect x="0" y="0" width="${svgW}" height="${svgH}" rx="14" fill="#FFFFFF"/>
        <text x="${svgW / 2}" y="19" text-anchor="middle" font-size="12" font-weight="900" fill="#3B475E">${escapeHtml(topTitle)}</text>
        ${cardsSVG}
        ${fillNextTrayRect}
        ${trayInner}
      </svg>
    </div>
  `;
}

/**
 * Clean horizontal tape diagram (bar model) showing `quotient` equal chunks of
 * `groupSize` plus the `remainder` tail summing to `total`.
 */
export function buildDivisionBarSVG({ total, groupSize, quotient, remainder, showEquation = true }) {
  const svgW = 460;
  const svgH = showEquation ? 104 : 84;
  const barX = 18;
  const barY = 34;
  const barW = svgW - 36;
  const barH = 34;

  const packed = quotient * groupSize;
  const packedW = (packed / total) * barW;
  const remW = Math.max(36, barW - packedW);
  const adjPackedW = barW - remW;
  const segW = adjPackedW / quotient;

  let segs = '';
  for (let i = 0; i < quotient; i++) {
    const x = barX + i * segW;
    segs += `
      <rect x="${x.toFixed(1)}" y="${barY}" width="${segW.toFixed(1)}" height="${barH}" fill="#CCFBF1" stroke="#0D9488" stroke-width="2"/>
      <text x="${(x + segW / 2).toFixed(1)}" y="${barY + 22}" text-anchor="middle" font-size="12" font-weight="900" fill="#0F766E">${groupSize}</text>
    `;
  }

  const remX = barX + adjPackedW;
  const remSVG = `
    <rect x="${remX.toFixed(1)}" y="${barY}" width="${remW.toFixed(1)}" height="${barH}" fill="#FEF3C7" stroke="#D97706" stroke-width="2"/>
    <text x="${(remX + remW / 2).toFixed(1)}" y="${barY + 22}" text-anchor="middle" font-size="12" font-weight="900" fill="#B45309">+${remainder}</text>
  `;

  const eqLine = showEquation
    ? `<text x="${svgW / 2}" y="92" text-anchor="middle" font-size="12.5" font-weight="900" fill="#1C2434">${total} ÷ ${groupSize} = ${quotient} full groups (= ${packed}) with R ${remainder} left over</text>`
    : '';

  return `
    <div class="lo-svg-wrap">
      <svg viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Bar model for ${total} divided by ${groupSize} equals ${quotient} remainder ${remainder}">
        <rect x="0" y="0" width="${svgW}" height="${svgH}" rx="12" fill="#FFFFFF"/>
        <text x="${(barX + adjPackedW / 2).toFixed(1)}" y="21" text-anchor="middle" font-size="11.5" font-weight="900" fill="#0F766E">${quotient} groups × ${groupSize} = ${packed} packed</text>
        <text x="${(remX + remW / 2).toFixed(1)}" y="21" text-anchor="middle" font-size="11" font-weight="900" fill="#B45309">R ${remainder}</text>
        ${segs}
        ${remSVG}
        ${eqLine}
      </svg>
    </div>
  `;
}

/**
 * Visualizes sharing `remainder` leftover cookies (circles) or fabric/ribbon
 * bars (rectangles) equally among `groupSize` sharers!
 */
export function buildFractionSliceSVG({
  total,
  groupSize,
  quotient,
  remainder,
  shareKind = 'cookie',
  sharerLabel = 'people',
  itemLabel = 'cookies',
  revealFraction = false
}) {
  const { num: simpNum, den: simpDen, divisor: g } = simplifyFraction(remainder, groupSize);
  const svgW = 460;
  const svgH = 148;

  let leftoverVisuals = '';
  if (shareKind === 'cookie') {
    const r = remainder >= 6 ? 20 : 25;
    const gap = remainder >= 6 ? 12 : 18;
    const rowW = remainder * (r * 2) + (remainder - 1) * gap;
    const startX = svgW / 2 - rowW / 2 + r;
    const cy = 94;

    for (let i = 0; i < remainder; i++) {
      const cx = startX + i * (r * 2 + gap);
      // Base cookie circle
      leftoverVisuals += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${r}" fill="#FDE68A" stroke="#B45309" stroke-width="2.2"/>`;
      // Shade `simpNum` slices on the first cookie (shows one person's share!)
      if (i === 0 && simpDen > 1) {
        const startAng = -Math.PI / 2;
        const endAng = startAng + (simpNum / simpDen) * Math.PI * 2;
        const x1 = cx + r * Math.cos(startAng);
        const y1 = cy + r * Math.sin(startAng);
        const x2 = cx + r * Math.cos(endAng);
        const y2 = cy + r * Math.sin(endAng);
        const largeArc = simpNum / simpDen > 0.5 ? 1 : 0;
        leftoverVisuals += `<path d="M ${cx.toFixed(1)} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="#14B8A6" opacity="0.65"/>`;
      }
      // Radial slice lines into `simpDen` equal wedges
      for (let s = 0; s < simpDen; s++) {
        const ang = -Math.PI / 2 + (s / simpDen) * Math.PI * 2;
        const lx = cx + r * Math.cos(ang);
        const ly = cy + r * Math.sin(ang);
        leftoverVisuals += `<line x1="${cx.toFixed(1)}" y1="${cy}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}" stroke="#92400E" stroke-width="1.6" stroke-dasharray="3 2"/>`;
      }
      // Subtle chocolate chips
      leftoverVisuals += `<circle cx="${(cx - r * 0.35).toFixed(1)}" cy="${(cy - r * 0.2).toFixed(1)}" r="2" fill="#78350F" opacity="0.65"/>`;
      leftoverVisuals += `<circle cx="${(cx + r * 0.32).toFixed(1)}" cy="${(cy + r * 0.25).toFixed(1)}" r="2" fill="#78350F" opacity="0.65"/>`;
      leftoverVisuals += `<circle cx="${cx.toFixed(1)}" cy="${cy}" r="${r}" fill="none" stroke="#B45309" stroke-width="2.2"/>`;
    }
  } else {
    // Fabric / ribbon / sandwich bars
    const barW = Math.min(82, Math.floor((svgW - 44 - (remainder - 1) * 10) / remainder));
    const barH = 34;
    const gap = 10;
    const rowW = remainder * barW + (remainder - 1) * gap;
    const startX = svgW / 2 - rowW / 2;
    const by = 77;
    const segW = barW / simpDen;

    for (let i = 0; i < remainder; i++) {
      const x = startX + i * (barW + gap);
      leftoverVisuals += `<rect x="${x.toFixed(1)}" y="${by}" width="${barW}" height="${barH}" rx="6" fill="#FCE7F3" stroke="#BE185D" stroke-width="2"/>`;
      if (i === 0) {
        leftoverVisuals += `<rect x="${x.toFixed(1)}" y="${by}" width="${(segW * simpNum).toFixed(1)}" height="${barH}" rx="4" fill="#14B8A6" opacity="0.65"/>`;
      }
      for (let s = 1; s < simpDen; s++) {
        const lx = x + s * segW;
        leftoverVisuals += `<line x1="${lx.toFixed(1)}" y1="${by}" x2="${lx.toFixed(1)}" y2="${by + barH}" stroke="#9D174D" stroke-width="1.6" stroke-dasharray="3 2"/>`;
      }
      leftoverVisuals += `<rect x="${x.toFixed(1)}" y="${by}" width="${barW}" height="${barH}" rx="6" fill="none" stroke="#BE185D" stroke-width="2"/>`;
    }
  }

  const bottomText = revealFraction
    ? `Each share gets ${remainder}/${groupSize}${g > 1 ? ` = ${formatFractionPretty(simpNum, simpDen)}` : ''} more → ${formatMixedNumber(quotient, remainder, groupSize)} ${itemLabel}!`
    : `Each of the ${remainder} leftovers is cut into ${simpDen} equal pieces → share equally among ${groupSize} ${sharerLabel}!`;

  return `
    <div class="lo-svg-wrap">
      <svg viewBox="0 0 ${svgW} ${svgH}" role="img" aria-label="Sharing ${total} ${itemLabel} equally among ${groupSize} ${sharerLabel}">
        <rect x="0" y="0" width="${svgW}" height="${svgH}" rx="14" fill="#FFFFFF"/>
        <rect x="14" y="10" width="${svgW - 28}" height="34" rx="10" fill="#F0FDFA" stroke="#0D9488" stroke-width="1.8"/>
        <text x="${svgW / 2}" y="31" text-anchor="middle" font-size="12" font-weight="900" fill="#0F766E">
          ${total} ÷ ${groupSize} = ${quotient} whole ${escapeHtml(itemLabel)} each (${quotient} × ${groupSize} = ${quotient * groupSize}) + ${remainder} left over!
        </text>
        <text x="${svgW / 2}" y="61" text-anchor="middle" font-size="11.5" font-weight="900" fill="#B45309">
          ✂️ Slice the ${remainder} leftover ${escapeHtml(itemLabel)} equally among ${groupSize} ${escapeHtml(sharerLabel)}:
        </text>
        ${leftoverVisuals}
        <text x="${svgW / 2}" y="137" text-anchor="middle" font-size="11.5" font-weight="800" fill="#3B475E">${escapeHtml(bottomText)}</text>
      </svg>
    </div>
  `;
}
