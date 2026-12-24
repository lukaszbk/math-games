export const COMPANIONS = [
  {
    id: '01_deckard_cain',
    image: './assets/addition-subtraction-facts/sanctuary/01_deckard_cain.jpg',
    orderNum: 1,
    modeId: 'starter',
    name: 'Deckard Cain',
    tribe: 'Horadrim & Allies',
    stars: 0,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: null,
    milestoneLabel: 'Starter Coach',
    bio: 'Wise last scholar of the Horadrim and your Sanctuary speed-math guide! He knows every trick for making tens, spotting doubles, and racing the stopwatch.',
    quotes: [
      'Stay awhile and calculate! Steady focus will carry you through all 100 facts.',
      'Spot the tens and doubles — ancient Horadric wisdom makes every sum swift!',
      'Watch your Personal Best Ghost and beat the next target time to summon a new legend!',
      'Quick stumble? Lock the strategy in, breathe steady, and sprint onto the next card!'
    ]
  },
  {
    id: '02_fallen',
    image: './assets/addition-subtraction-facts/sanctuary/02_fallen.jpg',
    orderNum: 2,
    modeId: 'mix',
    name: 'Fallen',
    tribe: 'Monsters',
    stars: 10,
    isColossal: false,
    unlockOnFirstCompletion: true,
    unlockTimeSec: null,
    milestoneLabel: '1st 100-Fact Clear',
    bio: 'Mischievous crimson imp warrior from the Blood Moor campfire! Unlocked the very first time you conquer all 100 addition and subtraction facts in any time.',
    quotes: [
      'Rakanishu!! You finished all 100 facts — now let us race under 18:00!',
      'Hehe! Fast fingers beat even the quickest Blood Moor campfires!',
      'Every new speed milestone you beat summons a stronger legend of Sanctuary!'
    ]
  },
  {
    id: '03_amazon',
    image: './assets/addition-subtraction-facts/sanctuary/03_amazon.jpg',
    orderNum: 3,
    modeId: 'mix',
    name: 'Amazon',
    tribe: 'Heroes',
    stars: 15,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 1080,
    milestoneLabel: '≤ 18:00',
    rewardCents: 50,
    bio: 'Swift spear-and-javelin warrior of the Skovos Isles! Unlocked when you conquer the 100-Fact Challenge in 18:00 or less.',
    quotes: [
      'Under 18:00! Your answers strike as true as a lightning javelin!',
      'Keep your rhythm crisp — beating 16:00 brings Skeleton Warrior to light!',
      'Sight the ten, throw the answer, and never hesitate!'
    ]
  },
  {
    id: '04_skeleton_warrior',
    image: './assets/addition-subtraction-facts/sanctuary/04_skeleton_warrior.jpg',
    orderNum: 4,
    modeId: 'mix',
    name: 'Skeleton Warrior',
    tribe: 'Monsters',
    stars: 20,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 960,
    milestoneLabel: '≤ 16:00',
    bio: 'Rattling ancient bone knight patrolling the misty crypts beneath the Monastery, armed with a notched broadsword and weathered iron shield.',
    quotes: [
      'Clatter and clang — 16:00 shattered! No crypt can slow your math speed!',
      'Rattle those number bonds until every sum is bone-deep memory!',
      'Keep marching forward — Charsi awaits at 14:30!'
    ]
  },
  {
    id: '05_charsi',
    image: './assets/addition-subtraction-facts/sanctuary/05_charsi.jpg',
    orderNum: 5,
    modeId: 'mix',
    name: 'Charsi',
    tribe: 'Horadrim & Allies',
    stars: 25,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 870,
    milestoneLabel: '≤ 14:30',
    rewardCents: 50,
    bio: 'Warm-hearted master blacksmith of the Rogue Encampment who forges legendary gear with her mighty hammer and glowing anvil.',
    quotes: [
      'Hi there! Hammering 100 facts in 14:30 — now THAT is fine craftsmanship!',
      'Every fast practice run tempers your brain like strong steel!',
      'Strike while the iron is hot — Blood Raven waits at 13:00!'
    ]
  },
  {
    id: '06_blood_raven',
    image: './assets/addition-subtraction-facts/sanctuary/06_blood_raven.jpg',
    orderNum: 6,
    modeId: 'mix',
    name: 'Blood Raven',
    tribe: 'Monsters',
    stars: 30,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 780,
    milestoneLabel: '≤ 13:00',
    bio: 'Swift dark-armored archer of the Burial Grounds whose flaming arrows streak across the moonlit mist.',
    quotes: [
      'Your answers fly faster than my flaming arrows across the Burial Grounds!',
      'Aim straight for 10 when adding or subtracting teens — bullseye every time!',
      '13:00 conquered! Can you outpace the Paladin at 11:30?'
    ]
  },
  {
    id: '07_paladin',
    image: './assets/addition-subtraction-facts/sanctuary/07_paladin.jpg',
    orderNum: 7,
    modeId: 'mix',
    name: 'Paladin',
    tribe: 'Heroes',
    stars: 35,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 690,
    milestoneLabel: '≤ 11:30',
    bio: 'Noble Zakarum knight clad in gleaming steel and gold plate, radiating courage and precision with shield and scepter.',
    quotes: [
      'Light guide your numbers! 11:30 is a truly heroic stride!',
      'Steady shield, swift mind — accuracy and speed walk hand in hand!',
      'Hold your ground against subtraction facts and march toward Andariel at 10:00!'
    ]
  },
  {
    id: '08_andariel',
    image: './assets/addition-subtraction-facts/sanctuary/08_andariel.jpg',
    orderNum: 8,
    modeId: 'mix',
    name: 'Andariel',
    tribe: 'Act Bosses',
    stars: 40,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 600,
    milestoneLabel: '≤ 10:00',
    rewardCents: 100,
    bio: 'Towering Act I boss of the Catacombs wrapped in emerald shadow magic! Defeating 10:00 (10 facts per minute!) proves you are ready to leave Act I behind.',
    quotes: [
      'Impossible! You cleared the Catacombs of 100 facts in 10:00 — 10 facts every minute!',
      'Even my emerald mist cannot cloud your crisp Make-a-Ten math!',
      'Act I conquered — onward to the Sorceress at 9:15 and Lut Gholein!'
    ]
  },
  {
    id: '09_sorceress',
    image: './assets/addition-subtraction-facts/sanctuary/09_sorceress.jpg',
    orderNum: 9,
    modeId: 'mix',
    name: 'Sorceress',
    tribe: 'Heroes',
    stars: 45,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 555,
    milestoneLabel: '≤ 9:15',
    bio: 'Brilliant Zann Esu arcane mage commanding crackling lightning, fire, and frost from her crystal orb.',
    quotes: [
      '9:15! Your mental math sparkles like chain lightning!',
      'Teleport straight to the answer by spotting doubles and friends of 10!',
      'Under ten minutes and climbing fast — Sand Raider awaits at 8:30!'
    ]
  },
  {
    id: '10_sand_raider',
    image: './assets/addition-subtraction-facts/sanctuary/10_sand_raider.jpg',
    orderNum: 10,
    modeId: 'mix',
    name: 'Sand Raider',
    tribe: 'Monsters',
    stars: 50,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 510,
    milestoneLabel: '≤ 8:30',
    bio: 'Lightning-quick four-armed desert warrior of Lut Gholein who darts across golden dunes with curved bronze scimitars.',
    quotes: [
      'Four arms, yet you still solve math facts faster than I can swing!',
      'Keep dashing across the desert — 8:30 is blazing hot speed!',
      'Watch out ahead: Duriel waits in Tal Rasha’s Tomb at 8:00!'
    ]
  },
  {
    id: '11_duriel',
    image: './assets/addition-subtraction-facts/sanctuary/11_duriel.jpg',
    orderNum: 11,
    modeId: 'mix',
    name: 'Duriel',
    tribe: 'Act Bosses',
    stars: 55,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 480,
    milestoneLabel: '≤ 8:00',
    rewardCents: 150,
    bio: 'Massive frost-armored Act II titan guarding the ancient sandstone chamber of Tal Rasha’s Tomb with icy scythe-claws.',
    quotes: [
      'Looking for Baal? First you had to freeze the clock at 8:00 — well done!',
      'Not even my Holy Freeze aura can slow your nimble keypad fingers!',
      'Act II mastered! Next stop: the Barbarian at 7:30!'
    ]
  },
  {
    id: '12_barbarian',
    image: './assets/addition-subtraction-facts/sanctuary/12_barbarian.jpg',
    orderNum: 12,
    modeId: 'mix',
    name: 'Barbarian',
    tribe: 'Heroes',
    stars: 60,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 450,
    milestoneLabel: '≤ 7:30',
    bio: 'Mighty mountain champion of Mount Arreat wielding twin battle-axes with unstoppable stamina and fearless battle cries.',
    quotes: [
      'ROAR!! 7:30 smashed like a Whirlwind through 100 facts!',
      'Keep your focus fierce — you are closing in on the 7:00 mark!',
      'Strong arms, sharper mind — nothing can stop your streak!'
    ]
  },
  {
    id: '13_fetish_shaman',
    image: './assets/addition-subtraction-facts/sanctuary/13_fetish_shaman.jpg',
    orderNum: 13,
    modeId: 'mix',
    name: 'Fetish Shaman',
    tribe: 'Monsters',
    stars: 65,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 420,
    milestoneLabel: '≤ 7:00',
    bio: 'Quirky little Kurast jungle trickster wearing a painted wooden mask and feathered crown, waving a fiery torch staff.',
    quotes: [
      'Yip-yip! 7:00 in the jungle — your answers pop faster than fire sparks!',
      'Don’t let tricky teen subtractions hide in the trees — hop right to 10!',
      'Necromancer awaits at 6:30, and Mephisto lurks at 6:00!'
    ]
  },
  {
    id: '14_necromancer',
    image: './assets/addition-subtraction-facts/sanctuary/14_necromancer.jpg',
    orderNum: 14,
    modeId: 'mix',
    name: 'Necromancer',
    tribe: 'Heroes',
    stars: 70,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 390,
    milestoneLabel: '≤ 6:30',
    bio: 'Calm silver-haired Priest of Rathma clad in bone armor, balancing every equation with cool precision and emerald magic.',
    quotes: [
      'Perfect balance! 6:30 shows true mastery of addition and subtraction pairs.',
      'Every subtraction fact is just an addition fact in reverse — effortless!',
      'Half a minute more and the Prime Evil Mephisto falls at 6:00!'
    ]
  },
  {
    id: '15_mephisto',
    image: './assets/addition-subtraction-facts/sanctuary/15_mephisto.jpg',
    orderNum: 15,
    modeId: 'mix',
    name: 'Mephisto',
    tribe: 'Prime Evils',
    stars: 75,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 360,
    milestoneLabel: '≤ 6:00',
    rewardCents: 150,
    bio: 'Ancient spectral Prime Evil hovering within the Durance of Hate! Breaking the iconic 6:00 mark (~17 facts/min) unlocks the first Prime Evil!',
    quotes: [
      'Six minutes flat — nearly 17 facts every single minute! Truly formidable speed!',
      'My lightning orb bows before your rapid-fire addition and subtraction!',
      'You broke the 6:00 barrier! Only six 15-second steps remain before Diablo!'
    ]
  },
  {
    id: '16_druid',
    image: './assets/addition-subtraction-facts/sanctuary/16_druid.jpg',
    orderNum: 16,
    modeId: 'mix',
    name: 'Druid',
    tribe: 'Heroes',
    stars: 80,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 345,
    milestoneLabel: '≤ 5:45',
    bio: 'Wilderness guardian from Scosglen draped in wolf pelts, channeling amber earth magic and his faithful spirit wolf.',
    quotes: [
      'Under six minutes!! Your mind runs as swift as a pack of spirit wolves!',
      'Natural rhythm, zero hesitation — 5:45 is awesome!',
      'Keep howling ahead toward the Assassin at 5:30!'
    ]
  },
  {
    id: '17_assassin',
    image: './assets/addition-subtraction-facts/sanctuary/17_assassin.jpg',
    orderNum: 17,
    modeId: 'mix',
    name: 'Assassin',
    tribe: 'Heroes',
    stars: 85,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 330,
    milestoneLabel: '≤ 5:30',
    bio: 'Blindingly fast Viz-Jaq’taar martial artist armed with gleaming twin wrist claws and crackling shadow discipline.',
    quotes: [
      '5:30! Blink and you missed how fast those 100 facts vanished!',
      'Burst of Speed activated — over 18 facts every single minute!',
      'Next up at 5:15… a legendary secret awaits in the green meadow!'
    ]
  },
  {
    id: '18_cow_king',
    image: './assets/addition-subtraction-facts/sanctuary/18_cow_king.jpg',
    orderNum: 18,
    modeId: 'mix',
    name: 'The Cow King',
    tribe: 'Monsters',
    stars: 90,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 315,
    milestoneLabel: '≤ 5:15',
    bio: 'Legendary crowned ruler of the Secret Cow Level! Wields a mighty steel halberd and a tiny golden crown in a misty green pasture.',
    quotes: [
      'MOO!! You unlocked the Secret Cow Level at 5:15 — MOO-velous math!!',
      'Moo-moo-moo! That means 100 facts in under 5 minutes 15 seconds!',
      'Charge ahead — Archangel Tyrael watches from the 5:00 mark!'
    ]
  },
  {
    id: '19_tyrael',
    image: './assets/addition-subtraction-facts/sanctuary/19_tyrael.jpg',
    orderNum: 19,
    modeId: 'mix',
    name: 'Archangel Tyrael',
    tribe: 'Horadrim & Allies',
    stars: 95,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 300,
    milestoneLabel: '≤ 5:00',
    rewardCents: 200,
    bio: 'Majestic Archangel of Justice whose luminous wings of pure white-gold light illuminate the High Heavens and Sanctuary alike. Breaking 5:00 means 20 facts per minute — 3 seconds per fact!',
    quotes: [
      '5:00 flat — 20 facts per minute! Your brilliance shines as brightly as El’druin!',
      'Only two Prime Evils remain — Baal at 4:45 and Diablo at 4:30!',
      'Courage, speed, and crystal-clear accuracy — you are unstoppable!'
    ]
  },
  {
    id: '20_baal',
    image: './assets/addition-subtraction-facts/sanctuary/20_baal.jpg',
    orderNum: 20,
    modeId: 'mix',
    name: 'Baal',
    tribe: 'Prime Evils',
    stars: 100,
    isColossal: false,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 285,
    milestoneLabel: '≤ 4:45',
    bio: 'Towering Lord of Destruction atop the snowy summit of Mount Arreat, wreathed in crimson-and-violet storm lightning.',
    quotes: [
      '4:45?! Even the Worldstone Chamber trembles at your calculation speed!',
      'Only 15 seconds left to shave off for the ultimate 4:30 Grand Champion!',
      'One final sprint — Diablo himself awaits at 4:30!'
    ]
  },
  {
    id: '21_diablo',
    image: './assets/addition-subtraction-facts/sanctuary/21_diablo.jpg',
    orderNum: 21,
    modeId: 'mix',
    name: 'Diablo, Lord of Terror',
    tribe: 'Prime Evils',
    stars: 105,
    isColossal: true,
    unlockOnFirstCompletion: false,
    unlockTimeSec: 270,
    milestoneLabel: '≤ 4:30',
    rewardCents: 300,
    scaleLabel: 'Colossal Lord of Terror',
    loreBadges: [
      '🔥 Prime Evil',
      '💎 Crimson Soulstone',
      '⏱️ ≤ 4:30 Grand Champion',
      '🏰 Chaos Sanctuary'
    ],
    bio: 'Colossal horned crimson Prime Evil emerging from roaring hellfire in the Chaos Sanctuary! Completing all 100 addition & subtraction facts in 4:30 or less (over 22 facts per minute!) proves you are the undisputed Grand Champion of Sanctuary!',
    quotes: [
      'NOT EVEN TIME CAN SAVE THESE FACTS FROM YOU — 4:30 CONQUERED!!',
      'Over 22 facts per minute!! You have mastered every seal of the Chaos Sanctuary!',
      'The Lord of Terror salutes the fastest 1st-grade mathematician in Sanctuary!',
      'Every addition and subtraction fact bends instantly to your lightning mind!'
    ]
  }
];
