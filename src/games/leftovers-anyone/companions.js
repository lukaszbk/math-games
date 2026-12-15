/**
 * Feast & Field-Trip Dragon companions for Leftovers Anyone!
 *
 * Reuses the dragon portraits already shipped in `./assets/factors-and-multiples/dragons/`.
 * Starter Buddy is Clay (the ultimate food & leftovers MudWing!).
 * Each of the 6 quests + Daily Mix hatches 3 dragons (22 total).
 */

const ART = './assets/factors-and-multiples/dragons';

export const COMPANIONS = [
  {
    id: '01_clay',
    image: `${ART}/01_clay.jpg`,
    orderNum: 1,
    modeId: 'starter',
    name: 'Clay',
    tribe: 'MudWing',
    stars: 0,
    bio: 'Warm-hearted MudWing food lover who NEVER lets leftovers go to waste — he packs full plates first, counts what is left, and shares every last crumb!',
    quotes: [
      'First count the FULL groups — don’t mix up the total packed with the number of groups!',
      'Leftovers are the best part! Read the question to see if we round up, drop, keep, or slice them!',
      'Try the Pack & Slice Lab anytime you want to see the groups fill up one by one!',
      'Ten first-try stars hatches a new dragon buddy — let’s feast on some division!'
    ]
  },
  // pack-and-split (3)
  {
    id: '05_sunny',
    image: `${ART}/05_sunny.jpg`,
    orderNum: 2,
    modeId: 'pack-and-split',
    name: 'Sunny',
    tribe: 'SandWing',
    stars: 10,
    bio: 'Cheerful SandWing organizer who counts every single box and plate with a bright smile so nobody mixes up groups with totals.',
    quotes: [
      '6 × 8 = 48 means 6 FULL plates hold 48 cupcakes — the quotient is 6, not 48!',
      'Subtract what got packed from the total to find the leftovers!',
      'Count the boxes one by one — you’ve totally got this!'
    ]
  },
  {
    id: '04_starflight',
    image: `${ART}/04_starflight.jpg`,
    orderNum: 3,
    modeId: 'pack-and-split',
    name: 'Starflight',
    tribe: 'NightWing',
    stars: 10,
    bio: 'Scholarly NightWing librarian who packs scrolls onto neat shelves and double-checks every remainder.',
    quotes: [
      'A remainder is ALWAYS smaller than the group size!',
      'Groups × Group Size = Packed, and Total − Packed = Leftovers!',
      'Brilliant division checking!'
    ]
  },
  {
    id: '12_blue',
    image: `${ART}/12_blue.jpg`,
    orderNum: 4,
    modeId: 'pack-and-split',
    name: 'Blue',
    tribe: 'SilkWing',
    stars: 10,
    bio: 'Gentle SilkWing helper who neatly bundles silk spools into equal packs and sets the extra spools on a glowing tray.',
    quotes: [
      'Look at the picture: count the full containers first, then count the leftover tray!',
      'Slow and steady packing makes the numbers crystal clear.',
      'Such neat grouping — spot on!'
    ]
  },
  // choose-rule (3)
  {
    id: '10_qibli',
    image: `${ART}/10_qibli.jpg`,
    orderNum: 5,
    modeId: 'choose-rule',
    name: 'Qibli',
    tribe: 'SandWing',
    stars: 10,
    bio: 'Quick-thinking SandWing detective who spots clue words like "full boxes", "enough for all", and "every last crumb" in a flash.',
    quotes: [
      'Read the LAST sentence like a detective — the clue words tell you what to do with the leftovers!',
      '"Full boxes" means DROP the leftovers. "Enough for all" means ROUND UP!',
      'Sharp eye, detective — right rule!'
    ]
  },
  {
    id: '13_cricket',
    image: `${ART}/13_cricket.jpg`,
    orderNum: 6,
    modeId: 'choose-rule',
    name: 'Cricket',
    tribe: 'HiveWing',
    stars: 10,
    bio: 'Curious HiveWing notebook-keeper who asks "Wait — can you cut a tennis ball in half? No! Can you cut a cookie? YES!"',
    quotes: [
      'Ask yourself: can we slice this leftover (cookies, fabric), or does it need a whole extra van?',
      'If the question asks how many are left at home, the remainder IS the answer!',
      'Ooh, what a great strategy match!'
    ]
  },
  {
    id: '06_moonwatcher',
    image: `${ART}/06_moonwatcher.jpg`,
    orderNum: 7,
    modeId: 'choose-rule',
    name: 'Moonwatcher',
    tribe: 'NightWing',
    stars: 10,
    bio: 'Thoughtful NightWing who pictures the story in her mind before choosing one of the 4 Leftover Super-Rules.',
    quotes: [
      'Picture the story happening in real life — what actually happens to those extra items?',
      'Four rules, one clear story. You read that carefully!',
      'Calm thinking wins every time.'
    ]
  },
  // round-or-drop (3)
  {
    id: '02_tsunami',
    image: `${ART}/02_tsunami.jpg`,
    orderNum: 8,
    modeId: 'round-or-drop',
    name: 'Tsunami',
    tribe: 'SeaWing',
    stars: 10,
    bio: 'Bold SeaWing trip captain who NEVER leaves 3 people behind in the parking lot — she always orders one more van!',
    quotes: [
      'Leave 3 kids behind at the amusement park?! No way — ROUND UP and grab one more van!',
      'Only want FULL plates to sell? Then drop the partial plate!',
      'BOOM! Perfect call!'
    ]
  },
  {
    id: '07_winter',
    image: `${ART}/07_winter.jpg`,
    orderNum: 9,
    modeId: 'round-or-drop',
    name: 'Winter',
    tribe: 'IceWing',
    stars: 10,
    bio: 'Exact IceWing inspector who counts auditorium rows and full treasure crates without ever mixing up round-up and drop.',
    quotes: [
      'Full boxes only? Keep the quotient and drop the extras.',
      'Need enough pencils for every student? Round up by 1 package!',
      'Precise and well-reasoned!'
    ]
  },
  {
    id: '14_sundew',
    image: `${ART}/14_sundew.jpg`,
    orderNum: 10,
    modeId: 'round-or-drop',
    name: 'Sundew',
    tribe: 'LeafWing',
    stars: 10,
    bio: 'Fierce LeafWing trail guide who makes sure every hiker gets a tent spot and every canoe has enough seats.',
    quotes: [
      'Check the leftover tray: do they need an extra seat, or do they stay behind?',
      'Watch out for "full" vs "enough for all"!',
      'Nailed it on the first try!'
    ]
  },
  // leftover-answer (3)
  {
    id: '09_turtle',
    image: `${ART}/09_turtle.jpg`,
    orderNum: 11,
    modeId: 'leftover-answer',
    name: 'Turtle',
    tribe: 'SeaWing',
    stars: 10,
    bio: 'Gentle SeaWing who loves looking closely at the leftover tray — how many chocolates stayed home, and how many more fill one last box.',
    quotes: [
      'Sometimes the story doesn’t want the groups — it wants the LEFTOVERS themselves!',
      'To fill one more full box, subtract the leftovers from the box size!',
      'Quiet, careful, and completely right!'
    ]
  },
  {
    id: '17_bumblebee',
    image: `${ART}/17_bumblebee.jpg`,
    orderNum: 12,
    modeId: 'leftover-answer',
    name: 'Bumblebee',
    tribe: 'HiveWing',
    stars: 10,
    bio: 'Playful little HiveWing who always peeks at the partial album page to count the extra photos and stickers!',
    quotes: [
      'SNUDOO! Look right at the glowing Leftover Tray!',
      'How many empty spots are still waiting in that last box? Count them!',
      'Yay! Leftover superstar!'
    ]
  },
  {
    id: '19_tamarin',
    image: `${ART}/19_tamarin.jpg`,
    orderNum: 13,
    modeId: 'leftover-answer',
    name: 'Tamarin',
    tribe: 'RainWing',
    stars: 10,
    bio: 'Clever RainWing gardener who sorts flower bulbs into tidy rows and knows exactly how many bulbs remain for the last bed.',
    quotes: [
      'Total − Packed = Leftovers. That subtraction step is magic!',
      'Count the filled slots and the empty slots to see how many more fit.',
      'Blossoming brilliance!'
    ]
  },
  // fraction-share (3)
  {
    id: '25_peacemaker',
    image: `${ART}/25_peacemaker.jpg`,
    orderNum: 14,
    modeId: 'fraction-share',
    name: 'Peacemaker',
    tribe: 'NightWing • RainWing',
    stars: 10,
    bio: 'Joyful young baker who slices leftover strawberry pies and cookies into perfectly equal fractional shares for every friend!',
    quotes: [
      '3 leftover cookies shared by 6 friends = 3/6 = ½ cookie each! Yum!',
      '4 leftover feet of fabric for 8 blankets = 4/8 = ½ foot each!',
      'Share every last crumb — fractions make it fair!'
    ]
  },
  {
    id: '11_kinkajou',
    image: `${ART}/11_kinkajou.jpg`,
    orderNum: 15,
    modeId: 'fraction-share',
    name: 'Kinkajou',
    tribe: 'RainWing',
    stars: 10,
    bio: 'Energetic RainWing party planner who cuts ribbons, brownies, and fruit tarts into colorful equal slices.',
    quotes: [
      'Numerator = leftovers to share. Denominator = how many sharers!',
      'Look at the sliced picture — can you see why 4/8 is the same as ½?',
      'WOO-HOO! Super fair sharing!'
    ]
  },
  {
    id: '23_willow',
    image: `${ART}/23_willow.jpg`,
    orderNum: 16,
    modeId: 'fraction-share',
    name: 'Willow',
    tribe: 'LeafWing',
    stars: 10,
    bio: 'Patient LeafWing craft-maker who measures fleece fabric and braided ribbon down to exact halves, thirds, and quarters.',
    quotes: [
      'Don’t mix up remainders with inches! 4 leftover feet ÷ 8 blankets is 4/8 = ½ foot!',
      'Whole pieces first, then add the sliced leftover fraction!',
      'Measured to perfection!'
    ]
  },
  // same-division (3)
  {
    id: '03_glory',
    image: `${ART}/03_glory.jpg`,
    orderNum: 17,
    modeId: 'same-division',
    name: 'Glory',
    tribe: 'RainWing',
    stars: 10,
    bio: 'Sharp-minded RainWing queen who loves watching ONE division fact like 45 ÷ 6 = 7 R 3 unlock FOUR totally different answers!',
    quotes: [
      'Same division, different story! 45 ÷ 6 can be 8, 7, 3, or 7 ½ depending on the question!',
      'Lock in the quotient and remainder FIRST, then let the story guide your rule!',
      'Now THAT is how you master a whole worksheet!'
    ]
  },
  {
    id: '26_clearsight',
    image: `${ART}/26_clearsight.jpg`,
    orderNum: 18,
    modeId: 'same-division',
    name: 'Clearsight',
    tribe: 'NightWing',
    stars: 10,
    bio: 'Farsighted NightWing strategist who sees all four paths a remainder can take from the very same division problem.',
    quotes: [
      'Once you know 52 ÷ 8 = 6 R 4, every story in the set becomes a breeze!',
      'Four branches from one equation: Round Up, Drop, Leftover, or Fraction!',
      'You saw right through that twist!'
    ]
  },
  {
    id: '16_luna',
    image: `${ART}/16_luna.jpg`,
    orderNum: 19,
    modeId: 'same-division',
    name: 'Luna',
    tribe: 'SilkWing',
    stars: 10,
    bio: 'Creative SilkWing weaver who spins one division problem into four colorful tapestry stories.',
    quotes: [
      'Keep your quotient and remainder handy — you’ll reuse them across all 4 stories!',
      'Notice how the story changes the answer even when the numbers stay the same!',
      'Golden thread — flawless!'
    ]
  },
  // mix (3)
  {
    id: '29_sky',
    image: `${ART}/29_sky.jpg`,
    orderNum: 20,
    modeId: 'mix',
    name: 'Sky',
    tribe: 'SkyWing',
    stars: 10,
    bio: 'Sweet, snail-loving SkyWing who shares snacks equally with Wren and never forgets a single leftover crumb.',
    quotes: [
      'Daily Mix brings all 6 leftover skills together — you’re ready for anything!',
      'Take your time, open the Pack & Slice Lab if you want, and enjoy the stories!',
      'Hooray! Another shiny star!'
    ]
  },
  {
    id: '33_lynx',
    image: `${ART}/33_lynx.jpg`,
    orderNum: 21,
    modeId: 'mix',
    name: 'Lynx',
    tribe: 'IceWing',
    stars: 10,
    bio: 'Friendly, encouraging IceWing who cheers for every careful reader and celebrates every hatched egg.',
    quotes: [
      'Read the story, picture the groups, check the leftovers — unbeatable combo!',
      'You’re turning tricky word problems into easy wins!',
      'Awesome job — keep soaring!'
    ]
  },
  {
    id: '42_pineapple',
    image: `${ART}/42_pineapple.jpg`,
    orderNum: 22,
    modeId: 'mix',
    name: 'Pineapple',
    tribe: 'RainWing',
    stars: 10,
    bio: 'Laid-back RainWing fruit chef who packs pineapples into crates, slices extras into halves, and always brings snacks.',
    quotes: [
      'No rush! Relaxed pace lets your brain picture every single box and slice.',
      'Groups vs. Packed, and 4 Leftover Rules — you’ve mastered them all!',
      'Sweet victory!'
    ]
  }
];
