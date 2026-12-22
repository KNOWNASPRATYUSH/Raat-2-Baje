export type CityTier = 'town' | 'tier2' | 'metro';
export type FamilyBackground = 'govt' | 'shop' | 'private';
export type Temperament = 'obedient' | 'rebel' | 'hustler';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type LifeStage =
  | 'childhood'
  | 'teen'
  | 'college'
  | 'earlyCareer'
  | 'adulthood'
  | 'summary';

export type HairStyle = 'champi' | 'spiky' | 'sidepart' | 'messy' | 'fade' | 'receding';
export type OutfitStyle = 'uniform' | 'tshirt' | 'hoodie' | 'formal' | 'kurta';

export interface AvatarConfig {
  skinTone: string;
  hairColor: string;
  hairStyle: HairStyle;
  glasses: boolean;
  facialHair: 'none' | 'stubble' | 'beard' | 'mustache';
  outfit: OutfitStyle;
  outfitColor: string;
}

export interface Stats {
  health: number; // 0 - 100
  mentalPeace: number; // 0 - 100 (Sukoon)
  academics: number; // 0 - 100 (Knowledge / Skill)
  streetSmarts: number; // 0 - 100 (Duniya-daari)
  izzat: number; // 0 - 100 (Log Kya Kahenge)
  money: number; // INR ₹
}

export interface Relationships {
  papa: number; // 0 - 100
  maa: number; // 0 - 100
  friendName: string;
  friendBond: number; // 0 - 100
  friendStatus: 'close' | 'drifted' | 'betrayed';
  rivalName: string;
  rivalry: number; // 0 - 100
  partnerName: string | null;
  partnerBond: number; // 0 - 100
  marriageType: 'none' | 'dating' | 'love' | 'arranged';
  hasChild: boolean;
}

export interface LifeFlags {
  stream: 'undecided' | 'science' | 'commerce' | 'arts';
  career: 'none' | 'it_corp' | 'govt_prep' | 'startup' | 'family_biz';
  monthlySalary: number;
  monthlyEmi: number;
  stoodUpToBully: boolean;
  cheatedInExam: boolean;
  betrayedByFriend: boolean;
  sentMoneyHome: boolean;
  confrontedBoss: boolean;
  burnedOut: boolean;
  boughtHome: boolean;
  clearedGovtExam: boolean;
  investedEarly: boolean;
  hasCar: boolean;
  parentsRetired: boolean;
}

export interface DiaryEntry {
  id: string;
  age: number;
  stage: LifeStage;
  title: string;
  text: string;
  mood: 'warm' | 'harsh' | 'proud' | 'bitter' | 'neutral';
  deltas?: string[];
}

export interface ChoiceEffect {
  stats?: Partial<Stats>;
  rel?: Partial<Pick<Relationships, 'papa' | 'maa' | 'friendBond' | 'rivalry' | 'partnerBond'>>;
  friendStatus?: Relationships['friendStatus'];
  marriageType?: Relationships['marriageType'];
  partnerName?: string | null;
  hasChild?: boolean;
  flags?: Partial<LifeFlags>;
}

export interface EventChoice {
  id: string;
  label: string;
  sublabel?: string;
  tag?: string;
  condition?: (state: GameState) => boolean;
  isLocked?: (state: GameState) => boolean;
  lockReason?: string;
  effect: ChoiceEffect | ((state: GameState) => ChoiceEffect);
  outcomeTitle: string;
  outcomeText: string | ((state: GameState) => string);
  mood: DiaryEntry['mood'];
}

export type NpcId = 'maa' | 'papa' | 'friend' | 'rival' | 'chaiwala' | 'stranger' | 'partner';

export interface LifeEvent {
  id: string;
  age: number;
  stage: LifeStage;
  category: 'Home' | 'Outside World' | 'School/College' | 'Friendship' | 'Rivalry' | 'Career' | 'Shaadi' | 'Crisis';
  questNpc: NpcId;
  title: string;
  prompt: string | ((state: GameState) => string);
  condition?: (state: GameState) => boolean;
  isRandom?: boolean;
  choices: EventChoice[];
}

export interface Achievement {
  id: string;
  title: string;
  desc: string;
  icon: string;
}

export interface SavedLifeSummary {
  id: string;
  fullName: string;
  cityName: string;
  archetypeTitle: string;
  finalMoney: number;
  izzat: number;
  mentalPeace: number;
  career: LifeFlags['career'];
  achievementsCount: number;
  playedAt: string;
}

export interface PlayerPosition {
  x: number;
  y: number;
  facing: 'left' | 'right';
}

export interface GameState {
  started: boolean;
  firstName: string;
  lastName: string;
  cityTier: CityTier;
  cityName: string;
  familyBg: FamilyBackground;
  temperament: Temperament;
  avatar: AvatarConfig;
  age: number;
  stage: LifeStage;
  timeOfDay: TimeOfDay;
  energy: number; // 0 - 100
  playerPos: PlayerPosition;
  currentEventId: string;
  questCompletedForAge: boolean;
  seenEventIds: string[];
  chapterNumber: number;
  actionPoints: number;
  stats: Stats;
  rel: Relationships;
  flags: LifeFlags;
  unlockedAchievements: string[];
  ownedItems: string[];
  dayCount: number;
  diary: DiaryEntry[];
  pendingOutcome: {
    title: string;
    text: string;
    mood: DiaryEntry['mood'];
    deltas: string[];
    newAchievements?: Achievement[];
  } | null;
}
