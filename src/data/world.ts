import type { GameState, NpcId } from '../types/game';

export const WORLD_WIDTH = 2400;
export const VIEW_HEIGHT = 460;
export const SIDEWALK_TOP = 278;
export const SIDEWALK_BOTTOM = 392;

export type BuildingId =
  | 'home'
  | 'sharma_house'
  | 'cricket_pitch'
  | 'chai_tapri'
  | 'kirana_cafe'
  | 'gate';

export interface StreetBuilding {
  id: BuildingId;
  x: number; // center x
  width: number;
  label: (s: GameState) => string;
  actionHint: (s: GameState) => string;
}

export const STREET_BUILDINGS: StreetBuilding[] = [
  {
    id: 'home',
    x: 210,
    width: 240,
    label: () => 'Apna Ghar',
    actionHint: (s) =>
      s.questCompletedForAge
        ? 'Rest & Grow Older (Next Chapter)'
        : 'Rest / Study at Desk',
  },
  {
    id: 'sharma_house',
    x: 580,
    width: 220,
    label: () => 'Sharma-ji Ka Ghar',
    actionHint: () => 'Check the Neighborly Flex',
  },
  {
    id: 'cricket_pitch',
    x: 960,
    width: 210,
    label: () => 'Gali Cricket Pitch',
    actionHint: () => 'Play Gali Cricket Mini-Game',
  },
  {
    id: 'chai_tapri',
    x: 1320,
    width: 190,
    label: () => 'Raju Chai Tapri',
    actionHint: () => 'Sip ₹10 Cutting Chai (+Sukoon)',
  },
  {
    id: 'kirana_cafe',
    x: 1680,
    width: 210,
    label: (s) => (s.age < 16 ? 'Gupta Kirana & Comics' : 'Cyber Cafe & Tuitions'),
    actionHint: (s) =>
      s.age < 16 ? 'Buy Mango Bite / Help Shop' : 'Side Hustle / Upskill',
  },
  {
    id: 'gate',
    x: 2080,
    width: 230,
    label: (s) => {
      if (s.age < 15) return 'Kendriya Vidyalaya Gate';
      if (s.age < 19) return 'Sankalp Coaching Center';
      if (s.age < 23) return 'City Engineering / Degree College';
      return 'Metro & Corporate Hub';
    },
    actionHint: (s) =>
      s.age < 23 ? 'Attend Class / Study (+Skill)' : 'Work Shift / Grind (+Skill, +₹)',
  },
];

export interface StreetNpc {
  id: NpcId;
  x: number;
  y: number;
  name: (s: GameState) => string;
  role: (s: GameState) => string;
  shirtColor: string;
  skinTone: string;
  hairColor: string;
  isFemale?: boolean;
  isVisible?: (s: GameState) => boolean;
  chatter: (s: GameState) => string[];
}

export const STREET_NPCS: StreetNpc[] = [
  {
    id: 'maa',
    x: 260,
    y: 308,
    name: () => 'Maa',
    role: () => 'Homemaker & Heart of Home',
    shirtColor: '#e11d48',
    skinTone: '#d9a07e',
    hairColor: '#1c1917',
    isFemale: true,
    chatter: (s) => {
      if (s.stats.health < 45) {
        return [
          'Beta, you look so thin! Eat properly today.',
          'Haldi doodh pi lena raat ko.',
        ];
      }
      if (s.age < 14) {
        return [
          'Chappal pehen ke bahar jaana!',
          'Tiffin poora khatam kiya na?',
          'Shaam ko 6 baje tak ghar aa jaana.',
        ];
      }
      if (s.age < 23) {
        return [
          'Padhai ho rahi hai na theek se?',
          'Bahar ka tala-bhuna kam khaya kar.',
        ];
      }
      return [
        'Khush toh hai na tu, beta?',
        'Jab bhi thak jaaye, ghar aa jaana.',
      ];
    },
  },
  {
    id: 'papa',
    x: 380,
    y: 324,
    name: () => 'Papa',
    role: (s) =>
      s.familyBg === 'govt'
        ? 'Govt. Clerk'
        : s.familyBg === 'shop'
          ? 'Shopkeeper'
          : 'Salaried Employee',
    shirtColor: '#475569',
    skinTone: '#c68b65',
    hairColor: '#292524',
    chatter: (s) => {
      if (s.rel.papa >= 80) {
        return [
          'Shaabash beta. Bas aise hi imaandari se chal.',
          'Scooter ki hawa check karwa li maine.',
        ];
      }
      if (s.age < 18) {
        return [
          'Sharma-ji ka ladka 4 baje uth ke padhta hai.',
          'Bijli ka bill dekha hai iss mahine?',
        ];
      }
      return [
        'Duniya bahut tez hai, sambhal ke rehna.',
        'Savings kar raha hai na?',
      ];
    },
  },
  {
    id: 'rival',
    x: 660,
    y: 316,
    name: (s) => s.rel.rivalName,
    role: () => 'Neighborhood Rival',
    shirtColor: '#0284c7',
    skinTone: '#e0ac8b',
    hairColor: '#1c1917',
    chatter: (s) => {
      if (s.age < 16) return ['Mere toh 96% aaye, tere kitne? Haha!', 'Papa ne naya bat dilaya!'];
      if (s.age < 23) return ['Main toh Top Batch mein hoon bro.', 'LinkedIn pe connect kar lena.'];
      return ['Abhi-abhi promotion mila hai.', 'Flat dekh raha hoon 3BHK.'];
    },
  },
  {
    id: 'friend',
    x: 1140,
    y: 332,
    name: (s) => s.rel.friendName,
    role: (s) =>
      s.rel.friendStatus === 'betrayed'
        ? 'Ex-Friend'
        : s.rel.friendStatus === 'drifted'
          ? 'Old Friend'
          : 'Best Friend',
    shirtColor: '#d97706',
    skinTone: '#c68b65',
    hairColor: '#1c1917',
    chatter: (s) => {
      if (s.rel.friendStatus === 'betrayed') {
        return ['...', 'Bhai dekh, baat khatam ho chuki hai.'];
      }
      if (s.age < 18) {
        return ['Aaja ek over cricket khelte hain!', 'Kal school ka homework kiya?'];
      }
      return ['Bhai tapri pe chal, ek cutting ho jaaye.', 'Zindagi mein tension bahut hai yaar.'];
    },
  },
  {
    id: 'chaiwala',
    x: 1340,
    y: 306,
    name: () => 'Raju Bhaiya',
    role: () => 'Tapri Philosopher',
    shirtColor: '#b45309',
    skinTone: '#9c6343',
    hairColor: '#1c1917',
    chatter: () => [
      'Adrak wali garma-garam chai!',
      'Duniya gol hai boss, sabka time aata hai.',
      'Chai piyo, tension bhoolo!',
    ],
  },
  {
    id: 'stranger',
    x: 1940,
    y: 326,
    name: (s) =>
      s.age < 17
        ? 'Senior Bully'
        : s.age < 23
          ? 'College Senior'
          : 'Manager / Local Seth',
    role: () => 'Outside World',
    shirtColor: '#3f3f46',
    skinTone: '#9c6343',
    hairColor: '#1c1917',
    chatter: (s) => {
      if (s.age < 17) return ['Oye chhotu, idhar aa!', 'Canteen ka hisaab la.'];
      if (s.age < 23) return ['Fresher hai kya? Intro de!', 'Campus mein sambhal ke chal.'];
      return ['Deadline kal subah 9 baje hai.', 'Appraisal mein dekhenge.'];
    },
  },
  {
    id: 'partner',
    x: 1410,
    y: 334,
    name: (s) => s.rel.partnerName ?? 'Ananya',
    role: () => 'Partner',
    shirtColor: '#db2777',
    skinTone: '#e0ac8b',
    hairColor: '#1c1917',
    isFemale: true,
    isVisible: (s) => s.age >= 27,
    chatter: () => [
      'Chahe kuch bhi ho, hum saath mein dekh lenge.',
      'Chalo shaam ko walk pe chalte hain.',
    ],
  },
];
