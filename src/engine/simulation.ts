import { ACHIEVEMENTS } from '../data/achievements';
import { LIFE_EVENTS, MILESTONE_AGES } from '../data/events';
import type { ShopItem } from '../data/mohallaLife';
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
  TimeOfDay,
} from '../types/game';

export const SAVE_KEY = 'log_kya_kahenge_save_v3';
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

function nextTimeOfDay(t: TimeOfDay): TimeOfDay {
  if (t === 'morning') return 'afternoon';
  if (t === 'afternoon') return 'evening';
  if (t === 'evening') return 'night';
  return 'night';
}

function pickMilestoneEventForAge(age: number, state: GameState): LifeEvent | null {
  const candidates = LIFE_EVENTS.filter(
    (e) => !e.isRandom && e.age === age && (!e.condition || e.condition(state))
  );
  if (candidates.length > 0) return candidates[0];
  return LIFE_EVENTS.find((e) => !e.isRandom && e.age === age) ?? null;
}

function pickCrisisOrRandomEvent(state: GameState, nextAge: number): LifeEvent | null {
  const crises = LIFE_EVENTS.filter(
    (e) =>
      e.isRandom &&
      e.category === 'Crisis' &&
      !state.seenEventIds.includes(e.id) &&
      (!e.condition || e.condition(state))
  );
  if (crises.length > 0) return crises[0];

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
    timeOfDay: 'morning',
    energy: 100,
    playerPos: { x: -53, y: -2.0, facing: 'right' },
    currentEventId: 'age_5_school',
    questCompletedForAge: false,
    seenEventIds: ['age_5_school'],
    chapterNumber: 1,
    actionPoints: 3,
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
    ownedItems: [],
    dayCount: 1,
    diary: [
      {
        id: 'birth',
        age: 5,
        stage: 'childhood',
        title: 'Janam & Beginning',
        text: `Born in ${params.cityName} to a middle-class ${FAMILY_OPTIONS[params.familyBg].label.toLowerCase()} household. Maa tied a black kaala-teeka behind your ear. Step out onto the gali!`,
        mood: 'warm',
      },
    ],
    pendingOutcome: null,
  };
}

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

export function performStreetActivity(
  state: GameState,
  activity: 'chai' | 'study' | 'hustle' | 'gate_work' | 'sharma_peek' | 'cricket_win' | 'cricket_window'
): { next: GameState; toast: string } {
  const next = structuredClone(state);
  if (activity === 'sharma_peek') {
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 2);
    return {
      next,
      toast: `Sharma-ji’s AC is humming loudly. ${next.rel.rivalName}’s trophy shelf sparkles through the window.`,
    };
  }

  if (activity === 'cricket_win') {
    next.energy = clamp(next.energy - 20);
    next.timeOfDay = nextTimeOfDay(next.timeOfDay);
    next.stats.health = clamp(next.stats.health + 6);
    next.stats.mentalPeace = clamp(next.stats.mentalPeace + 8);
    next.rel.friendBond = clamp(next.rel.friendBond + 5);
    return {
      next,
      toast: 'Clean sixer over the boundary wall! +6 Health, +8 Sukoon, +5 Friend Bond.',
    };
  }

  if (activity === 'cricket_window') {
    next.energy = clamp(next.energy - 20);
    next.timeOfDay = nextTimeOfDay(next.timeOfDay);
    next.stats.money = Math.max(0, next.stats.money - 50);
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 4);
    next.stats.streetSmarts = clamp(next.stats.streetSmarts + 4);
    return {
      next,
      toast: 'CRASH! Uncle Verma’s flower pot! Paid ₹50, +4 Duniya-daari, -4 Sukoon.',
    };
  }

  if (next.energy < 20) {
    return {
      next: state,
      toast: 'Too tired! Go back to Apna Ghar to rest.',
    };
  }

  next.energy = clamp(next.energy - 25);
  next.timeOfDay = nextTimeOfDay(next.timeOfDay);

  if (activity === 'chai') {
    const cost = Math.min(next.stats.money, 10);
    next.stats.money -= cost;
    next.stats.mentalPeace = clamp(next.stats.mentalPeace + 8);
    next.energy = clamp(next.energy + 15);
    return {
      next,
      toast: 'Raju Bhaiya poured hot adrak chai! +8 Sukoon, +15 Energy.',
    };
  }

  if (activity === 'study') {
    next.stats.academics = clamp(next.stats.academics + 6);
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 3);
    return {
      next,
      toast: 'Studied quietly at your wooden desk. +6 Skill, -3 Sukoon.',
    };
  }

  if (activity === 'hustle') {
    const earn = next.age < 16 ? 250 : next.age < 23 ? 2500 : 8000;
    next.stats.money += earn;
    next.stats.streetSmarts = clamp(next.stats.streetSmarts + 5);
    next.stats.health = clamp(next.stats.health - 3);
    return {
      next,
      toast: `Hustled at Gupta’s shop/cyber cafe! +${formatINR(earn)}, +5 Duniya-daari.`,
    };
  }

  // gate_work
  if (next.age < 23) {
    next.stats.academics = clamp(next.stats.academics + 8);
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 4);
    return {
      next,
      toast: 'Attended lectures & took notes. +8 Skill, -4 Sukoon.',
    };
  } else {
    const bonus = Math.round((next.flags.monthlySalary || 25000) * 0.15);
    next.stats.money += bonus;
    next.stats.academics = clamp(next.stats.academics + 4);
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 5);
    return {
      next,
      toast: `Completed an extra shift! +${formatINR(bonus)}, +4 Skill, -5 Sukoon.`,
    };
  }
}

export function applyDirectEffect(
  state: GameState,
  effect: ChoiceEffect,
  energyBonus = 0
): GameState {
  const next = structuredClone(state);
  if (effect.stats) {
    (Object.keys(effect.stats) as Array<keyof typeof effect.stats>).forEach((k) => {
      const delta = effect.stats![k];
      if (!delta) return;
      if (k === 'money') {
        next.stats.money += delta;
      } else {
        next.stats[k] = clamp(next.stats[k] + delta);
      }
    });
  }
  if (effect.rel) {
    (Object.keys(effect.rel) as Array<keyof typeof effect.rel>).forEach((k) => {
      const delta = effect.rel![k];
      if (!delta) return;
      next.rel[k] = clamp(next.rel[k] + delta);
    });
  }
  if (effect.flags) {
    next.flags = { ...next.flags, ...effect.flags };
  }
  if (energyBonus !== 0) {
    next.energy = clamp(next.energy + energyBonus);
  }
  checkNewAchievements(next);
  return next;
}

export function buyShopItem(state: GameState, item: ShopItem): { next: GameState; ok: boolean; toast: string } {
  if ((state.ownedItems ?? []).includes(item.id)) {
    return { next: state, ok: false, toast: `You already own ${item.name}.` };
  }
  if (state.stats.money < item.price) {
    return { next: state, ok: false, toast: `Need ${formatINR(item.price)} to buy ${item.name}.` };
  }
  const next = applyDirectEffect(state, item.effect);
  next.stats.money -= item.price;
  next.ownedItems = [...(next.ownedItems ?? []), item.id];
  return { next, ok: true, toast: `Purchased ${item.name}! (${item.desc})` };
}

export function resolveHospitalAdmission(
  state: GameState,
  billAmount: number,
  mode: 'self' | 'papa'
): { next: GameState; fatherAgreed: boolean; message: string } {
  const next = structuredClone(state);
  next.stats.health = Math.max(75, next.stats.health + 45);
  next.energy = Math.max(75, next.energy);
  next.playerPos = { x: 58, y: -35, facing: 'left' };

  if (mode === 'papa') {
    const canAgree =
      next.rel.papa >= 65 && (next.temperament !== 'rebel' || next.stats.izzat >= 52);
    if (canAgree) {
      next.rel.papa = clamp(next.rel.papa - 4);
      next.stats.mentalPeace = clamp(next.stats.mentalPeace - 4);
      next.diary = [
        {
          id: `hosp_papa_${Date.now()}`,
          age: next.age,
          stage: next.stage,
          title: 'Hospital & Papa’s Help',
          text: `Had an accident and ended up at City Civil Hospital (bill ${formatINR(billAmount)}). Papa paid the bill after a stern lecture on being careful.`,
          mood: 'bitter',
        },
        ...next.diary,
      ];
      return {
        next,
        fatherAgreed: true,
        message: `Papa sighed, paid the ${formatINR(billAmount)} hospital bill, and told you to be careful.`,
      };
    }

    // Papa refuses -> player must bear the bill (goes negative if insufficient)
    next.stats.money -= billAmount;
    next.stats.mentalPeace = clamp(next.stats.mentalPeace - 8);
    next.diary = [
      {
        id: `hosp_refuse_${Date.now()}`,
        age: next.age,
        stage: next.stage,
        title: 'Hospital Debt',
        text: `Papa refused to bail you out ("Maine kaha tha sambhal ke chal!"). You had to bear the ${formatINR(billAmount)} bill yourself.`,
        mood: 'harsh',
      },
      ...next.diary,
    ];
    return {
      next,
      fatherAgreed: false,
      message:
        next.stats.money < 0
          ? `Papa refused! You took ${formatINR(billAmount)} on credit—your balance is ${formatINR(next.stats.money)}. Earn it back!`
          : `Papa refused to pay! You covered the ${formatINR(billAmount)} bill from your own pocket.`,
    };
  }

  // Self pay
  next.stats.money -= billAmount;
  next.diary = [
    {
      id: `hosp_self_${Date.now()}`,
      age: next.age,
      stage: next.stage,
      title: 'Hospital Discharge',
      text: `Paid ${formatINR(billAmount)} at City Civil Hospital and walked out on your own feet.`,
      mood: 'neutral',
    },
    ...next.diary,
  ];
  return {
    next,
    fatherAgreed: false,
    message:
      next.stats.money < 0
        ? `Discharged! You couldn’t cover the full ${formatINR(billAmount)} bill—now in ${formatINR(next.stats.money)} debt. Work to make it positive!`
        : `Discharged! Paid ${formatINR(billAmount)} from your savings.`,
  };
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

  next.questCompletedForAge = true;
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

  const nextMilestoneAge = MILESTONE_AGES.find((a) => a > next.age);
  if (nextMilestoneAge === undefined) {
    next.stage = 'summary';
    saveLifeToHall(next);
    return next;
  }

  const randomOrCrisis = pickCrisisOrRandomEvent(next, nextMilestoneAge);
  const nextEv = randomOrCrisis ?? pickMilestoneEventForAge(nextMilestoneAge, next);

  if (!nextEv) {
    next.stage = 'summary';
    saveLifeToHall(next);
    return next;
  }

  const targetAge = randomOrCrisis ? Math.max(next.age + 1, randomOrCrisis.age) : nextEv.age;
  const yearsPassed = Math.max(1, targetAge - next.age);

  if (next.flags.monthlySalary > 0) {
    const netMonthly = next.flags.monthlySalary - next.flags.monthlyEmi - 14000;
    const saved = Math.max(-18000, Math.round(netMonthly * 0.35 * yearsPassed * 12));
    next.stats.money += saved;
  }

  if (next.flags.investedEarly && next.stats.money > 0) {
    next.stats.money += Math.round(next.stats.money * 0.12);
  }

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
  next.questCompletedForAge = false;
  next.seenEventIds = [...next.seenEventIds, nextEv.id];
  next.chapterNumber += 1;
  next.age = targetAge;
  next.stage = nextEv.stage;
  next.timeOfDay = 'morning';
  next.energy = 100;
  next.actionPoints = 3;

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
