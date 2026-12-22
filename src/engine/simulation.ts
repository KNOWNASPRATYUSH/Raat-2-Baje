import { ACHIEVEMENTS } from '../data/achievements';
import { LIFE_EVENTS, MILESTONE_AGES } from '../data/events';
import type {
  Achievement,
  AvatarConfig,
  ChoiceEffect,
  CityTier,
  EventChoice,
  FamilyBackground,
  GameState,
  LifeEvent,
  LifeStage,
  SavedLifeSummary,
  Temperament,
} from '../types/game';

export const SAVE_KEY = 'log_kya_kahenge_save_v2';
export const HALL_OF_LIVES_KEY = 'log_kya_kahenge_hall_v1';

export const CITY_OPTIONS: Record<CityTier, { label: string; examples: string; desc: string }> = {
  town: {
    label: 'Small Town',
    examples: 'Muzaffarpur, Jhansi, Bilaspur',
    desc: 'Everyone knows your family. High izzat pressure, tight-knit gali, fewer local opportunities.',
  },
  tier2: {
    label: 'Tier-2 City',
    examples: 'Indore, Lucknow, Jaipur, Pune',
    desc: 'Balanced middle-class hub. Coaching culture, scooters, aspirations, and strong family roots.',
  },
  metro: {
    label: 'Metro City',
    examples: 'Delhi, Mumbai, Bengaluru',
    desc: 'Fast, expensive, ruthless competition. High street-smarts and exposure, higher loneliness.',
  },
};

export const FAMILY_OPTIONS: Record<FamilyBackground, { label: string; desc: string }> = {
  govt: {
    label: 'Govt. Clerk Papa & Homemaker Maa',
    desc: 'Fixed modest salary, immense focus on stability, degrees, and "log kya kahenge."',
  },
  shop: {
    label: 'Small Shopkeeper Family',
    desc: 'Kirana/hardware store hustle. High street-smarts, unpredictable cash flow, early responsibility.',
  },
  private: {
    label: 'Private-Sector Salaried Parents',
    desc: 'EMIs, English-medium school pressure, constant job-market anxiety, modern ambitions.',
  },
};

const FRIEND_NAMES = ['Rohan', 'Kabir', 'Bunty', 'Siddharth', 'Vikram'];
const RIVAL_NAMES = ['Aarav Sharma', 'Rishabh Verma', 'Karan Malhotra', 'Nikhil Gupta'];

export function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

export function formatINR(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}₹${Math.abs(amount).toLocaleString('en-IN')}`;
}

export function getEventById(id: string): LifeEvent {
  return LIFE_EVENTS.find((e) => e.id === id) ?? LIFE_EVENTS[0];
}

function pickMilestoneEventForAge(age: number, state: GameState): LifeEvent | null {
  const candidates = LIFE_EVENTS.filter(
    (e) => !e.isRandom && e.age === age && (!e.condition || e.condition(state))
  );
  if (candidates.length > 0) return candidates[0];
  // Fallback to any non-random event at that age
  return LIFE_EVENTS.find((e) => !e.isRandom && e.age === age) ?? null;
}

function pickCrisisOrRandomEvent(state: GameState, nextAge: number): LifeEvent | null {
  // Priority 1: Health or Burnout Crisis if stats are critically low
  const crises = LIFE_EVENTS.filter(
    (e) =>
      e.isRandom &&
      e.category === 'Crisis' &&
      !state.seenEventIds.includes(e.id) &&
      (!e.condition || e.condition(state))
  );
  if (crises.length > 0) return crises[0];

  // Priority 2: Occasional slice-of-life random event (30% chance if eligible)
  const randoms = LIFE_EVENTS.filter(
    (e) =>
      e.isRandom &&
      e.category !== 'Crisis' &&
      !state.seenEventIds.includes(e.id) &&
      Math.abs(e.age - nextAge) <= 3 &&
      (!e.condition || e.condition(state))
  );
  if (randoms.length > 0 && Math.random() < 0.35) {
    return randoms[Math.floor(Math.random() * randoms.length)];
  }
  return null;
}

export function createInitialGameState(params: {
  firstName: string;
  lastName: string;
  cityTier: CityTier;
  cityName: string;
  familyBg: FamilyBackground;
  temperament: Temperament;
  avatar: AvatarConfig;
}): GameState {
  const baseStats = {
    health: 82,
    mentalPeace: 75,
    academics: 45,
    streetSmarts: 30,
    izzat: 55,
    money: 50,
  };

  if (params.cityTier === 'metro') {
    baseStats.streetSmarts += 10;
    baseStats.mentalPeace -= 5;
  } else if (params.cityTier === 'town') {
    baseStats.izzat += 10;
    baseStats.mentalPeace += 5;
  }

  if (params.familyBg === 'govt') {
    baseStats.academics += 8;
    baseStats.izzat += 8;
  } else if (params.familyBg === 'shop') {
    baseStats.streetSmarts += 12;
    baseStats.money += 150;
  } else {
    baseStats.academics += 5;
    baseStats.streetSmarts += 5;
  }

  if (params.temperament === 'obedient') {
    baseStats.izzat += 8;
    baseStats.academics += 6;
  } else if (params.temperament === 'rebel') {
    baseStats.mentalPeace += 6;
    baseStats.izzat -= 8;
    baseStats.streetSmarts += 6;
  } else {
    baseStats.streetSmarts += 10;
    baseStats.money += 100;
  }

  const friendName = FRIEND_NAMES[Math.floor(Math.random() * FRIEND_NAMES.length)];
  const rivalName = RIVAL_NAMES[Math.floor(Math.random() * RIVAL_NAMES.length)];

  return {
    started: true,
    firstName: params.firstName.trim() || 'Aryan',
    lastName: params.lastName.trim() || 'Mishra',
    cityTier: params.cityTier,
    cityName: params.cityName,
    familyBg: params.familyBg,
    temperament: params.temperament,
    avatar: params.avatar,
    age: 5,
    stage: 'childhood',
    currentEventId: 'age_5_school',
    seenEventIds: ['age_5_school'],
    chapterNumber: 1,
    actionPoints: 2,
    stats: baseStats,
    rel: {
      papa: params.temperament === 'rebel' ? 62 : 74,
      maa: 84,
      friendName,
      friendBond: 60,
      friendStatus: 'close',
      rivalName,
      rivalry: 35,
      partnerName: null,
      partnerBond: 0,
      marriageType: 'none',
      hasChild: false,
    },
    flags: {
      stream: 'undecided',
      career: 'none',
      monthlySalary: 0,
      monthlyEmi: 0,
      stoodUpToBully: false,
      cheatedInExam: false,
      betrayedByFriend: false,
      sentMoneyHome: false,
      confrontedBoss: false,
      burnedOut: false,
      boughtHome: false,
      clearedGovtExam: false,
      investedEarly: false,
      hasCar: false,
      parentsRetired: false,
    },
    unlockedAchievements: [],
    diary: [
      {
        id: 'birth',
        age: 5,
        stage: 'childhood',
        title: 'Janam & Beginning',
        text: `Born in ${params.cityName} to a middle-class ${FAMILY_OPTIONS[params.familyBg].label.toLowerCase()} household. Maa tied a black kaala-teeka behind your ear. The world is waiting.`,
        mood: 'warm',
      },
    ],
    pendingOutcome: null,
  };
}

export interface SideAction {
  id: string;
  label: string;
  desc: string;
  minAge?: number;
  maxAge?: number;
  apply: (s: GameState) => { next: GameState; feedback: string };
}

export const SIDE_ACTIONS: SideAction[] = [
  {
    id: 'gali_cricket',
    label: 'Gali Cricket / Play',
    desc: '+7 Health, +6 Sukoon',
    maxAge: 16,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      next.stats.health = clamp(next.stats.health + 7);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace + 6);
      next.rel.friendBond = clamp(next.rel.friendBond + 3);
      return { next, feedback: 'Hit a six over Uncle Verma’s gate! Pure joy.' };
    },
  },
  {
    id: 'study_upskill',
    label: 'Study / Upskill',
    desc: '+7 Skill, -4 Sukoon',
    minAge: 8,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      next.stats.academics = clamp(next.stats.academics + 7);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace - 4);
      return { next, feedback: 'Spent late hours grinding books & skills.' };
    },
  },
  {
    id: 'home_time',
    label: 'Chai & Time at Home',
    desc: '+6 Maa/Papa, +5 Sukoon',
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      next.rel.maa = clamp(next.rel.maa + 6);
      next.rel.papa = clamp(next.rel.papa + 5);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace + 5);
      return { next, feedback: 'Sat with Maa-Papa over evening chai. No lectures, just warmth.' };
    },
  },
  {
    id: 'friends_hangout',
    label: 'Hangout at Tapri',
    desc: '+7 Friend Bond, +6 Sukoon, -₹150',
    minAge: 13,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      next.rel.friendBond = clamp(next.rel.friendBond + 7);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace + 6);
      next.stats.money = Math.max(0, next.stats.money - 150);
      return { next, feedback: `Laughed your lungs out with ${next.rel.friendName} at the tapri.` };
    },
  },
  {
    id: 'gym_health',
    label: 'Morning Run / Gym',
    desc: '+8 Health, +5 Sukoon',
    minAge: 17,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      next.stats.health = clamp(next.stats.health + 8);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace + 5);
      return { next, feedback: 'Sweated out the stress. Body feels lighter.' };
    },
  },
  {
    id: 'hustle_money',
    label: 'Tuitions / Freelance Hustle',
    desc: '+₹3,000–₹10,000, +5 Duniya-daari, -5 Health',
    minAge: 16,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      const earn = next.age >= 24 ? 10000 : 3000;
      next.stats.money += earn;
      next.stats.streetSmarts = clamp(next.stats.streetSmarts + 5);
      next.stats.health = clamp(next.stats.health - 5);
      return { next, feedback: `Earned ${formatINR(earn)} on the side. Every rupee counts.` };
    },
  },
  {
    id: 'date_family_outing',
    label: 'Quality Time with Partner',
    desc: '+8 Partner Bond, +6 Sukoon, -₹1,200',
    minAge: 27,
    apply: (s) => {
      const next = structuredClone(s);
      next.actionPoints -= 1;
      if (next.rel.partnerName) {
        next.rel.partnerBond = clamp(next.rel.partnerBond + 8);
      }
      next.stats.mentalPeace = clamp(next.stats.mentalPeace + 6);
      next.stats.money = Math.max(0, next.stats.money - 1200);
      return {
        next,
        feedback: next.rel.partnerName
          ? `Took ${next.rel.partnerName} out for coffee & a quiet walk.`
          : 'Took yourself out for a quiet filter coffee.',
      };
    },
  },
];

function checkNewAchievements(state: GameState): Achievement[] {
  const newlyUnlocked: Achievement[] = [];
  for (const def of ACHIEVEMENTS) {
    if (!state.unlockedAchievements.includes(def.id) && def.check(state)) {
      state.unlockedAchievements.push(def.id);
      newlyUnlocked.push({
        id: def.id,
        title: def.title,
        desc: def.desc,
        icon: def.icon,
      });
    }
  }
  return newlyUnlocked;
}

export function applyChoice(state: GameState, choice: EventChoice): GameState {
  const next = structuredClone(state);
  const effect: ChoiceEffect =
    typeof choice.effect === 'function' ? choice.effect(state) : choice.effect;

  const deltas: string[] = [];

  if (effect.stats) {
    const statLabels: Record<keyof typeof effect.stats, string> = {
      health: 'Health',
      mentalPeace: 'Sukoon',
      academics: 'Skill',
      streetSmarts: 'Duniya-daari',
      izzat: 'Izzat',
      money: '₹',
    };
    (Object.keys(effect.stats) as Array<keyof typeof effect.stats>).forEach((k) => {
      const delta = effect.stats![k];
      if (!delta) return;
      if (k === 'money') {
        next.stats.money += delta;
        deltas.push(`${delta > 0 ? '+' : ''}${formatINR(delta)}`);
      } else {
        next.stats[k] = clamp(next.stats[k] + delta);
        deltas.push(`${delta > 0 ? '+' : ''}${delta} ${statLabels[k]}`);
      }
    });
  }

  if (effect.rel) {
    const relLabels = {
      papa: 'Papa',
      maa: 'Maa',
      friendBond: next.rel.friendName,
      rivalry: 'Rivalry',
      partnerBond: next.rel.partnerName ?? 'Partner',
    };
    (Object.keys(effect.rel) as Array<keyof typeof effect.rel>).forEach((k) => {
      const delta = effect.rel![k];
      if (!delta) return;
      next.rel[k] = clamp(next.rel[k] + delta);
      deltas.push(`${delta > 0 ? '+' : ''}${delta} ${relLabels[k]}`);
    });
  }

  if (effect.friendStatus) next.rel.friendStatus = effect.friendStatus;
  if (effect.marriageType) next.rel.marriageType = effect.marriageType;
  if (effect.partnerName !== undefined) next.rel.partnerName = effect.partnerName;
  if (effect.hasChild !== undefined) next.rel.hasChild = effect.hasChild;
  if (effect.flags) {
    next.flags = { ...next.flags, ...effect.flags };
  }

  const newAchievements = checkNewAchievements(next);

  const outcomeText =
    typeof choice.outcomeText === 'function' ? choice.outcomeText(next) : choice.outcomeText;

  next.diary = [
    {
      id: `${state.age}_${state.chapterNumber}_${choice.id}`,
      age: state.age,
      stage: state.stage,
      title: choice.outcomeTitle,
      text: outcomeText,
      mood: choice.mood,
      deltas,
    },
    ...next.diary,
  ];

  next.pendingOutcome = {
    title: choice.outcomeTitle,
    text: outcomeText,
    mood: choice.mood,
    deltas,
    newAchievements,
  };

  return next;
}

export function saveLifeToHall(state: GameState): void {
  try {
    const raw = localStorage.getItem(HALL_OF_LIVES_KEY);
    const list: SavedLifeSummary[] = raw ? (JSON.parse(raw) as SavedLifeSummary[]) : [];
    const archetype = getLifeArchetype(state);
    const summary: SavedLifeSummary = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fullName: `${state.firstName} ${state.lastName}`,
      cityName: state.cityName,
      archetypeTitle: archetype.title,
      finalMoney: state.stats.money,
      izzat: state.stats.izzat,
      mentalPeace: state.stats.mentalPeace,
      career: state.flags.career,
      achievementsCount: state.unlockedAchievements.length,
      playedAt: new Date().toLocaleDateString('en-IN'),
    };
    const updated = [summary, ...list].slice(0, 10);
    localStorage.setItem(HALL_OF_LIVES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors
  }
}

export function loadHallOfLives(): SavedLifeSummary[] {
  try {
    const raw = localStorage.getItem(HALL_OF_LIVES_KEY);
    return raw ? (JSON.parse(raw) as SavedLifeSummary[]) : [];
  } catch {
    return [];
  }
}

export function advanceAfterOutcome(state: GameState): GameState {
  const next = structuredClone(state);
  next.pendingOutcome = null;

  // Determine next milestone age
  const nextMilestoneAge = MILESTONE_AGES.find((a) => a > next.age);
  if (nextMilestoneAge === undefined) {
    next.stage = 'summary';
    saveLifeToHall(next);
    return next;
  }

  // Check if a crisis or random slice-of-life event should trigger first
  const randomOrCrisis = pickCrisisOrRandomEvent(next, nextMilestoneAge);
  const nextEv = randomOrCrisis ?? pickMilestoneEventForAge(nextMilestoneAge, next);

  if (!nextEv) {
    next.stage = 'summary';
    saveLifeToHall(next);
    return next;
  }

  const targetAge = randomOrCrisis ? Math.max(next.age + 1, randomOrCrisis.age) : nextEv.age;
  const yearsPassed = Math.max(1, targetAge - next.age);

  // Passive salary & EMI progression during working years
  if (next.flags.monthlySalary > 0) {
    const netMonthly = next.flags.monthlySalary - next.flags.monthlyEmi - 14000;
    const saved = Math.max(-18000, Math.round(netMonthly * 0.35 * yearsPassed * 12));
    next.stats.money += saved;
  }

  // Natural outfit & hairline progression at key milestones
  if (targetAge >= 15 && next.avatar.outfit === 'uniform') {
    next.avatar.outfit = 'tshirt';
  } else if (targetAge >= 19 && next.avatar.outfit === 'tshirt') {
    next.avatar.outfit = 'hoodie';
    if (next.avatar.facialHair === 'none') next.avatar.facialHair = 'stubble';
  } else if (targetAge >= 23 && next.avatar.outfit === 'hoodie') {
    next.avatar.outfit = 'formal';
  }
  if (targetAge >= 30 && next.flags.burnedOut) {
    next.avatar.hairStyle = 'receding';
  }

  next.currentEventId = nextEv.id;
  next.seenEventIds = [...next.seenEventIds, nextEv.id];
  next.chapterNumber += 1;
  next.age = targetAge;
  next.stage = nextEv.stage;
  next.actionPoints = 2;

  return next;
}

export function getStageLabel(stage: LifeStage): string {
  switch (stage) {
    case 'childhood':
      return 'Bachpan (Childhood)';
    case 'teen':
      return 'Kishor & Boards';
    case 'college':
      return 'College & Hustle';
    case 'earlyCareer':
      return 'Naukri & Real World';
    case 'adulthood':
      return 'Shaadi & Grihasthi';
    case 'summary':
      return 'Life Report Card';
  }
}

export function getLifeArchetype(state: GameState): {
  title: string;
  subtitle: string;
  verdict: string;
} {
  const { stats, rel, flags } = state;
  if (stats.mentalPeace >= 75 && rel.papa >= 70 && rel.maa >= 75) {
    return {
      title: 'The Cycle Breaker',
      subtitle: 'Warm at home, unbothered by Sharma-ji.',
      verdict:
        'You survived the Indian middle-class pressure cooker without losing your soul. You carried your parents with love, set boundaries with the world, and built a gentler home for the next generation.',
    };
  }
  if (stats.izzat >= 78 && stats.mentalPeace < 50) {
    return {
      title: 'The Society Pleaser',
      subtitle: '"Log kya kahenge" ran your life—and they’re finally impressed.',
      verdict:
        'On paper, you ticked every box relatives wanted. Deep down, you carried invisible exhaustion so nobody at home had to feel embarrassed.',
    };
  }
  if (stats.streetSmarts >= 75 && stats.money >= 250000) {
    return {
      title: 'The Self-Made Hustler',
      subtitle: 'The outside world tried to chew you up. You learned to bite back.',
      verdict:
        'From ₹20 canteen bullies to office politics, you learned duniya-daari the hard way and carved out real financial independence.',
    };
  }
  if (flags.burnedOut || stats.health < 45) {
    return {
      title: 'The Quiet Provider',
      subtitle: 'Always showing up for everyone else, last on your own list.',
      verdict:
        'Like millions of Indian middle-class sons, you absorbed every shock quietly so your family stayed safe. Don’t forget to breathe for yourself too.',
    };
  }
  return {
    title: 'The Balanced Survivor',
    subtitle: 'Scars, laughs, EMIs, and chai—you lived a real life.',
    verdict:
      'You made mistakes, lost a few people, stood up when it counted, and found your own footing between family duty and personal freedom.',
  };
}
