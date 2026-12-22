import type { Achievement, GameState } from '../types/game';

export interface AchievementDef extends Achievement {
  check: (s: GameState) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'kaala_teeka',
    title: 'Spine of Steel',
    desc: 'Stood up to the senior bully at age 11 without giving up your ₹20.',
    icon: '🛡️',
    check: (s) => s.flags.stoodUpToBully,
  },
  {
    id: 'baaghi_stream',
    title: 'Sharma-ji Shocked',
    desc: 'Chose Humanities / Design after 10th Boards despite family pressure.',
    icon: '🎨',
    check: (s) => s.flags.stream === 'arts',
  },
  {
    id: 'first_remittance',
    title: 'Ghar Ka Chirag',
    desc: 'Sent money home from your very first salary.',
    icon: '🪔',
    check: (s) => s.flags.sentMoneyHome,
  },
  {
    id: 'sarkari_babu',
    title: 'Sarkari Stamp',
    desc: 'Cleared a competitive government exam and made Papa cry happy tears.',
    icon: '🏛️',
    check: (s) => s.flags.clearedGovtExam,
  },
  {
    id: 'lakhpati',
    title: 'Lakhpati Club',
    desc: 'Crossed ₹1,00,000 in personal savings.',
    icon: '💰',
    check: (s) => s.stats.money >= 100000,
  },
  {
    id: 'crore_mindset',
    title: 'Wealth Builder',
    desc: 'Built ₹10,00,000+ in net savings without losing your head.',
    icon: '📈',
    check: (s) => s.stats.money >= 1000000,
  },
  {
    id: 'home_owner',
    title: 'Apna Ghar',
    desc: 'Bought your own 2BHK flat.',
    icon: '🏠',
    check: (s) => s.flags.boughtHome,
  },
  {
    id: 'unbothered',
    title: 'Sukoon Supreme',
    desc: 'Reached adulthood (30+) with Mental Peace ≥ 80.',
    icon: '🧘',
    check: (s) => s.age >= 30 && s.stats.mentalPeace >= 80,
  },
  {
    id: 'izzat_king',
    title: 'Society ka Heera',
    desc: 'Reached 85+ Izzat in the eyes of relatives and neighbors.',
    icon: '👑',
    check: (s) => s.stats.izzat >= 85,
  },
  {
    id: 'duniya_daar',
    title: 'Pucca Duniya-daar',
    desc: 'Reached 85+ Street Smarts.',
    icon: '🦊',
    check: (s) => s.stats.streetSmarts >= 85,
  },
  {
    id: 'maa_papa_pride',
    title: 'Maa-Papa’s Anchor',
    desc: 'Kept both Maa and Papa bonds at 85+ into adulthood.',
    icon: '❤️',
    check: (s) => s.age >= 28 && s.rel.maa >= 85 && s.rel.papa >= 85,
  },
  {
    id: 'debt_free_shaadi',
    title: 'No-EMI Shaadi',
    desc: 'Got married without drowning in a wedding loan.',
    icon: '💍',
    check: (s) =>
      (s.rel.marriageType === 'love' || s.rel.marriageType === 'arranged') &&
      s.flags.monthlyEmi === 0,
  },
];
