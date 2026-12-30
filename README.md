# Family Math Arcade

A zero-build, static HTML/CSS/ES-module math arcade for elementary learners, featuring independent kid profiles, strict per-profile game assignment, eight full games built on a shared XtraMath-style practice engine, synthesized Web Audio feedback, and a PIN-protected Parent Dashboard.

## Games Included

1. **Factors & Multiples** (3rd Grade — `#/game/factors-and-multiples`, assigned to `grade3`)
   - Formerly *Wings of Math*, with 43 collectible Wings of Fire dragon companions.
   - Modes: **Jade Mountain Daily Mix**, **Division & Leftovers**, **Factors & Factor Pairs**, **Multiples & Patterns**, **Primes, Composites & Squares**, **GCF & LCM Arena**, and **Mystery Number (1–100)** with an interactive 1–100 Detective Grid sieve.
2. **Multiplication Facts** (3rd Grade — `#/game/multiplication-facts`, assigned to `grade3`)
   - Timed `1 × 1` to `12 × 12` multiplication fluency sprints with zero-lag input, a live **Target Pace** race bar (starting at 100-in-4:00 and dynamically ratcheting to your next milestone down to 2:00), a **Personal Best Ghost** chaser indicator, starter coach **Moonwatcher**, **Colossal King Darkstalker** unlocked at **5:00**, **18 kid-friendly Diablo II Sanctuary character & monster rewards** unlocked every 5 seconds from **4:55 down to 3:30** (including **Archangel Tyrael** at **4:00**, **The Cow King** at **3:35**, and **Diablo, Lord of Flame** at **3:30**), and **18 Warrior Cats Clan heroes** unlocked every 5 seconds from **3:25 down to 2:00** (starting with **Tawnypelt** at **3:25**, through **Cinderpelt** at **3:00** and **Brambleclaw** at **2:30**, all the way to **Firestar** at **2:00**).
   - Modes: **100-Fact 4-Minute Gauntlet** (finishes immediately on the 100th first-try fact with a 5:00 cap), **1-Minute Speed Check**, **2-Minute Half-Challenge**, **Foundation Sprint (×1, ×2, ×5, ×10)**, **Core Tables Sprint (×3, ×4, ×6)**, **Tricky Tables Sprint (×7, ×8, ×9)**, and **Big Tables & Squares (×11, ×12, n²)**.
3. **Money Match: Dragon Hoard Duel** (3rd Grade — `#/game/money-match`, assigned to `grade3`)
   - **The goal is to get the most money:** two treasure hoards face off and the child taps the amount that puts the MOST money in their purse — `$478` versus `$239 + $245`, `−$462` versus `−$219 + −$248`, a pile of real bills and coins versus one flat amount like `$386.65`, or equal-group market stories like `7 × $34` versus `$245`. Hoards render as tappable treasure cards with explicit `+` sums, green cash chips and red IOU chips, plus a `> < =` reveal in the coaching feedback. A `🎯 Goal: walk away with the MOST money!` banner sits above every duel, switching to `…take the debt you owe the LEAST of!` whenever both sides are in the red.
   - **Challenge numbers, one difficulty:** every quest is written for advanced 3rd graders and stays inside grade-3 place value (nothing leaves `$1,000`), but the generators deliberately build *close calls* — the two sides usually differ by well under 10%, so the puzzle has to be calculated, not eyeballed. Amounts are 3-digit sums of two or three piles, bills up to `$100` (with the occasional `$2` bill) landing on odd cents, up to three signed amounts per pocket, and `2-digit × 1-digit` market deals such as `8 × $47`.
   - **Negative money is a first-class quest:** the *Debt Duel* quest only ever generates debts below `$0`, so owing less is the better amount, and the guide explains it on a `−$600 … $0 … +$600` money line.
   - **The egg rule:** this game awards **1 ⭐ per first-try match** (via the optional `gameDef.calculateRoundStars` hook in the shared progression engine), so **ten correct choices fills an egg bar `10/10 ⭐` and hatches a dragon** — with a `+1 ⭐` Daily Mix courage bonus on top. 22 collectible Hoard Dragons (3 per quest + 3 for the Daily Mix) reuse the dragon portraits already in the repo.
   - Modes: **Daily Hoard Mix**, **Wallet Showdowns**, **Bill & Coin Stacks**, **Debt Duel (Negative $)**, **Earn & Spend Mix**, **Equal or Not?**, and **Dragon Market Stories**. New `hoard` theme (`css/tokens.css`) and `css/money.css` duel/bill/IOU styling; quest logic lives in `src/games/money-match/`.
4. **Shape, Perimeter & Area** (3rd Grade — `#/game/superkitties-shapes`, assigned to `grade3`, *By Hanna BK*)
   - Illustrated inline SVG geometry & measurement blueprints paired with 9 storybook cat companions led by **Kiki** across 4 squads (*Starlight Paws*, *Builder Paws*, *Shield & Laser Paws*, and *Kitty Family* — including the SuperKitties **Kiki**, **Meow-Meow**, **Cuzi**, **Cagura**, **Flame**, **Oliva**, **Cori**, and **Misha**, plus Cuzi’s mom **Anna**, who is not a SuperKitty herself and cheers everyone on from her sunny cottage window).
   - **Visual blueprints & dual locks:** every puzzle includes a custom crisp inline SVG diagram — paw-tile grid rooms & courtyard fountain cutouts, glowing laser-fence perimeter polygons, 4-orientation L-shape castles with dotted rectangle splits and missing step walls, missing-side & dual Area+Perimeter vault locks (`multi_slot`), tappable side-by-side Hernado Watch blueprint comparisons (same Area/different Perimeter and vice versa), and quadrilateral/polygon shields marked with parallel chevrons, equal ticks, and `90°` corner boxes.
   - **The Kitty Friend rule:** awards **1 ⭐ per first-try solve** (plus `+1 ⭐` Daily Patrol bonus for 8+ first-try solves), so **10 first-try solves unlocks a new Kitty friend** (`10/10 ⭐`). Features the cosmic berry-rose `kitty` theme (`css/tokens.css`, `css/shapes.css`), `relaxed` untimed default pace, and prompt read-aloud (`🔊 Read`).
   - Modes: **SuperKitties Daily Patrol**, **Paw-Tile Rooms & Gardens**, **Laser-Fence Perimeter**, **L-Shape Hero Castles**, **Mystery Side Vaults**, **Hernado Watch**, and **Shape & Shield Academy**.
5. **Meow Training** (3rd Grade — `#/game/meow-training`, assigned to `grade3`, *By Hanna BK*)
   - 3rd-grade 3D Volume & Liquid Capacity adventure featuring 3 hero cats (**Misty**, **Fang**, and **Aria**) and 16 collectible Powers, Objects, and Skills (19 prizes total). Starts with **Misty** and **Transforming** unlocked; every **10 ⭐** waves the glowing **Magic Wand** (with **Cat Shadow** silhouettes on locked cats!) to unlock the next prize sequentially, automatically awakening Fang + Making Things Float with Her Mind and Aria + Leader of the Sea Force until all 19 prizes proclaim **`queen monster defeated!!!`**.
   - **3D isometric vector art & wand theme:** Moonlit Sea-Teal & Starlight Pearl `wand` theme (`css/tokens.css`, `css/volume.css`), `relaxed` untimed default pace, prompt read-aloud (`🔊 Read`), and inline 3D isometric SVGs (`src/games/meow-training/svg-volume.js`).
   - Modes: **Daily Meow Training Mix**, **Unit Cube Stacks**, **Layer Cake Prisms**, **Magic Crate Volume**, **Twin Cat Towers**, **Sea Force Tank Duel**, and **Wand Potions & Mystery Height**.
6. **Leftovers Anyone!** (3rd Grade — `#/game/leftovers-anyone`, assigned to `grade3`)
   - Visual division word-problem game inspired by Project M³ (*"Leftovers Anyone?"*), designed to separate **Full Groups (Quotient)** from **Total Packed (`q × d`)** and **Leftovers (Remainder)**, teach all 4 leftover rules (**Round Up**, **Drop / Ignore**, **Leftovers ARE the Answer**, **Share as a Fraction**), and visually slice leftover cookies and fabric bars into simplified mixed numbers (`3/6 = ½`, `4/8 = ½`).
   - Features the warm amber Bakery theme (`bakery`, `css/leftovers.css`), `relaxed` untimed default pace, prompt read-aloud (`🔊 Read`), an interactive **📦 Pack & Slice Lab** manipulative drawer, targeted misconception nudges (`diagnoseWrongAttempt`), and 22 collectible Feast Dragon companions led by **Clay** (1 ⭐ per first-try solve → 10 ⭐ hatches a dragon egg).
   - Modes: **Daily Leftovers Mix**, **Pack & Count (Groups vs. Total)**, **Leftover Detective (Pick the Rule)**, **Round Up or Drop It?**, **Leftovers Are the Answer!**, **Slice & Share as a Fraction**, and **Same Numbers, 4 Stories!** (two connected 5-story worksheet sets).
7. **Addition & Subtraction** (1st Grade — `#/game/addition-subtraction`, assigned to `grade1`)
   - Built around i-Ready Grade 1 mental-math strategies (*Teen Numbers as 10 and Some More*, *Make a Ten to Add*, *Use a Ten to Subtract*) with a warm storybook Meadow theme, `relaxed` untimed default pace, optional `🔊 Read` prompt speech synthesis, visual number-path jump arcs, counter-slide / break-apart bonds, interactive **20-Frame Counters**, and 29 collectible Dog Man & Supa Buddies companions.
   - Modes: **Supa Buddies Daily Mix**, **Teen Numbers & Friends of 10**, **Make a Ten to Add**, **Use a Ten to Subtract**, **Doubles & Near-Doubles**, **Fluency Within 10**, and **Fact Families & Balance**.
8. **100-Chart Cross Puzzles** (1st Grade — `#/game/hundreds-chart`, assigned to `grade1`)
   - Built around i-Ready Grade 1 Lesson 14C (*"Finish the Puzzle"* — 100-chart & 120-chart cross cutouts) with a sunlit Sky theme, multi-box cross input with partial progress lock-in, interactive 1–100 / 1–120 chart peek with clue highlighting and cross spotlighting, and 29 collectible Dog Man & Supa Buddies Chart Detectives led by Cat Kid.
   - Modes: **Supa Chart Daily Mix**, **10 Less, 10 More & ±1 Hops**, **Center-Clue Crosses**, **Two-Clue Crosses (Find Middle!)**, **One-Clue Cross Detective**, **Chart Windows & Oops Detective**, and **Beyond 100: The 120-Chart!**.

## Running Locally

Because browsers enforce CORS on `<script type="module">`, serve the folder over any static HTTP server (no build step or `npm install` required):

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080/` in your browser. All paths are relative (`./css/...`, `./src/...`, `./assets/...`), so it deploys cleanly at root or under any subpath (such as GitHub Pages).

## Kid Profiles & Legacy Save Migration

- Default profiles: **3rd Grader** (`🐉`, `grade3` → *Factors & Multiples*, *Multiplication Facts*, *Money Match: Dragon Hoard Duel*, *Shape, Perimeter & Area*, *Meow Training*, and *Leftovers Anyone!*) and **1st Grader** (`🐶`, `grade1` → *Addition & Subtraction* and *100-Chart Cross Puzzles*), stored under `localStorage['math_arcade_save_v1']`.
- Automatic non-destructive migrations:
  - `localStorage['wings_of_math_save_v1']` migrates into `grade3`’s `factors-and-multiples` save.
  - Existing `math_arcade_save_v1` saves keyed under `primes-and-factors` migrate automatically into `factors-and-multiples`.
- The **Parents** dashboard (default PIN `885174`) supports renaming profiles, choosing avatars, enabling or disabling game packs on the current device (`localStorage['math_arcade_device_v1']`) without deleting saved progress, reviewing sub-skill accuracy and recent mistakes for each child's assigned game, filtering companions by faction/tribe/squad and toggling unlocks, and importing/exporting backups (both `.json` files and Base64 backup codes, including legacy `wings_of_math_save_v1` codes).

## Tests

Run the Node unit & fuzz test suite (Node 18+):

```bash
node --test tests/*.test.js
```
