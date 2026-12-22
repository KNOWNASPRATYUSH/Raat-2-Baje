import type { LifeEvent } from '../types/game';

export const MILESTONE_AGES = [
  5, 7, 9, 11, 13, 15, 17, 18, 19, 21, 22, 23, 25, 27, 29, 31, 34, 36, 40,
];

export const LIFE_EVENTS: LifeEvent[] = [
  // ================= AGE 5 =================
  {
    id: 'age_5_school',
    age: 5,
    stage: 'childhood',
    category: 'Home',
    questNpc: 'rival',
    title: 'The Oversized School Uniform',
    prompt: (s) =>
      `It's your first week at school in ${s.cityName}. Maa bought a uniform two sizes too big ("do saal toh chalegi"). At lunch, your classmate ${s.rel.rivalName} laughs at your steel tiffin box with leftover roti-sabzi while he opens a shiny plastic box with Maggi.`,
    choices: [
      {
        id: 'ignore_eat',
        label: 'Quietly eat your roti-sabzi and share with the kid sitting alone',
        tag: 'Kindness',
        effect: {
          stats: { mentalPeace: 6, streetSmarts: 2 },
          rel: { maa: 6, friendBond: 10 },
        },
        outcomeTitle: 'A Quiet Friendship',
        outcomeText: (s) =>
          `You share half your paratha with ${s.rel.friendName}. He gives you his mango bite toffee. You learn early that not everyone in the outside world is cruel—if you look closely.`,
        mood: 'warm',
      },
      {
        id: 'snap_back',
        label: 'Tell him your Maa cooks better than his packet noodles',
        tag: 'Pride',
        effect: {
          stats: { streetSmarts: 6, izzat: 4, mentalPeace: -2 },
          rel: { rivalry: 12, maa: 4 },
        },
        outcomeTitle: 'First Rival Made',
        outcomeText: (s) =>
          `The class goes "oooooh!" ${s.rel.rivalName} glares at you. You win the moment, but you just made your first rival.`,
        mood: 'neutral',
      },
      {
        id: 'ask_maa_maggi',
        label: 'Go home and sulk to Maa that you want fancy tiffin & Maggi',
        tag: 'Comparison',
        effect: {
          stats: { mentalPeace: -5, izzat: 3 },
          rel: { maa: -5, papa: -4 },
        },
        outcomeTitle: 'The Silent Look',
        outcomeText:
          'Maa doesn’t scold you—she just looks tired and promises to make pasta on Sunday. Later that night, you hear Papa counting coins for the electricity bill. The guilt hits hard for a 5-year-old.',
        mood: 'bitter',
      },
    ],
  },

  // ================= AGE 7 (BRANCHED BY FAMILY BG) =================
  {
    id: 'age_7_shop_galla',
    age: 7,
    stage: 'childhood',
    category: 'Home',
    questNpc: 'papa',
    condition: (s) => s.familyBg === 'shop',
    title: 'Sitting at Papa’s Galla',
    prompt:
      'May summer afternoon, 44°C outside. Papa needs to go to the wholesale mandi and leaves you at the shop counter for an hour. A neighborhood uncle buys ₹35 of sugar and hands you a ₹50 note, trying to rush you.',
    choices: [
      {
        id: 'count_change_carefully',
        label: 'Count on your fingers, give exact ₹15 change, and write it in the diary',
        tag: 'Duniya-daari',
        effect: {
          stats: { streetSmarts: 10, academics: 4, izzat: 6 },
          rel: { papa: 10 },
        },
        outcomeTitle: 'Chhota Seth',
        outcomeText:
          'When Papa returns and checks the galla, every rupee matches. He pats your head and buys you a ₹10 Pepsi-cola ice stick.',
        mood: 'proud',
      },
      {
        id: 'sneak_chocolate',
        label: 'Give him change, then pocket one ₹5 Dairy Milk for yourself',
        tag: 'Childhood',
        effect: {
          stats: { mentalPeace: 6, streetSmarts: 3, money: -5 },
          rel: { papa: -4 },
        },
        outcomeTitle: 'Sweet Secret',
        outcomeText:
          'The chocolate melts in your mouth before Papa gets back. He notices one bar missing and gives you a suspicious look, but says nothing.',
        mood: 'warm',
      },
    ],
  },
  {
    id: 'age_7_nani_summer',
    age: 7,
    stage: 'childhood',
    category: 'Home',
    questNpc: 'papa',
    condition: (s) => s.familyBg !== 'shop',
    title: 'Power Cuts & Roof-Top Nights',
    prompt: (s) =>
      `June heat in ${s.cityName}. The transformer blew at 9 PM and the inverter just died. Papa spreads mats on the chhat (terrace), Maa brings soaked hand-fans, and ${s.rel.friendName} waves from the neighboring roof.`,
    choices: [
      {
        id: 'listen_papa_stories',
        label: 'Lie beside Papa and ask him about his own childhood',
        tag: 'Warmth',
        effect: {
          stats: { mentalPeace: 10, health: 4 },
          rel: { papa: 10, maa: 8 },
        },
        outcomeTitle: 'Under the Stars',
        outcomeText:
          'For once, Papa isn’t stressed about office files or bills. He tells you how he used to study under a streetlamp. You fall asleep feeling invincible.',
        mood: 'warm',
      },
      {
        id: 'paper_planes_friend',
        label: 'Throw paper planes and challenge your friend across the terrace gap',
        tag: 'Play',
        effect: {
          stats: { mentalPeace: 8, streetSmarts: 5 },
          rel: { friendBond: 10 },
        },
        outcomeTitle: 'Summer Kings',
        outcomeText:
          'Maa yells "neeche mat girna!" while you and your friend laugh till midnight. Childhood feels endless.',
        mood: 'warm',
      },
    ],
  },

  // ================= AGE 9 =================
  {
    id: 'age_9_cricket',
    age: 9,
    stage: 'childhood',
    category: 'Outside World',
    questNpc: 'friend',
    title: 'The Broken Window & Gali Politics',
    prompt:
      'During evening gali cricket, your straight drive shatters Uncle Verma’s ground-floor window. Everyone scatters like pigeons. Uncle Verma storms out yelling, holding your ₹40 rubber ball.',
    choices: [
      {
        id: 'own_up',
        label: 'Stay back, apologize, and face Papa at home',
        tag: 'Honesty',
        effect: {
          stats: { izzat: 8, mentalPeace: -6, money: -150 },
          rel: { papa: 8, friendBond: 6 },
        },
        outcomeTitle: 'Papa’s Lecture vs. Papa’s Respect',
        outcomeText:
          'Papa pays ₹150 to Uncle Verma without arguing, then gives you a 20-minute lecture on responsibility. Before sleeping, he quietly puts balm on your scraped knee.',
        mood: 'warm',
      },
      {
        id: 'blame_friend',
        label: 'Run away and let the neighborhood blame someone else',
        tag: 'Survival',
        effect: {
          stats: { streetSmarts: 6, mentalPeace: -8, izzat: -6 },
          rel: { friendBond: -14, rivalry: 8 },
        },
        outcomeTitle: 'Nobody Trusts a Runner',
        outcomeText:
          'You escape the scolding, but the whole gali knows it was your bat. Your friend stops passing you the strike for two weeks.',
        mood: 'harsh',
      },
    ],
  },

  // ================= AGE 11 =================
  {
    id: 'age_11_bully',
    age: 11,
    stage: 'childhood',
    category: 'Outside World',
    questNpc: 'stranger',
    title: 'Cruelty Outside the Gate',
    prompt: (s) =>
      `A senior boy cornered you near the cycle stand and demanded your ₹20 canteen money—the exact money Papa gave you for the whole week. ${s.rel.friendName} is watching from a distance, scared.`,
    choices: [
      {
        id: 'fight_back',
        label: 'Refuse and fight back—even if you get beaten up',
        tag: 'Courage',
        effect: {
          stats: { health: -10, streetSmarts: 14, mentalPeace: 6, izzat: 8 },
          rel: { friendBond: 10 },
          flags: { stoodUpToBully: true },
        },
        outcomeTitle: 'Bruised Lip, Unbroken Spine',
        outcomeText:
          'You get knocked down twice, your shirt tears, and you bleed from the lip—but you don’t hand over the ₹20. The bully never bothers you again. The world respects teeth.',
        mood: 'proud',
      },
      {
        id: 'give_money',
        label: 'Hand over the ₹20 quietly to avoid a scene at home',
        tag: 'Avoidance',
        effect: {
          stats: { money: -20, mentalPeace: -12, streetSmarts: -3 },
          rel: { papa: -2 },
        },
        outcomeTitle: 'The Longest Walk Home',
        outcomeText:
          'You walk home hungry, lying to Maa that you "wasn’t hungry at recess." That night you learn how lonely it feels when you don’t stand up for yourself.',
        mood: 'harsh',
      },
      {
        id: 'outsmart_crowd',
        label: 'Loudly shout "Sir! Look what he’s doing!" near the staff room',
        tag: 'Duniya-daari',
        effect: {
          stats: { streetSmarts: 10, izzat: 4, mentalPeace: 2 },
          rel: { rivalry: 6 },
        },
        outcomeTitle: 'Using the System',
        outcomeText:
          'The PT teacher steps out and drags the senior by the ear. You keep your ₹20 and learn that brains and timing beat raw muscle.',
        mood: 'neutral',
      },
    ],
  },

  // ================= AGE 13 =================
  {
    id: 'age_13_sharmaji',
    age: 13,
    stage: 'teen',
    category: 'Rivalry',
    questNpc: 'papa',
    title: 'The "Sharma-ji Ka Beta" Benchmark',
    prompt: (s) =>
      `Half-yearly results are out. You scored 78%—pretty decent! Then at the evening sabzi market, ${s.rel.rivalName}’s dad announces loudly that ${s.rel.rivalName} got 95% and already started Olympiad coaching. Papa goes completely silent on the scooter ride home.`,
    choices: [
      {
        id: 'grind_tuition',
        label: 'Ask Papa to put you in extra evening tuition and lock in',
        tag: 'Grind',
        effect: {
          stats: { academics: 12, mentalPeace: -10, health: -4, izzat: 8 },
          rel: { papa: 10, friendBond: -6 },
        },
        outcomeTitle: 'Goodbye, Evening Cricket',
        outcomeText:
          'Your evenings shrink to fluorescent-lit tuition rooms and R.D. Sharma problems. Papa looks relieved, though you barely see your friends anymore.',
        mood: 'neutral',
      },
      {
        id: 'talk_to_papa',
        label: 'Tell Papa honestly: "I’m trying my best, please don’t compare me"',
        tag: 'Honesty',
        effect: {
          stats: { mentalPeace: 8, izzat: -4, streetSmarts: 5 },
          rel: { papa: -4, maa: 8 },
        },
        outcomeTitle: 'A Generational Wall',
        outcomeText:
          'Papa snaps: "Main comparison nahi kar raha, duniya bahut cruel hai!" Still, Maa quietly serves you an extra mango after dinner. The pressure doesn’t vanish, but you feel heard.',
        mood: 'bitter',
      },
      {
        id: 'secret_rebellion',
        label: 'Nod respectfully at home, then sneak out for cyber-cafe gaming',
        tag: 'Escape',
        effect: {
          stats: { mentalPeace: 10, academics: -6, streetSmarts: 4, money: -100 },
          rel: { friendBond: 10, papa: -6 },
        },
        outcomeTitle: 'Double Life',
        outcomeText:
          'GTA Vice City at ₹20/hour becomes your therapy. You feel alive with your friends, though the dread of final exams looms.',
        mood: 'warm',
      },
    ],
  },

  // ================= AGE 15 =================
  {
    id: 'age_15_stream',
    age: 15,
    stage: 'teen',
    category: 'School/College',
    questNpc: 'papa',
    title: '10th Boards & The Stream Verdict',
    prompt: (s) =>
      `You cleared 10th Boards with ${s.stats.academics >= 55 ? '86%' : '73%'}. Now comes the defining Indian crossroads: Science (PCM/JEE), Commerce, or Arts. Relatives are already calling home with "free advice."`,
    choices: [
      {
        id: 'choose_science',
        label: 'Take Science (PCM) — "Safe option, engineering ke baad sab kar sakte ho"',
        tag: 'Society Approved',
        effect: {
          stats: { academics: 10, izzat: 14, mentalPeace: -12 },
          rel: { papa: 12, maa: 8 },
          flags: { stream: 'science' },
        },
        outcomeTitle: 'Welcome to the Rat Race',
        outcomeText:
          'Relatives nod approvingly. Papa buys you heavy reference books he can barely afford. You now belong to the 1.2 million-strong JEE army.',
        mood: 'neutral',
      },
      {
        id: 'choose_commerce',
        label: 'Take Commerce — Practical, balanced, eye on business/finance',
        tag: 'Pragmatic',
        effect: {
          stats: { streetSmarts: 8, academics: 6, mentalPeace: 4, izzat: 2 },
          rel: { papa: 2, maa: 4 },
          flags: { stream: 'commerce' },
        },
        outcomeTitle: 'A Calculated Detour',
        outcomeText:
          'Chacha raises an eyebrow ("Commerce? CA karoge kya?"), but Papa respects your clarity. You still have time to breathe and think.',
        mood: 'warm',
      },
      {
        id: 'choose_arts',
        label: 'Fight for Humanities / Design — Follow what you actually enjoy',
        tag: 'Rebel',
        effect: {
          stats: { mentalPeace: 14, izzat: -14, streetSmarts: 6 },
          rel: { papa: -14, maa: -4 },
          flags: { stream: 'arts' },
        },
        outcomeTitle: 'The House Goes Cold',
        outcomeText:
          'Papa doesn’t talk to you properly for a month ("Ladka haath se nikal gaya"). It hurts deeply, yet for the first time, your mind feels like your own.',
        mood: 'harsh',
      },
    ],
  },

  // ================= AGE 17 (BRANCHED BY STREAM) =================
  {
    id: 'age_17_coaching_science',
    age: 17,
    stage: 'teen',
    category: 'School/College',
    questNpc: 'rival',
    condition: (s) => s.flags.stream === 'science' || s.flags.stream === 'undecided',
    title: '4 AM Alarms & The JEE Breaking Point',
    prompt: (s) =>
      `Class 12th + JEE coaching is brutal. You haven’t slept 7 hours in months. ${s.rel.rivalName} just topped the mock test batch, while you’re stuck in Batch B3. Your chest feels tight before every Sunday test.`,
    choices: [
      {
        id: 'cheat_mock',
        label: 'Peek at the topper’s OMR sheet in the next test to survive the rank list',
        tag: 'Shortcut',
        effect: {
          stats: { izzat: 6, mentalPeace: -10, streetSmarts: 4, academics: -4 },
          flags: { cheatedInExam: true },
        },
        outcomeTitle: 'Hollow Rank',
        outcomeText:
          'Your rank jumps 40 spots. Papa smiles when he sees the SMS, and that smile makes you feel sick to your stomach.',
        mood: 'bitter',
      },
      {
        id: 'push_healthy',
        label: 'Drop one toxic mock-test comparison, sleep 7 hours, study smart',
        tag: 'Balance',
        effect: {
          stats: { health: 8, mentalPeace: 10, academics: 8 },
          rel: { maa: 6 },
        },
        outcomeTitle: 'Protecting Your Sanity',
        outcomeText:
          'Maa notices you eating properly again. You may not be Rank 1, but you stop hating waking up in the morning.',
        mood: 'warm',
      },
      {
        id: 'burnout_grind',
        label: 'Chug black coffee, pull 15-hour days, prove everyone wrong',
        tag: 'Obsession',
        effect: {
          stats: { academics: 14, health: -14, mentalPeace: -16, izzat: 6 },
          flags: { burnedOut: true },
        },
        outcomeTitle: 'Running on Fumes',
        outcomeText:
          'Your marks climb, but your hair starts thinning at 17 and your temper snaps at Maa for no reason.',
        mood: 'harsh',
      },
    ],
  },
  {
    id: 'age_17_commerce_ca',
    age: 17,
    stage: 'teen',
    category: 'School/College',
    questNpc: 'rival',
    condition: (s) => s.flags.stream === 'commerce',
    title: 'Balance Sheets & CA Pressure',
    prompt: (s) =>
      `Class 12th Commerce is going smoothly, until every relative starts asking: "CA Foundation de rahe ho na?" Meanwhile, ${s.rel.rivalName}’s parents brag about his Science coaching.`,
    choices: [
      {
        id: 'ca_prep_grind',
        label: 'Enroll in CA Foundation coaching and master accounting early',
        tag: 'Ambition',
        effect: {
          stats: { academics: 12, izzat: 10, mentalPeace: -8, money: -5000 },
          rel: { papa: 8 },
        },
        outcomeTitle: 'Numbers in Your Sleep',
        outcomeText:
          'Debit-credit rules haunt your dreams, but relatives finally stop treating Commerce like a "second-class" stream.',
        mood: 'neutral',
      },
      {
        id: 'practical_finance',
        label: 'Focus on Boards + learn real-world Excel, markets, and communication',
        tag: 'Duniya-daari',
        effect: {
          stats: { streetSmarts: 12, academics: 6, mentalPeace: 8 },
          rel: { friendBond: 6 },
        },
        outcomeTitle: 'Beyond Textbooks',
        outcomeText:
          'While others memorize definitions, you start understanding how real businesses and money actually move.',
        mood: 'warm',
      },
    ],
  },
  {
    id: 'age_17_arts_skeptics',
    age: 17,
    stage: 'teen',
    category: 'School/College',
    questNpc: 'rival',
    condition: (s) => s.flags.stream === 'arts',
    title: 'Aunties, Taunts & Your Portfolio',
    prompt: (s) =>
      `At a family dinner, your uncle smirks: "Arts leke kya karoge? Drawing banaoge?" ${s.rel.rivalName} grins from the corner. Papa stares at his plate, visibly uncomfortable.`,
    choices: [
      {
        id: 'show_work_calmly',
        label: 'Calmly explain design, media, and law careers with real salary facts',
        tag: 'Composure',
        effect: {
          stats: { streetSmarts: 10, izzat: 8, mentalPeace: 6 },
          rel: { papa: 10, maa: 8 },
        },
        outcomeTitle: 'Silencing the Table',
        outcomeText:
          'Uncle has no counter-argument. On the ride home, Papa says quietly: "Tu mehnat kar, main dekh lunga."',
        mood: 'proud',
      },
      {
        id: 'channel_into_craft',
        label: 'Ignore the room and pour every ounce of anger into your craft/portfolio',
        tag: 'Focus',
        effect: {
          stats: { academics: 12, mentalPeace: 4, izzat: -2 },
          rel: { rivalry: 10 },
        },
        outcomeTitle: 'Silent Fire',
        outcomeText:
          'You stop explaining yourself to people who don’t want to understand. Your portfolio starts looking genuinely sharp.',
        mood: 'neutral',
      },
    ],
  },

  // ================= AGE 18 =================
  {
    id: 'age_18_college_choice',
    age: 18,
    stage: 'teen',
    category: 'Home',
    questNpc: 'papa',
    title: '12th Results & The Fee Receipt',
    prompt: (s) =>
      s.flags.cheatedInExam
        ? '12th results are out. You passed, though your actual entrance score was lower than your mock ranks—a quiet reminder of that cheated test. You got a decent outstation college offer (₹1.4L/year). You catch Papa checking PF loan eligibility on his phone.'
        : '12th results are out. You didn’t crack the ultra-elite govt tier, but you got a solid outstation college offer. The annual fee is ₹1.4 Lakhs. You accidentally see Papa checking his PF loan eligibility on his phone.',
    choices: [
      {
        id: 'go_hostel_loan',
        label: 'Take the outstation college + education loan, vow to pay it back',
        tag: 'Independence',
        effect: {
          stats: { streetSmarts: 12, mentalPeace: 6, money: -20000, izzat: 6 },
          rel: { papa: 8, maa: -4 },
        },
        outcomeTitle: 'Tears at the Railway Station',
        outcomeText:
          'Maa packs homemade mathri and pickles in your trolley. Papa hands you ₹2,000 extra at the train window and walks away fast so you don’t see his eyes.',
        mood: 'warm',
      },
      {
        id: 'stay_local',
        label: 'Join the cheaper local college at home to save Papa’s PF',
        tag: 'Sacrifice',
        effect: {
          stats: { money: 15000, academics: -4, mentalPeace: -6, izzat: 4 },
          rel: { papa: 14, maa: 12 },
        },
        outcomeTitle: 'Staying Back',
        outcomeText:
          'You stay in your childhood bedroom. You save the family lakhs, though watching friends post hostel stories stings a little.',
        mood: 'bitter',
      },
    ],
  },

  // ================= AGE 19 =================
  {
    id: 'age_19_college_ragging',
    age: 19,
    stage: 'college',
    category: 'Outside World',
    questNpc: 'stranger',
    title: 'Senior Politics & Finding Your Tribe',
    prompt: (s) =>
      s.flags.stoodUpToBully
        ? 'First month of college. A group of local seniors corners your batchmates at the chai tapri, demanding "intro" and forcing a quiet guy to dance. You remember that 11-year-old kid at the cycle stand.'
        : 'First month of college. A group of local seniors corners your batchmates at the chai tapri, demanding "intro" and forcing a quiet guy from a village to dance.',
    choices: [
      {
        id: 'stand_for_batchmate',
        label: 'Step in front of him: "Hum sab saath hain, intro khatam karo"',
        tag: 'Spine',
        effect: {
          stats: { streetSmarts: 12, health: -4, izzat: 10, mentalPeace: 6 },
          rel: { friendBond: 14, rivalry: 8 },
        },
        outcomeTitle: 'Respect Earned',
        outcomeText:
          'Things get heated, a senior shoves you, and your batchmates finally step up behind you. That night, you gain brothers for life.',
        mood: 'proud',
      },
      {
        id: 'play_diplomat',
        label: 'Crack a joke to defuse the tension and buy everyone ₹10 chai',
        tag: 'Duniya-daari',
        effect: {
          stats: { streetSmarts: 14, money: -120, mentalPeace: 4 },
          rel: { friendBond: 8 },
        },
        outcomeTitle: 'Smooth Operator',
        outcomeText:
          'Even the seniors laugh. Nobody gets hurt, and you realize charm is a superpower in India.',
        mood: 'warm',
      },
      {
        id: 'keep_head_down',
        label: 'Stay silent at the back—don’t invite trouble in first year',
        tag: 'Caution',
        effect: {
          stats: { mentalPeace: -8, academics: 4, streetSmarts: -2 },
          rel: { friendBond: -6 },
        },
        outcomeTitle: 'Safe, But Small',
        outcomeText:
          'You stay out of trouble, yet you avoid eye contact with that batchmate for the rest of the semester.',
        mood: 'harsh',
      },
    ],
  },

  // ================= AGE 21 =================
  {
    id: 'age_21_betrayal',
    age: 21,
    stage: 'college',
    category: 'Friendship',
    questNpc: 'friend',
    title: 'Money, Friendship & Betrayal',
    prompt: (s) =>
      `Final year of college. ${s.rel.friendName} begs you for ₹8,000 from your internship savings for an "urgent family issue." Something in his voice feels slightly off, though he’s been your friend for years.`,
    choices: [
      {
        id: 'spot_lie_early',
        label: 'Ask specific questions first—catch the Goa trip lie before lending',
        tag: 'Duniya-daari Check',
        isLocked: (s) => s.stats.streetSmarts < 55,
        lockReason: 'Requires Duniya-daari ≥ 55',
        effect: {
          stats: { streetSmarts: 8, mentalPeace: 6 },
          rel: { friendBond: -15 },
          friendStatus: 'drifted',
        },
        outcomeTitle: 'Saved ₹8,000 & Your Peace',
        outcomeText:
          'When you ask for his dad’s number to transfer directly, he stammers and hangs up. Two days later he’s in Goa. It hurts, but you weren’t played.',
        mood: 'proud',
      },
      {
        id: 'confront_cut_off',
        label: 'Lend it, discover the Goa stories, confront him and recover ₹5,000',
        tag: 'Boundaries',
        effect: {
          stats: { money: -3000, streetSmarts: 14, mentalPeace: -6 },
          rel: { friendBond: -40 },
          friendStatus: 'betrayed',
          flags: { betrayedByFriend: true },
        },
        outcomeTitle: 'An Expensive Lesson',
        outcomeText:
          'You get ₹5,000 back after an ugly argument. You lose a friend, but you’ll never be an easy target again.',
        mood: 'harsh',
      },
      {
        id: 'forgive_with_boundary',
        label: 'Lend it, write off the ₹8,000 loss when you find out, and keep distance',
        tag: 'Maturity',
        effect: {
          stats: { money: -8000, mentalPeace: 4, streetSmarts: 10 },
          rel: { friendBond: -20 },
          friendStatus: 'drifted',
        },
        outcomeTitle: 'Quiet Distance',
        outcomeText:
          'It hurts like hell, but you refuse to let bitterness rot your head before placements.',
        mood: 'bitter',
      },
    ],
  },

  // ================= AGE 22 =================
  {
    id: 'age_22_placement',
    age: 22,
    stage: 'college',
    category: 'Career',
    questNpc: 'stranger',
    title: 'Placement Season & The Package Tag',
    prompt: (s) =>
      `Graduation month. ${s.rel.rivalName} just bagged a flashy ₹12 LPA offer and updated LinkedIn in 10 minutes. Based on your journey so far, it’s time to pick your launchpad.`,
    choices: [
      {
        id: 'take_it_corp',
        label: 'Join an IT / corporate services company (₹4.2 LPA) — immediate income',
        tag: 'Stability',
        effect: {
          stats: { money: 25000, izzat: 8, mentalPeace: 4 },
          rel: { papa: 12, maa: 12 },
          flags: { career: 'it_corp', monthlySalary: 32000 },
        },
        outcomeTitle: 'First Offer Letter',
        outcomeText:
          'Maa distributes pedha to the neighbors. It’s not ₹12 LPA, but it’s honest money and Papa finally sleeps without worrying.',
        mood: 'warm',
      },
      {
        id: 'join_startup',
        label: 'Join an early-stage startup (₹30k/mo) — chaotic, high learning, zero security',
        tag: 'Hustle',
        effect: {
          stats: { streetSmarts: 12, academics: 10, izzat: -4, mentalPeace: -4, money: 15000 },
          rel: { papa: -4 },
          flags: { career: 'startup', monthlySalary: 30000 },
        },
        outcomeTitle: 'Betting on Yourself',
        outcomeText:
          'Relatives ask "company ka naam kabhi suna nahi?" You ignore them and dive into real-world building.',
        mood: 'proud',
      },
      {
        id: 'govt_prep',
        label: 'Skip private jobs — prepare 1–2 years for UPSC / SSC / Govt exams',
        tag: 'Sarkari Dream',
        effect: {
          stats: { academics: 10, izzat: 10, mentalPeace: -12, money: -10000 },
          rel: { papa: 10 },
          flags: { career: 'govt_prep', monthlySalary: 0 },
        },
        outcomeTitle: 'Into the Mukherjee Nagar Grind',
        outcomeText:
          'Unemployed at 22, living off Papa’s support, chasing a 0.2% selection rate. The stakes are sky-high.',
        mood: 'neutral',
      },
      {
        id: 'take_family_biz',
        label: 'Join & modernize Papa’s shop/business with digital billing & wholesale',
        tag: 'Family Legacy',
        condition: (s) => s.familyBg === 'shop' || s.stats.streetSmarts >= 65,
        effect: {
          stats: { streetSmarts: 14, money: 20000, izzat: 4, mentalPeace: 2 },
          rel: { papa: 16, maa: 10 },
          flags: { career: 'family_biz', monthlySalary: 35000 },
        },
        outcomeTitle: 'New Blood at the Counter',
        outcomeText:
          'Relatives whisper "degree waste ki," until your UPI + inventory system doubles daily margins.',
        mood: 'proud',
      },
    ],
  },

  // ================= AGE 23 =================
  {
    id: 'age_23_first_salary',
    age: 23,
    stage: 'earlyCareer',
    category: 'Home',
    questNpc: 'maa',
    title: 'First Earnings & The Reality of Bills',
    prompt: (s) =>
      s.flags.career === 'govt_prep'
        ? 'You’re in your second year of exam prep. Friends are posting Goa & iPhone photos while you calculate ₹150 mess bills. Maa calls asking if you need money.'
        : `Your monthly income hits: ₹${s.flags.monthlySalary.toLocaleString('en-IN')}. Rent, commute, and tiffin already eat half. Maa-Papa say "we don’t need anything," though Papa’s 12-year-old scooter broke down twice this week.`,
    choices: [
      {
        id: 'send_home',
        label: 'Send ₹10,000 home / gift Maa a saree & fix Papa’s scooter',
        tag: 'Family First',
        condition: (s) => s.flags.career !== 'govt_prep',
        effect: {
          stats: { money: -10000, mentalPeace: 12, izzat: 10 },
          rel: { papa: 16, maa: 18 },
          flags: { sentMoneyHome: true },
        },
        outcomeTitle: 'The Moment You Become a Man',
        outcomeText:
          'Maa cries on the video call. Papa says "paise kyun bheje, khud ke liye rakh," then brags about it to the milkman the next morning.',
        mood: 'warm',
      },
      {
        id: 'save_invest',
        label: 'Start a ₹5,000/mo SIP and build your emergency fund quietly',
        tag: 'Financial Sense',
        effect: {
          stats: { money: 15000, streetSmarts: 8, mentalPeace: 6 },
          rel: { papa: 6 },
          flags: { investedEarly: true },
        },
        outcomeTitle: 'Quiet Compounding',
        outcomeText:
          'You resist the peer pressure to buy an EMI phone. Watching your emergency fund grow gives you real peace.',
        mood: 'neutral',
      },
      {
        id: 'lifestyle_flex',
        label: 'Buy an iPhone on No-Cost EMI to match your peers',
        tag: 'Show-off',
        effect: {
          stats: { izzat: 8, money: -15000, mentalPeace: -8 },
          flags: { monthlyEmi: 6000 },
        },
        outcomeTitle: 'The EMI Trap',
        outcomeText:
          'The mirror selfie gets 120 likes. By the 18th of next month, you’re eating ₹20 Maggi to pay the credit card bill.',
        mood: 'bitter',
      },
      {
        id: 'refuse_maa_money_prep',
        label: 'Tell Maa "I have enough," and start teaching evening tuitions to survive',
        tag: 'Self-Respect',
        condition: (s) => s.flags.career === 'govt_prep',
        effect: {
          stats: { money: 8000, streetSmarts: 10, health: -6, mentalPeace: 4 },
          rel: { maa: 12, papa: 10 },
        },
        outcomeTitle: 'Pride in the Hostel Room',
        outcomeText:
          'You teach Class 10 kids for 2 hours a day to cover your mess bill. It’s exhausting, but you sleep with dignity.',
        mood: 'proud',
      },
    ],
  },

  // ================= AGE 25 (BRANCHED BY CAREER) =================
  {
    id: 'age_25_govt_exam_verdict',
    age: 25,
    stage: 'earlyCareer',
    category: 'Career',
    questNpc: 'papa',
    condition: (s) => s.flags.career === 'govt_prep',
    title: 'Attempt #2: The Final Merit List',
    prompt: (s) =>
      `Two years in a cramped study room. Hair fall, library chai, and relatives asking "kya bana?" The final State PSC / SSC merit list drops tonight. Your Skill is ${s.stats.academics}/100.`,
    choices: [
      {
        id: 'crack_govt_exam',
        label: 'Check your roll number — you prepared relentlessly for this!',
        tag: 'Skill Check',
        isLocked: (s) => s.stats.academics < 70,
        lockReason: 'Requires Skill ≥ 70',
        effect: {
          stats: { izzat: 28, mentalPeace: 20, money: 50000 },
          rel: { papa: 25, maa: 25 },
          flags: { clearedGovtExam: true, monthlySalary: 68000 },
        },
        outcomeTitle: 'SELECTED!',
        outcomeText:
          'Your roll number is on page 4. Papa sits down on the sofa and cries openly for the first time in your life. The whole mohalla shows up with mithai.',
        mood: 'proud',
      },
      {
        id: 'pivot_to_corporate',
        label: 'Missed by 3 marks — swallow your ego and pivot to corporate/tech',
        tag: 'Resilience',
        effect: {
          stats: { streetSmarts: 14, mentalPeace: -4, money: 20000 },
          rel: { papa: -2, maa: 8 },
          flags: { career: 'it_corp', monthlySalary: 42000 },
        },
        outcomeTitle: 'A Painful Pivot',
        outcomeText:
          'Starting at 25 in a corporate job feels late, but your discipline from exam prep helps you catch up fast.',
        mood: 'bitter',
      },
    ],
  },
  {
    id: 'age_25_family_biz_udhaar',
    age: 25,
    stage: 'earlyCareer',
    category: 'Career',
    questNpc: 'stranger',
    condition: (s) => s.flags.career === 'family_biz',
    title: 'Udhaar Politics & Wholesale Hustle',
    prompt:
      'Business is growing under you, but a wealthy local contractor who owes your shop ₹85,000 is dodging your calls—and threatening to take his business elsewhere if you press him.',
    choices: [
      {
        id: 'firm_recovery',
        label: 'Visit his site with polite firmness and lock in a payment schedule',
        tag: 'Duniya-daari',
        effect: {
          stats: { money: 85000, streetSmarts: 14, izzat: 10, mentalPeace: 4 },
          rel: { papa: 12 },
          flags: { monthlySalary: 58000 },
        },
        outcomeTitle: 'Respect at the Mandi',
        outcomeText:
          'He pays ₹50,000 on the spot and clears the rest in two weeks. Word spreads that the young boss isn’t soft.',
        mood: 'proud',
      },
      {
        id: 'expand_online',
        label: 'Write off part of the bad debt and launch B2B WhatsApp/online delivery',
        tag: 'Growth',
        effect: {
          stats: { money: 35000, academics: 10, streetSmarts: 10 },
          flags: { monthlySalary: 64000 },
        },
        outcomeTitle: 'Modernizing the Shop',
        outcomeText:
          'Your monthly turnover jumps 40%. Even your skeptical relatives start asking you for business advice.',
        mood: 'warm',
      },
    ],
  },
  {
    id: 'age_25_office_politics',
    age: 25,
    stage: 'earlyCareer',
    category: 'Career',
    questNpc: 'stranger',
    condition: (s) => s.flags.career !== 'govt_prep' && s.flags.career !== 'family_biz',
    title: 'The Cruelty of Office Politics',
    prompt:
      'You stayed back until 10 PM for three weeks to ship a critical project. In the leadership review, your manager presents your slides with his own name on the cover and tells the VP "the junior just helped with formatting."',
    choices: [
      {
        id: 'receipts_confront',
        label: 'Politely speak up in the meeting with commit logs & data ready',
        tag: 'Courage',
        effect: {
          stats: { streetSmarts: 14, mentalPeace: 8, izzat: 10 },
          rel: { rivalry: 15 },
          flags: { confrontedBoss: true, monthlySalary: 56000 },
        },
        outcomeTitle: 'Feared, Not Exploited',
        outcomeText:
          'The room goes dead silent. Your manager’s face turns red, but the VP notices your sharpness and pulls you onto a better team two months later.',
        mood: 'proud',
      },
      {
        id: 'switch_job',
        label: 'Say nothing today, quietly grind interviews, and switch for a 60% hike',
        tag: 'Duniya-daari',
        effect: {
          stats: { streetSmarts: 16, money: 45000, mentalPeace: 10, academics: 8 },
          flags: { career: 'it_corp', monthlySalary: 72000 },
        },
        outcomeTitle: 'Silent Exit, Loud Hike',
        outcomeText:
          'Three months later, you drop your resignation mail. Your manager suddenly offers a 15% retention raise—you smile and decline.',
        mood: 'proud',
      },
      {
        id: 'swallow_it',
        label: 'Swallow the insult—"naukri bachani hai, boss se panga nahi"',
        tag: 'Fear',
        effect: {
          stats: { mentalPeace: -16, health: -6, streetSmarts: -4 },
        },
        outcomeTitle: 'Slow Burnout',
        outcomeText:
          'You keep your job, but every Sunday night brings a pit in your stomach. You realize why older colleagues look so tired.',
        mood: 'harsh',
      },
    ],
  },

  // ================= AGE 27 =================
  {
    id: 'age_27_love_or_pressure',
    age: 27,
    stage: 'earlyCareer',
    category: 'Shaadi',
    questNpc: 'maa',
    title: '"Beta, Umra Ho Gayi Hai"',
    prompt:
      'You’re 27. Every wedding you attend, aunties ask "tera number kab?" Meanwhile, you’ve grown close to Ananya—smart, kind, works in another city, different community. At the same time, Maa has already shared your biodata on three family WhatsApp groups.',
    choices: [
      {
        id: 'commit_ananya',
        label: 'Commit to Ananya and prepare for the tough conversation at home',
        tag: 'Love',
        effect: {
          stats: { mentalPeace: 8, izzat: -8, streetSmarts: 6 },
          rel: { papa: -10, maa: -6, partnerBond: 25 },
          partnerName: 'Ananya',
          marriageType: 'dating',
        },
        outcomeTitle: 'Choosing Your Person',
        outcomeText:
          'You tell Ananya you’re serious. You know convincing both families will be a storm, but for once you aren’t living by a WhatsApp group’s timeline.',
        mood: 'warm',
      },
      {
        id: 'arranged_route',
        label: 'End things gently before it gets messy and enter the Arranged Marriage market',
        tag: 'Duty',
        effect: {
          stats: { izzat: 12, mentalPeace: -10 },
          rel: { papa: 12, maa: 14 },
          partnerName: 'Priya',
          marriageType: 'arranged',
        },
        outcomeTitle: 'The Chai-Samosa Interviews',
        outcomeText:
          'Your weekends become biodata PDFs, salary verifications, and awkward living-room meetings. Maa is ecstatic; you feel like a product on display.',
        mood: 'bitter',
      },
      {
        id: 'focus_career_delay',
        label: 'Tell Maa-Papa firmly: "Give me 2 more years to build my base first"',
        tag: 'Focus',
        effect: {
          stats: { money: 35000, academics: 6, mentalPeace: 4, izzat: -4 },
          rel: { maa: -6 },
          marriageType: 'none',
        },
        outcomeTitle: 'Buying Time',
        outcomeText:
          'Maa sighs dramatically on every Sunday call, but you use the peace to stabilize your finances and health.',
        mood: 'neutral',
      },
    ],
  },

  // ================= AGE 29 =================
  {
    id: 'age_29_shaadi',
    age: 29,
    stage: 'adulthood',
    category: 'Shaadi',
    questNpc: 'partner',
    title: 'The Great Indian Wedding Bill',
    prompt: (s) =>
      s.rel.marriageType === 'dating'
        ? `It’s time to marry ${s.rel.partnerName}. After months of emotional blackmail and late-night talks, Papa finally agrees—on one condition: "Log kya kahenge, shaadi dhang se honi chahiye." The wedding estimate is ₹14 Lakhs.`
        : s.rel.marriageType === 'arranged'
          ? `Your arranged match with ${s.rel.partnerName} is fixed! She seems genuinely thoughtful, and you actually clicked over coffee. Now both families want a grand 400-guest wedding costing ₹14 Lakhs.`
          : 'Relatives have stopped asking politely—now they send matches weekly. You meet Meera, an independent, grounded woman who also hates fake show-off. You both consider a simple wedding.',
    choices: [
      {
        id: 'simple_wedding',
        label: 'Put your foot down: Court marriage + intimate 60-person reception',
        tag: 'Practical',
        effect: (s) => ({
          stats: { money: -150000, mentalPeace: 14, izzat: -8 },
          rel: { papa: -4, partnerBond: 20 },
          partnerName: s.rel.partnerName ?? 'Meera',
          marriageType: s.rel.marriageType === 'dating' ? 'love' : 'arranged',
        }),
        outcomeTitle: 'Debt-Free Beginning',
        outcomeText:
          'A few buas and chachas complain about the missing DJ and 18-item buffet—for exactly 3 days. You start married life with zero wedding debt and a partner who respects your spine.',
        mood: 'proud',
      },
      {
        id: 'grand_wedding',
        label: 'Take a personal loan & drain savings to give Maa-Papa their dream wedding',
        tag: 'Log Kya Kahenge',
        effect: (s) => ({
          stats: { money: -500000, izzat: 16, mentalPeace: -14 },
          rel: { papa: 14, maa: 16, partnerBond: 8 },
          partnerName: s.rel.partnerName ?? 'Meera',
          marriageType: s.rel.marriageType === 'dating' ? 'love' : 'arranged',
          flags: { monthlyEmi: s.flags.monthlyEmi + 18000 },
        }),
        outcomeTitle: 'Lights, Camera, EMI',
        outcomeText:
          'The photos look royal. Everyone praises the paneer tikka. On Monday morning, you wake up to a ₹18,000/month EMI for the next 4 years.',
        mood: 'bitter',
      },
    ],
  },

  // ================= AGE 31 =================
  {
    id: 'age_31_sandwich_gen',
    age: 31,
    stage: 'adulthood',
    category: 'Home',
    questNpc: 'maa',
    title: 'The Sandwich Generation',
    prompt: (s) =>
      `You’re 31. Papa needs a minor knee surgery (₹1.8 Lakhs, insurance covers half). Meanwhile, ${s.rel.partnerName ?? 'your spouse'} wants to move closer to work, and your old rival ${s.rel.rivalName} just bought a 3BHK flat.`,
    choices: [
      {
        id: 'cover_papa_simple_life',
        label: 'Pay Papa’s hospital bill without blinking, stay in a modest rented flat',
        tag: 'Anchor',
        effect: {
          stats: { money: -90000, mentalPeace: 10, izzat: 8 },
          rel: { papa: 18, maa: 16, partnerBond: 8 },
        },
        outcomeTitle: 'Quiet Strength',
        outcomeText:
          'Sitting outside the OT holding Maa’s hand, you realize none of the LinkedIn flexes matter. Papa walks again, and your home feels solid.',
        mood: 'warm',
      },
      {
        id: 'buy_flat_emi',
        label: 'Stretch everything—buy the 2BHK on a 20-year home loan + cover Papa’s bill',
        tag: 'Milestone',
        effect: (s) => ({
          stats: { money: -250000, izzat: 18, mentalPeace: -16, health: -6 },
          rel: { papa: 10, partnerBond: 10 },
          flags: { boughtHome: true, monthlyEmi: s.flags.monthlyEmi + 28000 },
        }),
        outcomeTitle: 'Keys & Chains',
        outcomeText:
          'You hold the house keys with pride—and immediately realize you cannot afford to lose your job for the next 15 years.',
        mood: 'neutral',
      },
    ],
  },

  // ================= AGE 34 =================
  {
    id: 'age_34_crossroads',
    age: 34,
    stage: 'adulthood',
    category: 'Career',
    questNpc: 'partner',
    title: 'The 34-Year-Old Crossroads',
    prompt: (s) =>
      `You’re now a father to a curious little boy. ${s.rel.rivalName} is a VP burning out on blood-pressure pills. You get offered two paths: a safe senior role with predictable hours, or a risky leadership/founder leap.`,
    choices: [
      {
        id: 'balanced_senior',
        label: 'Take the balanced senior role — be home by 7 PM for dinner & bedtime',
        tag: 'Presence',
        effect: {
          stats: { health: 10, mentalPeace: 16, money: 120000 },
          rel: { partnerBond: 14, maa: 8, papa: 8 },
          hasChild: true,
        },
        outcomeTitle: 'Breaking the Cycle',
        outcomeText:
          'Your son runs to the door when you come home—not afraid of you, just happy you’re there. You’re giving him what your father was too stressed to give.',
        mood: 'warm',
      },
      {
        id: 'high_risk_leap',
        label: 'Take the high-stakes leap — chase generational wealth & top status',
        tag: 'Ambition',
        effect: (s) => ({
          stats: { money: 350000, izzat: 14, health: -10, mentalPeace: -12, streetSmarts: 10 },
          rel: { partnerBond: -8 },
          hasChild: true,
          flags: { monthlySalary: Math.max(s.flags.monthlySalary, 140000) },
        }),
        outcomeTitle: 'Top of the Hill',
        outcomeText:
          'The bank balance finally stops scaring you. You miss a few school events, though you promise yourself next year will be slower.',
        mood: 'proud',
      },
    ],
  },

  // ================= AGE 36 =================
  {
    id: 'age_36_full_circle',
    age: 36,
    stage: 'adulthood',
    category: 'Home',
    questNpc: 'maa',
    title: 'Full Circle',
    prompt:
      'Sunday afternoon. Your 5-year-old son comes home from school saying a kid laughed at his steel tiffin box. You look at your graying temples in the mirror, and suddenly you understand every silent sacrifice your father ever made.',
    choices: [
      {
        id: 'gentle_wisdom',
        label: 'Sit beside him, tell him your own story, and promise he never has to be anyone else',
        tag: 'Legacy',
        effect: {
          stats: { mentalPeace: 16, izzat: 6 },
          rel: { papa: 12, maa: 12, partnerBond: 12 },
        },
        outcomeTitle: 'A New Mindset',
        outcomeText:
          'He smiles and asks if you’ll play gully cricket with him at 5 PM. You say yes—and mean it.',
        mood: 'warm',
      },
      {
        id: 'tough_world_lesson',
        label: 'Tell him the world is tough—teach him to stand tall and never let anyone look down on him',
        tag: 'Resilience',
        effect: {
          stats: { streetSmarts: 10, izzat: 10, mentalPeace: 6 },
          rel: { papa: 10 },
        },
        outcomeTitle: 'Armor for the World',
        outcomeText:
          'He nods seriously, clutching his bat. You pray he grows up strong enough to face the world, and soft enough to still love home.',
        mood: 'proud',
      },
    ],
  },

  // ================= AGE 40 (FINALE) =================
  {
    id: 'age_40_torch_passed',
    age: 40,
    stage: 'adulthood',
    category: 'Home',
    questNpc: 'papa',
    title: 'The Torch Passes',
    prompt: (s) =>
      `You turn 40. Papa finally retires—his hands shake slightly when he signs his last register. Maa wants to visit Char Dham / their dream pilgrimage. Meanwhile, your old rival ${s.rel.rivalName} invites you to a school reunion where everyone will measure each other’s lives.`,
    choices: [
      {
        id: 'fund_parents_trip',
        label: 'Sponsor Maa-Papa’s dream trip & skip the ego-flexing reunion',
        tag: 'Gratitude',
        effect: {
          stats: { money: -80000, mentalPeace: 18, izzat: 8 },
          rel: { papa: 18, maa: 20, partnerBond: 10 },
          flags: { parentsRetired: true },
        },
        outcomeTitle: 'The Best ROI in Life',
        outcomeText:
          'Maa sends you a selfie from the mountains, smiling like a 20-year-old. You don’t need a reunion to know you made it.',
        mood: 'warm',
      },
      {
        id: 'reunion_closure',
        label: 'Go to the reunion with grace—buy dinner for the whole table, zero bragging',
        tag: 'Closure',
        effect: (s) => ({
          stats: { money: -15000, izzat: 14, mentalPeace: 10, streetSmarts: 6 },
          rel: { rivalry: -Math.min(s.rel.rivalry, 20) },
          flags: { parentsRetired: true },
        }),
        outcomeTitle: 'Old Rivals, Gray Hair',
        outcomeText:
          'You and your old rival end up laughing about that ₹40 rubber ball and 10th Boards. Time softens even the sharpest edges.',
        mood: 'proud',
      },
    ],
  },

  // ================= DYNAMIC CRISES & RANDOM SLICE-OF-LIFE =================
  {
    id: 'crisis_burnout',
    age: 24,
    stage: 'earlyCareer',
    category: 'Crisis',
    questNpc: 'maa',
    isRandom: true,
    condition: (s) => s.stats.mentalPeace <= 22,
    title: 'Crisis: 3 AM Panic Attack',
    prompt:
      'Months of swallowing stress finally catch up. At 3 AM, your heart races, the ceiling spins, and you can’t catch your breath. Your phone sits beside you.',
    choices: [
      {
        id: 'call_maa_therapy',
        label: 'Call Maa at 3 AM, take 3 days off, and book a real doctor/therapist',
        tag: 'Healing',
        effect: {
          stats: { mentalPeace: 24, health: 10, money: -6000 },
          rel: { maa: 10 },
        },
        outcomeTitle: 'Asking for Help',
        outcomeText:
          'Maa stays on the call till sunrise. You learn that strength isn’t suffering silently.',
        mood: 'warm',
      },
      {
        id: 'push_through_crisis',
        label: 'Splash cold water on your face and log in at 9 AM anyway',
        tag: 'Denial',
        effect: {
          stats: { health: -10, mentalPeace: 5, izzat: 4 },
          flags: { burnedOut: true },
        },
        outcomeTitle: 'Running on Scar Tissue',
        outcomeText:
          'You survive the week, but your body keeps the score.',
        mood: 'harsh',
      },
    ],
  },
  {
    id: 'crisis_health_dengue',
    age: 26,
    stage: 'earlyCareer',
    category: 'Crisis',
    questNpc: 'maa',
    isRandom: true,
    condition: (s) => s.stats.health <= 25,
    title: 'Crisis: Monsoon Dengue & Hospital Deposit',
    prompt:
      'Ignoring your health caught up. High fever, dropping platelets, and a private hospital asking for ₹35,000 upfront deposit.',
    choices: [
      {
        id: 'pay_recover_properly',
        label: 'Pay for proper treatment and rest two full weeks',
        tag: 'Recovery',
        effect: {
          stats: { health: 28, mentalPeace: 6, money: -35000 },
          rel: { maa: 10, papa: 8 },
        },
        outcomeTitle: 'Second Chance',
        outcomeText:
          'Maa sits beside your hospital bed peeling apples. You swear never to treat your body like an afterthought again.',
        mood: 'warm',
      },
    ],
  },
  {
    id: 'random_diwali_safai',
    age: 16,
    stage: 'teen',
    category: 'Home',
    questNpc: 'maa',
    isRandom: true,
    title: 'Diwali Safai & Old Report Cards',
    prompt:
      'While cleaning the top loft for Diwali, you find a dusty tin box holding your kindergarten drawings, Papa’s old pay slips, and a ₹500 note he tucked away for emergencies.',
    choices: [
      {
        id: 'help_maa_lights',
        label: 'Put the box back quietly and hang fairy lights with Maa',
        tag: 'Home',
        effect: {
          stats: { mentalPeace: 10, izzat: 4 },
          rel: { maa: 10, papa: 6 },
        },
        outcomeTitle: 'Warmth of Home',
        outcomeText:
          'The house smells of besan laddoo and fresh paint. Some things don’t need money to feel rich.',
        mood: 'warm',
      },
    ],
  },
  {
    id: 'random_stock_fomo',
    age: 26,
    stage: 'earlyCareer',
    category: 'Outside World',
    questNpc: 'chaiwala',
    isRandom: true,
    title: 'The Office Crypto / Options FOMO',
    prompt:
      'Everyone at the chai tapri is bragging about making ₹40,000 in weekly options & crypto. A colleague offers to share his "guaranteed Telegram call group."',
    choices: [
      {
        id: 'avoid_fomo',
        label: 'Smile, sip your ₹10 chai, and stick to boring index funds',
        tag: 'Wisdom',
        effect: {
          stats: { streetSmarts: 8, mentalPeace: 6, money: 5000 },
        },
        outcomeTitle: 'Sleep Worth Millions',
        outcomeText:
          'Two months later, the market dips 12% and half the group goes quiet. You sleep like a baby.',
        mood: 'proud',
      },
      {
        id: 'gamble_options',
        label: 'Put ₹25,000 in to test your luck',
        tag: 'Risk',
        effect: (s) =>
          s.stats.streetSmarts >= 65
            ? { stats: { money: 30000, mentalPeace: -4, streetSmarts: 4 } }
            : { stats: { money: -25000, mentalPeace: -12, streetSmarts: 6 } },
        outcomeTitle: 'Market Tuition Fee',
        outcomeText: (s) =>
          s.stats.money >= 0
            ? 'You got lucky—or sharp enough to exit in time—and booked a profit, though your heart rate was 140 bpm.'
            : 'The market humbled you in 48 hours. An expensive lesson in easy money.',
        mood: 'bitter',
      },
    ],
  },
];
