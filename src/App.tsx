import { useEffect, useState } from 'react';
import {
  BookOpen,
  Briefcase,
  Coins,
  Flame,
  Heart,
  Home,
  Lock,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { AvatarCanvas } from './components/AvatarCanvas';
import { BirthSetup } from './components/BirthSetup';
import { StatBar } from './components/StatBar';
import { SummaryScreen } from './components/SummaryScreen';
import { ACHIEVEMENTS } from './data/achievements';
import {
  advanceAfterOutcome,
  applyChoice,
  createInitialGameState,
  formatINR,
  getEventById,
  getStageLabel,
  SAVE_KEY,
  SIDE_ACTIONS,
} from './engine/simulation';
import type { AvatarConfig, GameState } from './types/game';

export function App() {
  const [game, setGame] = useState<GameState | null>(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? (JSON.parse(raw) as GameState) : null;
    } catch {
      return null;
    }
  });
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    if (game) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    }
  }, [game]);

  const handleRestart = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(null);
    setActionToast(null);
  };

  if (!game || !game.started) {
    return (
      <BirthSetup
        onStart={(params) => {
          const initial = createInitialGameState(params);
          setGame(initial);
        }}
      />
    );
  }

  if (game.stage === 'summary') {
    return <SummaryScreen state={game} onRestart={handleRestart} />;
  }

  const currentEvent = getEventById(game.currentEventId);
  const eventPrompt =
    typeof currentEvent.prompt === 'function' ? currentEvent.prompt(game) : currentEvent.prompt;
  const progressPct = Math.min(100, Math.max(5, Math.round((game.age / 40) * 100)));

  const cycleOutfit = () => {
    const outfits: AvatarConfig['outfit'][] = ['uniform', 'tshirt', 'hoodie', 'formal', 'kurta'];
    const idx = outfits.indexOf(game.avatar.outfit);
    const nextOutfit = outfits[(idx + 1) % outfits.length];
    setGame({ ...game, avatar: { ...game.avatar, outfit: nextOutfit } });
  };

  const cycleFacialHair = () => {
    const styles: AvatarConfig['facialHair'][] = ['none', 'stubble', 'beard', 'mustache'];
    const idx = styles.indexOf(game.avatar.facialHair);
    setGame({ ...game, avatar: { ...game.avatar, facialHair: styles[(idx + 1) % styles.length] } });
  };

  const availableActions = SIDE_ACTIONS.filter(
    (a) => (!a.minAge || game.age >= a.minAge) && (!a.maxAge || game.age <= a.maxAge)
  );

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-stone-800/80 bg-stone-950/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-serif-display text-xl font-bold text-amber-400">
              Log Kya Kahenge
            </span>
            <span className="hidden sm:inline-block text-xs px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-300 border border-stone-700">
              {getStageLabel(game.stage)}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <span
              title="Achievements unlocked"
              className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-num px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800 text-amber-300"
            >
              <Trophy className="w-3.5 h-3.5" /> {game.unlockedAchievements.length}/
              {ACHIEVEMENTS.length}
            </span>

            <div className="flex items-center gap-2 text-xs text-stone-400">
              <span className="hidden md:inline">Life Progress</span>
              <div className="w-24 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="font-mono-num text-stone-300">Age {game.age}</span>
            </div>

            <button
              type="button"
              onClick={handleRestart}
              title="Start a new life"
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New Life
            </button>
          </div>
        </div>
      </header>

      {/* Main 3-Column Layout */}
      <main className="max-w-7xl w-full mx-auto px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1">
        {/* LEFT COLUMN: Avatar & Stats */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-5 flex flex-col items-center">
            <AvatarCanvas
              avatar={game.avatar}
              age={game.age}
              mentalPeace={game.stats.mentalPeace}
              size={148}
            />
            <div className="mt-3 text-center">
              <h2 className="font-bold text-base text-stone-100">
                {game.firstName} {game.lastName}
              </h2>
              <p className="text-xs text-stone-400">
                Age {game.age} • {game.cityName}
              </p>
            </div>

            <div className="flex gap-2 mt-3">
              <button
                type="button"
                onClick={cycleOutfit}
                className="text-[11px] px-2.5 py-1 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 cursor-pointer"
              >
                Outfit: {game.avatar.outfit}
              </button>
              {game.age >= 17 && (
                <button
                  type="button"
                  onClick={cycleFacialHair}
                  className="text-[11px] px-2.5 py-1 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 cursor-pointer"
                >
                  Beard: {game.avatar.facialHair}
                </button>
              )}
            </div>

            {/* Money Card */}
            <div className="w-full mt-4 p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-stone-400">
                <Coins className="w-4 h-4 text-emerald-400" />
                <span>Savings</span>
              </div>
              <span
                className={`font-mono-num text-sm font-bold ${
                  game.stats.money < 0 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {formatINR(game.stats.money)}
              </span>
            </div>

            {game.flags.monthlySalary > 0 && (
              <div className="w-full mt-2 px-3 py-2 rounded-xl bg-stone-950/50 border border-stone-800/70 flex items-center justify-between text-[11px] text-stone-400">
                <span className="flex items-center gap-1.5">
                  <Briefcase className="w-3.5 h-3.5 text-sky-400" /> Salary
                </span>
                <span className="font-mono-num text-stone-200">
                  {formatINR(game.flags.monthlySalary)}/mo
                  {game.flags.monthlyEmi > 0 && (
                    <span className="text-rose-400 ml-1">
                      (-{formatINR(game.flags.monthlyEmi)} EMI)
                    </span>
                  )}
                </span>
              </div>
            )}
          </div>

          <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-5 space-y-3.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Inner & Outer Meters
            </h3>
            <StatBar label="Health" value={game.stats.health} colorClass="bg-emerald-500" />
            <StatBar
              label="Sukoon"
              sublabel="Mental Peace"
              value={game.stats.mentalPeace}
              colorClass="bg-sky-400"
            />
            <StatBar
              label="Skill / Marks"
              value={game.stats.academics}
              colorClass="bg-violet-400"
            />
            <StatBar
              label="Duniya-daari"
              sublabel="Street Smarts"
              value={game.stats.streetSmarts}
              colorClass="bg-amber-400"
            />
            <StatBar
              label="Log Kya Kahenge"
              sublabel="Izzat"
              value={game.stats.izzat}
              colorClass="bg-rose-400"
            />
          </div>
        </aside>

        {/* CENTER COLUMN: Event & Choices + Daily Actions */}
        <section className="lg:col-span-6 space-y-5">
          {/* Yearly Side Actions */}
          {!game.pendingOutcome && (
            <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-4">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-semibold text-stone-300 flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5 text-amber-400" /> Daily Routine Actions
                </span>
                <span className="text-xs font-mono-num px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                  {game.actionPoints} AP left this chapter
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {availableActions.map((action) => (
                  <button
                    key={action.id}
                    type="button"
                    disabled={game.actionPoints <= 0}
                    onClick={() => {
                      const res = action.apply(game);
                      setGame(res.next);
                      setActionToast(res.feedback);
                    }}
                    className="px-3 py-2 rounded-xl bg-stone-950 hover:bg-stone-800 disabled:opacity-40 disabled:cursor-not-allowed border border-stone-800 text-left transition cursor-pointer"
                  >
                    <div className="text-xs font-medium text-stone-200">{action.label}</div>
                    <div className="text-[10px] text-stone-400">{action.desc}</div>
                  </button>
                ))}
              </div>

              {actionToast && (
                <p className="text-xs text-amber-300/90 mt-2.5 animate-fade-slide">
                  • {actionToast}
                </p>
              )}
            </div>
          )}

          {/* Main Event or Outcome Card */}
          {!game.pendingOutcome ? (
            <div
              key={currentEvent.id}
              className="bg-stone-900/80 border border-stone-800 rounded-3xl p-6 sm:p-7 shadow-xl animate-fade-slide"
            >
              <div className="flex items-center justify-between gap-2 mb-4">
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    currentEvent.category === 'Crisis'
                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/25'
                  }`}
                >
                  Age {game.age} • {currentEvent.category}
                </span>
                <span className="text-xs text-stone-500 font-mono-num">
                  Chapter {game.chapterNumber}
                </span>
              </div>

              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-50 mb-3">
                {currentEvent.title}
              </h2>
              <p className="text-stone-300 text-sm sm:text-base leading-relaxed mb-6">
                {eventPrompt}
              </p>

              <div className="space-y-3">
                {currentEvent.choices
                  .filter((c) => !c.condition || c.condition(game))
                  .map((choice) => {
                    const locked = choice.isLocked ? choice.isLocked(game) : false;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={locked}
                        onClick={() => {
                          setActionToast(null);
                          setGame(applyChoice(game, choice));
                        }}
                        className={`w-full text-left p-4 rounded-2xl border transition group ${
                          locked
                            ? 'bg-stone-950/40 border-stone-800/60 opacity-60 cursor-not-allowed'
                            : 'bg-stone-950/80 hover:bg-stone-800/90 border-stone-800 hover:border-amber-500/50 cursor-pointer'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <span className="text-sm font-medium text-stone-100 group-hover:text-amber-200 transition flex items-center gap-2">
                            {locked && <Lock className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
                            {choice.label}
                          </span>
                          {locked && choice.lockReason ? (
                            <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30">
                              {choice.lockReason}
                            </span>
                          ) : (
                            choice.tag && (
                              <span className="shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-md bg-stone-800 text-stone-300 border border-stone-700">
                                {choice.tag}
                              </span>
                            )
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>
          ) : (
            <div className="bg-stone-900/90 border border-amber-500/35 rounded-3xl p-6 sm:p-8 shadow-xl animate-fade-slide">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 mb-3">
                <Sparkles className="w-4 h-4" /> Consequence • Age {game.age}
              </div>
              <h2 className="font-serif-display text-2xl sm:text-3xl font-bold text-stone-50 mb-3">
                {game.pendingOutcome.title}
              </h2>
              <p className="text-stone-300 text-sm sm:text-base leading-relaxed mb-5">
                {game.pendingOutcome.text}
              </p>

              {game.pendingOutcome.deltas.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-5">
                  {game.pendingOutcome.deltas.map((d, i) => {
                    const isNeg = d.startsWith('-');
                    return (
                      <span
                        key={i}
                        className={`text-xs font-mono-num px-2.5 py-1 rounded-lg border ${
                          isNeg
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        }`}
                      >
                        {d}
                      </span>
                    );
                  })}
                </div>
              )}

              {game.pendingOutcome.newAchievements &&
                game.pendingOutcome.newAchievements.length > 0 && (
                  <div className="mb-6 space-y-2">
                    {game.pendingOutcome.newAchievements.map((ach) => (
                      <div
                        key={ach.id}
                        className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center gap-3 text-xs"
                      >
                        <span className="text-xl">{ach.icon}</span>
                        <div>
                          <div className="font-bold text-amber-200">
                            Achievement Unlocked: {ach.title}
                          </div>
                          <div className="text-stone-300">{ach.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

              <button
                type="button"
                onClick={() => setGame(advanceAfterOutcome(game))}
                className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition cursor-pointer"
              >
                {game.age >= 40 ? 'View Final Life Report Card →' : 'Move Forward in Life →'}
              </button>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: Relationships & Diary */}
        <aside className="lg:col-span-3 space-y-5">
          <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-amber-400" /> People In Your Life
            </h3>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between">
                <span className="flex items-center gap-2 text-stone-200">
                  <Home className="w-3.5 h-3.5 text-amber-400" /> Papa
                </span>
                <span className="font-mono-num text-stone-300">{game.rel.papa}/100</span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between">
                <span className="flex items-center gap-2 text-stone-200">
                  <Heart className="w-3.5 h-3.5 text-rose-400" /> Maa
                </span>
                <span className="font-mono-num text-stone-300">{game.rel.maa}/100</span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between">
                <span className="flex items-center gap-2 text-stone-200">
                  <Users className="w-3.5 h-3.5 text-sky-400" /> {game.rel.friendName}
                </span>
                <span
                  className={`text-[11px] capitalize font-semibold ${
                    game.rel.friendStatus === 'betrayed'
                      ? 'text-rose-400'
                      : game.rel.friendStatus === 'drifted'
                        ? 'text-stone-400'
                        : 'text-emerald-300'
                  }`}
                >
                  {game.rel.friendStatus} ({game.rel.friendBond})
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between">
                <span className="flex items-center gap-2 text-stone-200">
                  <ShieldAlert className="w-3.5 h-3.5 text-orange-400" /> {game.rel.rivalName}
                </span>
                <span className="font-mono-num text-orange-300">
                  Rival {game.rel.rivalry}%
                </span>
              </div>

              {game.rel.partnerName && (
                <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between">
                  <span className="flex items-center gap-2 text-rose-200">
                    <Flame className="w-3.5 h-3.5 text-rose-400" /> {game.rel.partnerName}
                  </span>
                  <span className="text-[11px] capitalize text-rose-300 font-semibold">
                    {game.rel.marriageType} ({game.rel.partnerBond})
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 mb-3">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Life Diary
            </h3>
            <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
              {game.diary.map((entry) => (
                <div
                  key={entry.id}
                  className="p-3 rounded-xl bg-stone-950/70 border border-stone-800/80 text-xs"
                >
                  <div className="font-semibold text-amber-300 mb-1">
                    Age {entry.age} — {entry.title}
                  </div>
                  <p className="text-stone-400 leading-relaxed">{entry.text}</p>
                </div>
              ))}
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default App;
