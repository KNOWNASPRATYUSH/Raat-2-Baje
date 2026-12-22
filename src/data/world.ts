import type { GameState, NpcId } from '../types/game';

// 3D Open-World Grid Bounds (meters)
export const WORLD_MIN_X = -85;
export const WORLD_MAX_X = 85;
export const WORLD_MIN_Z = -70;
export const WORLD_MAX_Z = 70;

export type BuildingId =
  | 'home'
  | 'sharma_house'
  | 'cricket_pitch'
  | 'chai_tapri'
  | 'kirana_cafe'
  | 'gate'
  | 'hospital';

export interface StreetBuilding {
  id: BuildingId;
  x: number;
  z: number;
  mapCode: string;
  label: (s: GameState) => string;
  actionHint: (s: GameState) => string;
}

export const STREET_BUILDINGS: StreetBuilding[] = [
  {
    id: 'home',
    x: -56,
    z: -10,
    mapCode: 'H',
    label: () => 'Apna Ghar',
    actionHint: (s) =>
      s.questCompletedForAge
        ? 'Rest & Grow Older (Next Chapter)'
        : 'Rest / Study at Desk',
  },
  {
    id: 'sharma_house',
    x: -28,
    z: -10,
    mapCode: 'S',
    label: () => 'Sharma-ji Ka Ghar',
    actionHint: () => 'Check the Neighborly Flex',
  },
  {
    id: 'cricket_pitch',
    x: 0,
    z: -9,
    mapCode: 'P',
    label: () => 'Gali Cricket Pitch',
    actionHint: () => 'Play Gali Cricket Mini-Game',
  },
  {
    id: 'chai_tapri',
    x: 24,
    z: -9,
    mapCode: 'C',
    label: () => 'Raju Chai Tapri',
    actionHint: () => 'Sip ₹10 Cutting Chai (+Sukoon)',
  },
  {
    id: 'kirana_cafe',
    x: 62,
    z: -10,
    mapCode: '₹',
    label: (s) => (s.age < 16 ? 'Gupta Kirana & Comics' : 'Cyber Cafe & Market'),
    actionHint: () => 'Work Hisaab / Open Mohalla Shop',
  },
  {
    id: 'gate',
    x: -18,
    z: -44,
    mapCode: 'G',
    label: (s) => {
      if (s.age < 15) return 'Kendriya Vidyalaya Gate';
      if (s.age < 19) return 'Sankalp Coaching Center';
      if (s.age < 23) return 'City Degree College';
      return 'Metro & Corporate Hub';
    },
    actionHint: (s) =>
      s.age < 23 ? 'Attend Class / Study (+Skill)' : 'Work Shift / Grind (+Skill, +₹)',
  },
  {
    id: 'hospital',
    x: 64,
    z: -44,
    mapCode: '+',
    label: () => 'City Civil Hospital',
    actionHint: () => 'Visit Doctor / Check Health (+Health)',
  },
];

export interface StreetNpc {
  id: NpcId;
  x: number;
  z: number;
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
    x: -58,
    z: -4.2,
    name: () => 'Maa',
    role: () => 'Homemaker & Heart of Home',
    shirtColor: '#e11d48',
    skinTone: '#d9a07e',
    hairColor: '#1c1917',
    isFemale: true,
    chatter: () => ['Khush toh hai na tu, beta?'],
  },
  {
    id: 'papa',
    x: -51,
    z: -3.5,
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
    chatter: () => ['Duniya bahut tez hai, sambhal ke rehna.'],
  },
  {
    id: 'rival',
    x: -26,
    z: -4.0,
    name: (s) => s.rel.rivalName,
    role: () => 'Neighborhood Rival',
    shirtColor: '#0284c7',
    skinTone: '#e0ac8b',
    hairColor: '#1c1917',
    chatter: () => ['Mere toh 96% aaye, tere kitne? Haha!'],
  },
  {
    id: 'friend',
    x: 4,
    z: -3.6,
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
    chatter: () => ['Bhai tapri pe chal, ek cutting ho jaaye.'],
  },
  {
    id: 'chaiwala',
    x: 24,
    z: -4.2,
    name: () => 'Raju Bhaiya',
    role: () => 'Tapri Philosopher',
    shirtColor: '#b45309',
    skinTone: '#9c6343',
    hairColor: '#1c1917',
    chatter: () => ['Adrak wali garma-garam chai!'],
  },
  {
    id: 'stranger',
    x: -18,
    z: -36,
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
    chatter: () => ['Apne kaam se kaam rakh.'],
  },
  {
    id: 'partner',
    x: 29,
    z: -3.6,
    name: (s) => s.rel.partnerName ?? 'Ananya',
    role: () => 'Partner',
    shirtColor: '#db2777',
    skinTone: '#e0ac8b',
    hairColor: '#1c1917',
    isFemale: true,
    isVisible: (s) => s.age >= 27,
    chatter: () => ['Chalo shaam ko walk pe chalte hain.'],
  },
];
