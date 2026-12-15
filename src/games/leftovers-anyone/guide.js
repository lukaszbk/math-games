import { buildDivisionBarSVG, buildFractionSliceSVG } from './svg-leftovers.js';

export const GUIDE_TITLE = '🧺 Leftovers Field Guide';
export const GUIDE_SUBTITLE = 'How to separate Full Groups from Total Packed — and pick the right one of the 4 Leftover Super-Rules every single time!';

const BAR_52_8 = buildDivisionBarSVG({
  total: 52,
  groupSize: 8,
  quotient: 6,
  remainder: 4,
  showEquation: true
});

const COOKIE_45_6 = buildFractionSliceSVG({
  total: 45,
  groupSize: 6,
  quotient: 7,
  remainder: 3,
  shareKind: 'cookie',
  sharerLabel: 'people',
  itemLabel: 'cookies',
  revealFraction: true
});

const FABRIC_52_8 = buildFractionSliceSVG({
  total: 52,
  groupSize: 8,
  quotient: 6,
  remainder: 4,
  shareKind: 'bar',
  sharerLabel: 'blankets',
  itemLabel: 'feet of fabric',
  revealFraction: true
});

export const GUIDE_HTML = `
  <div class="guide-section">
    <h3>🚨 Step 1: Watch Out for the "Groups vs. Total Packed" Trap!</h3>
    <div class="lo-guide-trap">
      <h4>Example: 52 cupcakes packed onto plates of 8 (52 ÷ 8)</h4>
      <p style="margin:0 0 8px;">
        You know <strong>6 × 8 = 48</strong>. Be careful! <strong>48</strong> is the number of <em>cupcakes packed</em> — it is <strong>NOT</strong> the number of plates!
      </p>
      <ul style="margin:0 0 10px; padding-left:20px; font-weight:700; color:var(--ink-700);">
        <li><strong>Full Plates (Quotient)</strong> = <strong style="color:#0F766E;">6</strong> plates</li>
        <li><strong>Cupcakes Packed</strong> = 6 × 8 = <strong style="color:#0369A1;">48</strong> cupcakes</li>
        <li><strong>Leftovers (Remainder)</strong> = 52 − 48 = <strong style="color:#B45309;">4</strong> cupcakes left over!</li>
      </ul>
      <p style="margin:0; font-weight:900; color:#0F766E;">So 52 ÷ 8 = 6 R 4 (never 48 R 6!)</p>
    </div>
    ${BAR_52_8}
  </div>

  <div class="guide-section">
    <h3>🧭 Step 2: The 4 Leftover Super-Rules (Same Math, 4 Different Stories!)</h3>
    <p>Look how the <strong>exact same division (45 ÷ 6 = 7 R 3)</strong> gives <strong>4 completely different answers</strong> depending on what the story asks:</p>
    <div class="lo-guide-grid">
      <div class="lo-rule-card round-up">
        <h4>🚐 1. Round Up (+1 Group)</h4>
        <p><strong>Story:</strong> 45 people take vans that hold 6 people each. How many vans are needed?</p>
        <p><span class="lo-clue-chip">Clues: needed • enough for all • reserve</span></p>
        <p><strong>Why:</strong> Don’t leave 3 people behind! Need 1 extra van → <strong>7 + 1 = 8 vans</strong>.</p>
      </div>
      <div class="lo-rule-card drop">
        <h4>📦 2. Drop / Ignore Leftovers</h4>
        <p><strong>Story:</strong> 45 books packed into boxes of 6. How many <strong>full</strong> boxes can be packed?</p>
        <p><span class="lo-clue-chip">Clues: full boxes • full plates • whole items</span></p>
        <p><strong>Why:</strong> 3 extra books don’t fill a box, so drop them → <strong>7 full boxes</strong>.</p>
      </div>
      <div class="lo-rule-card remainder">
        <h4>🎯 3. Leftovers ARE the Answer</h4>
        <p><strong>Story:</strong> 45 photos go into an album (6 per page). How many photos are on the partially filled page?</p>
        <p><span class="lo-clue-chip">Clues: left over • leave at home • partial page</span></p>
        <p><strong>Why:</strong> The question asks about the leftovers themselves → <strong>3 photos</strong>.</p>
      </div>
      <div class="lo-rule-card fraction">
        <h4>🍪 4. Share as a Fraction</h4>
        <p><strong>Story:</strong> 6 people share 45 cookies equally, sharing <strong>every last crumb</strong>. How many each?</p>
        <p><span class="lo-clue-chip">Clues: every last crumb • use all fabric</span></p>
        <p><strong>Why:</strong> Slice the 3 leftovers among 6 people: 3/6 = ½ → <strong>7 ½ cookies</strong>!</p>
      </div>
    </div>
  </div>

  <div class="guide-section">
    <h3>✂️ Step 3: Slicing Leftovers into Fractions</h3>
    <p>Put the <strong>Leftovers on TOP (numerator)</strong> and the <strong>Number of Sharers on BOTTOM (denominator)</strong>, then simplify if you can!</p>
    ${COOKIE_45_6}
    <div style="height:10px;"></div>
    ${FABRIC_52_8}
    <div class="lo-frac-cheat">
      <span class="lo-frac-pill">3/6 = ½</span>
      <span class="lo-frac-pill">4/8 = ½</span>
      <span class="lo-frac-pill">2/4 = ½</span>
      <span class="lo-frac-pill">2/6 = ⅓</span>
      <span class="lo-frac-pill">4/6 = ⅔</span>
      <span class="lo-frac-pill">2/8 = ¼</span>
      <span class="lo-frac-pill">6/8 = ¾</span>
    </div>
  </div>
`;
