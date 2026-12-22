import type { ChoiceEffect, GameState, NpcId } from '../types/game';

export interface ShopItem {
  id: string;
  name: string;
  price: number;
  minAge: number;
  desc: string;
  icon: string;
  effect: ChoiceEffect;
}

export const MOHALLA_SHOP_ITEMS: ShopItem[] = [
  {
    id: 'steel_tiffin',
    name: 'New Steel Tiffin & Geometry Box',
    price: 250,
    minAge: 5,
    icon: '🍱',
    desc: '+4 Izzat, +5 Sukoon',
    effect: { stats: { izzat: 4, mentalPeace: 5 } },
  },
  {
    id: 'hero_cycle',
    name: 'Second-Hand Hero Cycle',
    price: 2500,
    minAge: 10,
    icon: '🚲',
    desc: '+20% Walk Speed on 3D Street, +6 Sukoon',
    effect: { stats: { mentalPeace: 6, streetSmarts: 4 } },
  },
  {
    id: 'rd_sharma',
    name: 'Reference Books & Guides',
    price: 1500,
    minAge: 13,
    icon: '📚',
    desc: '+8 Skill',
    effect: { stats: { academics: 8 } },
  },
  {
    id: 'maa_saree',
    name: 'Maa’s Kanjeevaram Saree Gift',
    price: 6000,
    minAge: 21,
    icon: '🥻',
    desc: '+15 Maa Bond, +8 Sukoon, +5 Izzat',
    effect: { stats: { mentalPeace: 8, izzat: 5 }, rel: { maa: 15 } },
  },
  {
    id: 'papa_scooter_fix',
    name: 'Restore & Paint Papa’s Scooter',
    price: 8000,
    minAge: 22,
    icon: '🛵',
    desc: '+15 Papa Bond, +6 Izzat',
    effect: { stats: { izzat: 6, mentalPeace: 6 }, rel: { papa: 15 } },
  },
  {
    id: 'sip_account',
    name: 'SIP Mutual Fund Folio',
    price: 15000,
    minAge: 23,
    icon: '📈',
    desc: 'Earns +12% compound returns every age jump',
    effect: { stats: { streetSmarts: 6 }, flags: { investedEarly: true } },
  },
  {
    id: 'family_car',
    name: 'Pre-Owned Maruti Alto',
    price: 250000,
    minAge: 28,
    icon: '🚗',
    desc: '+18 Izzat, +10 Papa/Maa, +10 Sukoon',
    effect: {
      stats: { izzat: 18, mentalPeace: 10 },
      rel: { papa: 10, maa: 10 },
      flags: { hasCar: true },
    },
  },
];

export interface NpcDialogOption {
  id: string;
  label: string;
  costMoney?: number;
  energyCost?: number;
  effect: (s: GameState) => ChoiceEffect;
  reply: (s: GameState) => string;
}

export const NPC_CONVERSATIONS: Record<
  NpcId,
  { greeting: (s: GameState) => string; options: NpcDialogOption[] }
> = {
  maa: {
    greeting: (s) =>
      s.stats.health < 45
        ? 'Beta, your face looks pale! Sit down, let me make hot haldi doodh.'
        : 'Aagaya mera laal! Tell Maa, how is your day going?',
    options: [
      {
        id: 'maa_help',
        label: 'Help Maa sort dal / chop sabzi in the kitchen (+6 Maa, +5 Sukoon)',
        energyCost: 10,
        effect: () => ({ stats: { mentalPeace: 5 }, rel: { maa: 6 } }),
        reply: () =>
          'Maa smiles warmly: "Bas tu paas baith ja, kaam toh apne aap ho jaata hai."',
      },
      {
        id: 'maa_pocket',
        label: 'Ask Maa for blessings & ₹50 emergency kharcha (if < ₹500)',
        effect: (s) => ({
          stats: { money: s.stats.money < 500 ? 50 : 0, mentalPeace: 3 },
          rel: { maa: 2 },
        }),
        reply: (s) =>
          s.stats.money < 500
            ? 'Maa quietly slips a folded ₹50 note from her spice dabba: "Papa ko mat batana!"'
            : 'Maa laughs: "Ab toh tu bada ho gaya hai, khud kama! Lo mera aashirvaad le."',
      },
    ],
  },
  papa: {
    greeting: (s) =>
      s.rel.papa >= 75
        ? 'Haan beta, sab theek chal raha hai na? Keep your head high.'
        : 'Hmm. Time waste mat kar bahar—kaam pe dhyan de.',
    options: [
      {
        id: 'papa_scooter',
        label: 'Clean & oil Papa’s scooter without being asked (+7 Papa, +3 Izzat)',
        energyCost: 15,
        effect: () => ({ stats: { izzat: 3, streetSmarts: 3 }, rel: { papa: 7 } }),
        reply: () =>
          'Papa checks the gleaming mirror and nods once—that single nod means the world.',
      },
      {
        id: 'papa_talk',
        label: 'Ask Papa how he handles pressure & responsibilities (+5 Papa, +4 Duniya-daari)',
        effect: () => ({ stats: { streetSmarts: 4, mentalPeace: 3 }, rel: { papa: 5 } }),
        reply: () =>
          'Papa sighs: "Beta, aadmi tabhi bada hota hai jab wo bina shor machaye ghar sambhalta hai."',
      },
    ],
  },
  friend: {
    greeting: (s) =>
      s.rel.friendStatus === 'betrayed'
        ? 'Look, I don’t want drama right now.'
        : `Oye ${s.firstName}! What’s the plan today, bhai?`,
    options: [
      {
        id: 'friend_tapri',
        label: 'Treat him to ₹20 chai & samosa (+8 Friend Bond, +6 Sukoon)',
        costMoney: 20,
        effect: () => ({ stats: { money: -20, mentalPeace: 6 }, rel: { friendBond: 8 } }),
        reply: () => 'Best ₹20 spent all week! Both of you laugh until your ribs ache.',
      },
      {
        id: 'friend_gossip',
        label: 'Share what’s stressing you out (+5 Friend Bond, +5 Sukoon)',
        effect: () => ({ stats: { mentalPeace: 5 }, rel: { friendBond: 5 } }),
        reply: () => 'He pats your shoulder: "Tension mat le yaar, sab set ho jayega."',
      },
    ],
  },
  rival: {
    greeting: (s) =>
      `Oh look, ${s.firstName}. Still hanging around the same gali?`,
    options: [
      {
        id: 'rival_ignore',
        label: 'Smile calmly and walk away (+6 Sukoon)',
        effect: () => ({ stats: { mentalPeace: 6, streetSmarts: 3 } }),
        reply: () => 'Your calmness annoys him way more than an argument ever could.',
      },
      {
        id: 'rival_banter',
        label: 'Give a witty comeback (+5 Duniya-daari, +6 Rivalry)',
        effect: () => ({ stats: { streetSmarts: 5, izzat: 3 }, rel: { rivalry: 6 } }),
        reply: () => 'He narrows his eyes—score 1–0 to you.',
      },
    ],
  },
  chaiwala: {
    greeting: () => 'Arre boss! Garma-garam adrak chai ya duniya ki khabar?',
    options: [
      {
        id: 'chai_special',
        label: 'Special Masala Chai + Bun Maska (₹25) (+10 Sukoon, +20 Energy)',
        costMoney: 25,
        effect: () => ({ stats: { money: -25, mentalPeace: 10, health: 2 } }),
        reply: () => 'Raju Bhaiya winks: "Paisa aata-jaata hai sahab, sukoon nahi rukna chahiye!"',
      },
      {
        id: 'chai_news',
        label: 'Read the morning newspaper at the stall (+4 Skill, +4 Duniya-daari)',
        effect: () => ({ stats: { academics: 4, streetSmarts: 4 } }),
        reply: () => 'You catch up on exams, market rates, and local gossip.',
      },
    ],
  },
  stranger: {
    greeting: (s) =>
      s.age < 18
        ? 'Kya dekh raha hai be? Apne kaam se kaam rakh.'
        : 'Busy day, huh? Everybody in this city is running.',
    options: [
      {
        id: 'stranger_observe',
        label: 'Read the room & talk smoothly (+5 Duniya-daari)',
        effect: () => ({ stats: { streetSmarts: 5 } }),
        reply: () => 'You learn how different people talk when they want something.',
      },
    ],
  },
  partner: {
    greeting: (s) => `Hey ${s.firstName}! Glad I bumped into you on the street.`,
    options: [
      {
        id: 'partner_walk',
        label: 'Take a slow evening walk & get kulfi (₹60) (+10 Partner Bond, +8 Sukoon)',
        costMoney: 60,
        effect: () => ({ stats: { money: -60, mentalPeace: 8 }, rel: { partnerBond: 10 } }),
        reply: () => 'For 20 minutes, EMIs and relatives vanish—just two people and a ₹30 kulfi.',
      },
      {
        id: 'partner_plan',
        label: 'Talk honestly about future goals (+7 Partner Bond, +4 Izzat)',
        effect: () => ({ stats: { izzat: 4 }, rel: { partnerBond: 7 } }),
        reply: () => 'You both feel like a real team.',
      },
    ],
  },
};

export interface StreetEncounter {
  id: string;
  title: string;
  prompt: string;
  choices: Array<{
    label: string;
    effect: ChoiceEffect;
    outcome: string;
  }>;
}

export const STREET_ENCOUNTERS: StreetEncounter[] = [
  {
    id: 'enc_auntie',
    title: 'Sabzi Stall Interrogation',
    prompt: 'Mrs. Khanna spots you holding a dhaniya bag: "Beta, kitne marks / kitna package chal raha hai aajkal?"',
    choices: [
      {
        label: 'Give a polite, vague smile: "Bas aunty, bhagwan ki kripa hai!"',
        effect: { stats: { streetSmarts: 5, mentalPeace: 4, izzat: 3 } },
        outcome: 'Masterclass in Indian diplomacy. Zero details leaked.',
      },
      {
        label: 'Tell her honestly and ask how her son is doing',
        effect: { stats: { izzat: 4, mentalPeace: -2 } },
        outcome: 'She nods and immediately moves on to gossip about someone else.',
      },
    ],
  },
  {
    id: 'enc_puppy',
    title: 'Gali Ka Sheru',
    prompt: 'The neighborhood street dog Sheru wags his tail outside Raju Tapri, looking hungry.',
    choices: [
      {
        label: 'Buy a ₹10 Parle-G packet for Sheru',
        effect: { stats: { money: -10, mentalPeace: 8 } },
        outcome: 'Sheru escorts you halfway down the gali like a royal bodyguard.',
      },
      {
        label: 'Pat his head and keep walking',
        effect: { stats: { mentalPeace: 3 } },
        outcome: 'He gives a happy little bark and curls up in the sun.',
      },
    ],
  },
  {
    id: 'enc_monsoon',
    title: 'Sudden Monsoon Shower',
    prompt: 'Dark clouds burst out of nowhere! Everyone runs under Raju’s tin roof.',
    choices: [
      {
        label: 'Enjoy the rain & eat hot pakoras (₹30)',
        effect: { stats: { money: -30, mentalPeace: 9, health: -2 } },
        outcome: 'Smell of wet soil and hot pakoras—pure middle-class therapy.',
      },
      {
        label: 'Sprint home before your bag/books get wet',
        effect: { stats: { health: 3, streetSmarts: 2 } },
        outcome: 'You make it under the porch just in time.',
      },
    ],
  },
];
