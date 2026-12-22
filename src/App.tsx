import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BatteryCharging,
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Flame,
  Gamepad2,
  Heart,
  Home,
  Lock,
  MessageCircle,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
  Sunset,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AvatarCanvas } from './components/AvatarCanvas';
import { BirthSetup } from './components/BirthSetup';
import { CricketMiniGame } from './components/CricketMiniGame';
import { Mohalla3DCanvas, type NearbyTarget } from './components/Mohalla3DCanvas';
import { StatBar } from './components/StatBar';
import { SummaryScreen } from './components/SummaryScreen';
import { sound } from './utils/sound';
import { ACHIEVEMENTS } from './data/achievements';
import type { StreetNpc } from './data/world';
import {
  advanceAfterOutcome,
  applyChoice,
  createInitialGameState,
  formatINR,
  getEventById,
  getStageLabel,
  performStreetActivity,
  SAVE_KEY,
} from './engine/simulation';
import type { AvatarConfig, GameState, PlayerPosition } from './types/game';
import { useDeviceType } from './utils/device';

export function App() {
  const [game, setGame] = useState<GameState | null>(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? (JSON.parse(raw) as GameState) : null;
    } catch {
      return null;
    }
  });

  const device = useDeviceType();
  const [nearby, setNearby] = useState<NearbyTarget>(null);
  const [activeQuestOpen, setActiveQuestOpen] = useState(false);
  const [chatterModal, setChatterModal] = useState<{
    npcName: string;
    role: string;
    line: string;
  } | null>(null);
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);
  const [cricketOpen, setCricketOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileDir, setMobileDir] = useState({ dx: 0, dy: 0 });

  useEffect(() => {
    if (game) {
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    }
  }, [game]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const handleRestart = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(null);
    setActiveQuestOpen(false);
    setChatterModal(null);
    setHomeMenuOpen(false);
    setCricketOpen(false);
    setToast(null);
  };

  const handlePositionCommit = useCallback((pos: PlayerPosition) => {
    setGame((prev) => (prev ? { ...prev, playerPos: pos } : prev));
  }, []);

  const openNpcInteraction = useCallback(
    (npc: StreetNpc, isQuest: boolean) => {
      if (!game) return;
      if (isQuest) {
        setActiveQuestOpen(true);
        return;
      }
      const lines = npc.chatter(game);
      const line = lines[Math.floor(Math.random() * lines.length)];
      setChatterModal({
        npcName: npc.name(game),
        role: npc.role(game),
        line,
      });
    },
    [game]
  );

  const handleInteract = useCallback(
    (target: NonNullable<NearbyTarget>) => {
      if (!game) return;
      if (target.type === 'npc') {
        openNpcInteraction(target.npc, target.isQuest);
        return;
      }
      const bId = target.building.id;
      if (bId === 'home') {
        setHomeMenuOpen(true);
      } else if (bId === 'cricket_pitch') {
        if (game.energy < 20) {
          setToast('Too tired to play! Rest at Apna Ghar first.');
          return;
        }
        setCricketOpen(true);
      } else if (bId === 'chai_tapri') {
        const res = performStreetActivity(game, 'chai');
        setGame(res.next);
        setToast(res.toast);
      } else if (bId === 'kirana_cafe') {
        const res = performStreetActivity(game, 'hustle');
        setGame(res.next);
        setToast(res.toast);
      } else if (bId === 'gate') {
        const res = performStreetActivity(game, 'gate_work');
        setGame(res.next);
        setToast(res.toast);
      } else if (bId === 'sharma_house') {
        const res = performStreetActivity(game, 'sharma_peek');
        setGame(res.next);
        setToast(res.toast);
      }
    },
    [game, openNpcInteraction]
  );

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
  const paused = Boolean(
    activeQuestOpen ||
      game.pendingOutcome ||
      chatterModal ||
      homeMenuOpen ||
      cricketOpen ||
      controlsOpen
  );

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

  const TimeIcon =
    game.timeOfDay === 'night' ? Moon : game.timeOfDay === 'evening' ? Sunset : Sun;

  const questNpcLabel =
    currentEvent.questNpc === 'maa'
      ? 'Maa (near Apna Ghar)'
      : currentEvent.questNpc === 'papa'
        ? 'Papa (by his Scooter)'
        : currentEvent.questNpc === 'rival'
          ? `${game.rel.rivalName} (Sharma-ji’s House)`
          : currentEvent.questNpc === 'friend'
            ? `${game.rel.friendName} (near Cricket Pitch)`
            : currentEvent.questNpc === 'chaiwala'
              ? 'Raju Bhaiya (Chai Tapri)'
              : currentEvent.questNpc === 'partner'
                ? `${game.rel.partnerName ?? 'Ananya'} (near Tapri)`
                : 'Stranger (near School / Office Gate)';

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col">
      {/* Top HUD */}
      <header className="border-b border-stone-800/80 bg-stone-950/95 backdrop-blur sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-serif-display text-lg sm:text-xl font-bold text-amber-400">
              Log Kya Kahenge
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-stone-800 text-stone-200 border border-stone-700 font-semibold">
              Age {game.age} • {getStageLabel(game.stage)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800 text-amber-200 capitalize">
              <TimeIcon className="w-3.5 h-3.5 text-amber-400" /> {game.timeOfDay}
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800 text-sky-300 font-mono-num">
              <BatteryCharging className="w-3.5 h-3.5" /> {game.energy}%
            </span>

            <span
              className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800 font-mono-num font-bold ${
                game.stats.money < 0 ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              <Coins className="w-3.5 h-3.5" /> {formatINR(game.stats.money)}
            </span>

            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono-num px-2.5 py-1 rounded-full bg-stone-900 border border-stone-800 text-amber-300">
              <Trophy className="w-3.5 h-3.5" /> {game.unlockedAchievements.length}/
              {ACHIEVEMENTS.length}
            </span>

            <button
              type="button"
              onClick={() => {
                const next = !muted;
                sound.muted = next;
                setMuted(next);
              }}
              title={muted ? 'Unmute Sound' : 'Mute Sound'}
              aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 transition cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {device !== 'phone' && (
              <button
                type="button"
                onClick={() => setControlsOpen(true)}
                title="Controls & Button Guide"
                aria-label="Controls & Button Guide"
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-amber-300 transition cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 border border-stone-700 text-stone-300 transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> New Life
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 py-4 space-y-5 flex-1">
        {/* Quest / Objective Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-900/80 border border-amber-500/30 rounded-2xl px-4 py-2.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            {game.questCompletedForAge ? (
              <span className="text-emerald-300 font-medium">
                Chapter complete! Explore the street, play cricket, or walk to{' '}
                <strong>Apna Ghar</strong> to sleep &amp; grow older.
              </span>
            ) : (
              <span className="text-stone-200">
                <strong className="text-amber-300">Life Moment (!):</strong> Walk to{' '}
                <strong>{questNpcLabel}</strong> and press{' '}
                <kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-amber-200 text-xs">E</kbd>
              </span>
            )}
          </div>
          <span className="text-[11px] text-stone-400">
            {device === 'pc'
              ? 'WASD / Arrows or Click to Walk • Drag to Look 3D • E / Space to Interact'
              : 'Tap street to walk • Drag to Look 3D • Use D-Pad & Interact below'}
          </span>
        </div>

        {/* 3D INDIAN STREET CANVAS */}
        <div className="relative">
          <Mohalla3DCanvas
            game={game}
            questNpcId={currentEvent.questNpc}
            paused={paused}
            mobileDir={mobileDir}
            onPositionCommit={handlePositionCommit}
            onNearbyChange={setNearby}
            onInteract={handleInteract}
          />

          {toast && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-stone-950/90 border border-amber-400/50 text-amber-200 text-xs font-medium shadow-lg animate-fade-slide pointer-events-none">
              {toast}
            </div>
          )}

          {/* Mobile / Tablet Touch Controls */}
          {(device === 'phone' || device === 'tablet') && (
            <div className="mt-3 flex items-center justify-between gap-4 select-none">
              <div className="grid grid-cols-3 gap-1.5 w-36 touch-none">
                <div />
                <button
                  type="button"
                  onPointerDown={() => setMobileDir({ dx: 0, dy: -1 })}
                  onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
                  className="p-2.5 rounded-xl bg-stone-900 active:bg-amber-500/30 border border-stone-700 flex justify-center touch-none"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <div />
                <button
                  type="button"
                  onPointerDown={() => setMobileDir({ dx: -1, dy: 0 })}
                  onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
                  className="p-2.5 rounded-xl bg-stone-900 active:bg-amber-500/30 border border-stone-700 flex justify-center touch-none"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => setMobileDir({ dx: 0, dy: 1 })}
                  onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
                  className="p-2.5 rounded-xl bg-stone-900 active:bg-amber-500/30 border border-stone-700 flex justify-center touch-none"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => setMobileDir({ dx: 1, dy: 0 })}
                  onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
                  onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
                  className="p-2.5 rounded-xl bg-stone-900 active:bg-amber-500/30 border border-stone-700 flex justify-center touch-none"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!nearby}
                onClick={() => nearby && handleInteract(nearby)}
                className="flex-1 py-4 px-4 rounded-2xl bg-amber-500 active:bg-amber-400 disabled:bg-stone-800 disabled:text-stone-500 text-stone-950 font-bold text-xs touch-none"
              >
                {nearby
                  ? nearby.type === 'npc'
                    ? `Talk: ${nearby.npc.name(game)}`
                    : nearby.building.actionHint(game)
                  : 'Walk near someone or a shop'}
              </button>
            </div>
          )}
        </div>

        {/* Lower Dashboard: Avatar & Stats | Relationships | Diary */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 bg-stone-900/70 border border-stone-800 rounded-2xl p-5 flex flex-col sm:flex-row lg:flex-col items-center gap-5">
            <div className="flex flex-col items-center shrink-0">
              <AvatarCanvas
                avatar={game.avatar}
                age={game.age}
                mentalPeace={game.stats.mentalPeace}
                size={120}
              />
              <div className="mt-2 text-center">
                <div className="font-bold text-sm text-stone-100">
                  {game.firstName} {game.lastName}
                </div>
                <div className="text-[11px] text-stone-400">{game.cityName}</div>
              </div>
              <div className="flex gap-2 mt-2">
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
              {game.flags.monthlySalary > 0 && (
                <div className="mt-2 text-[11px] text-stone-400 flex items-center gap-1">
                  <Briefcase className="w-3 h-3 text-sky-400" />
                  {formatINR(game.flags.monthlySalary)}/mo
                </div>
              )}
            </div>

            <div className="w-full space-y-2.5">
              <StatBar label="Health" value={game.stats.health} colorClass="bg-emerald-500" />
              <StatBar
                label="Sukoon"
                sublabel="Peace"
                value={game.stats.mentalPeace}
                colorClass="bg-sky-400"
              />
              <StatBar label="Skill" value={game.stats.academics} colorClass="bg-violet-400" />
              <StatBar
                label="Duniya-daari"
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
          </div>

          <div className="lg:col-span-4 bg-stone-900/70 border border-stone-800 rounded-2xl p-5 space-y-2.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 mb-2">
              <Users className="w-3.5 h-3.5 text-amber-400" /> People In Your Mohalla
            </h3>
            <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-stone-200">
                <Home className="w-3.5 h-3.5 text-amber-400" /> Papa
              </span>
              <span className="font-mono-num text-stone-300">{game.rel.papa}/100</span>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-stone-200">
                <Heart className="w-3.5 h-3.5 text-rose-400" /> Maa
              </span>
              <span className="font-mono-num text-stone-300">{game.rel.maa}/100</span>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-stone-200">
                <Users className="w-3.5 h-3.5 text-sky-400" /> {game.rel.friendName}
              </span>
              <span className="text-[11px] capitalize font-semibold text-emerald-300">
                {game.rel.friendStatus} ({game.rel.friendBond})
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-stone-950/70 border border-stone-800/80 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-stone-200">
                <ShieldAlert className="w-3.5 h-3.5 text-orange-400" /> {game.rel.rivalName}
              </span>
              <span className="font-mono-num text-orange-300">Rival {game.rel.rivalry}%</span>
            </div>
            {game.rel.partnerName && (
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-rose-200">
                  <Flame className="w-3.5 h-3.5 text-rose-400" /> {game.rel.partnerName}
                </span>
                <span className="text-[11px] capitalize text-rose-300 font-semibold">
                  {game.rel.marriageType} ({game.rel.partnerBond})
                </span>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-stone-900/70 border border-stone-800 rounded-2xl p-5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-400 flex items-center gap-1.5 mb-3">
              <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Life Diary
            </h3>
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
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
        </div>
      </main>

      {/* === MODAL 1: RPG STREET CHATTER === */}
      {chatterModal && (
        <div className="fixed inset-0 z-40 bg-stone-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-lg bg-stone-900 border border-stone-700 rounded-3xl p-6 shadow-2xl animate-fade-slide">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-stone-100">{chatterModal.npcName}</span>
                <span className="text-xs text-stone-400">• {chatterModal.role}</span>
              </div>
              <button
                type="button"
                onClick={() => setChatterModal(null)}
                className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-stone-200 text-sm sm:text-base leading-relaxed mb-5">
              “{chatterModal.line}”
            </p>
            <button
              type="button"
              onClick={() => setChatterModal(null)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
            >
              Back to Street
            </button>
          </div>
        </div>
      )}

      {/* === MODAL 2: APNA GHAR (HOME) MENU === */}
      {homeMenuOpen && (
        <div className="fixed inset-0 z-40 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-stone-900 border border-amber-500/30 rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-slide">
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-amber-300">Apna Ghar</h3>
              <button
                type="button"
                onClick={() => setHomeMenuOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-400">
              Home smells like ginger chai and warm rotis. What would you like to do?
            </p>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  const res = performStreetActivity(game, 'study');
                  setGame(res.next);
                  setToast(res.toast);
                  setHomeMenuOpen(false);
                }}
                className="w-full p-3.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-800 text-left cursor-pointer"
              >
                <div className="text-sm font-semibold text-stone-100">Study at Wooden Desk</div>
                <div className="text-xs text-stone-400">+6 Skill, -3 Sukoon, -25 Energy</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!game.questCompletedForAge) {
                    setGame({ ...game, energy: 100, timeOfDay: 'morning' });
                    setToast('Slept well! Energy restored to 100%.');
                  } else {
                    setGame(advanceAfterOutcome(game));
                    setToast(null);
                  }
                  setHomeMenuOpen(false);
                }}
                className="w-full p-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-left cursor-pointer"
              >
                <div className="text-sm">
                  {game.questCompletedForAge
                    ? game.age >= 40
                      ? 'Finish Life & View Report Card →'
                      : 'Sleep & Grow Older (Next Chapter) →'
                    : 'Rest & Restore Energy (100%)'}
                </div>
                <div className="text-xs opacity-80 font-normal">
                  {game.questCompletedForAge
                    ? 'Time moves forward to your next milestone.'
                    : 'Complete the (!) Life Moment on the street to advance your age.'}
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL 3: MAIN STORY EVENT / OUTCOME === */}
      {(activeQuestOpen || game.pendingOutcome) && (
        <div className="fixed inset-0 z-40 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          {!game.pendingOutcome ? (
            <div className="w-full max-w-xl bg-stone-900 border border-amber-500/35 rounded-3xl p-6 sm:p-7 shadow-2xl animate-fade-slide">
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/25">
                  Age {game.age} • {currentEvent.category}
                </span>
                <button
                  type="button"
                  onClick={() => setActiveQuestOpen(false)}
                  className="text-xs text-stone-400 hover:text-stone-200 cursor-pointer"
                >
                  Walk Away
                </button>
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
                          setActiveQuestOpen(false);
                          const next = applyChoice(game, choice);
                          if (next.pendingOutcome?.newAchievements?.length) {
                            sound.playChime();
                          }
                          setGame(next);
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
            <div className="w-full max-w-xl bg-stone-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 shadow-2xl animate-fade-slide">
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

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setGame({ ...game, pendingOutcome: null });
                    setToast('Keep exploring the street, or head to Apna Ghar to grow older.');
                  }}
                  className="flex-1 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-200 font-semibold text-sm transition cursor-pointer"
                >
                  Keep Exploring Street
                </button>
                <button
                  type="button"
                  onClick={() => setGame(advanceAfterOutcome(game))}
                  className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition cursor-pointer"
                >
                  {game.age >= 40 ? 'View Life Report Card →' : 'Move to Next Age →'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* === MODAL 4: GALI CRICKET MINI-GAME === */}
      {cricketOpen && (
        <CricketMiniGame
          onClose={() => setCricketOpen(false)}
          onResult={(hit) => {
            const res = performStreetActivity(
              game,
              hit === 'six' ? 'cricket_win' : 'cricket_window'
            );
            setGame(res.next);
            setToast(res.toast);
            setCricketOpen(false);
          }}
        />
      )}

      {/* === MODAL 5: DEVICE CONTROLS & BUTTON GUIDE === */}
      {controlsOpen && (
        <div className="fixed inset-0 z-50 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-stone-900 border border-amber-500/35 rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-slide">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-4 h-4 text-amber-400" />
                <h3 className="font-serif-display text-xl font-bold text-stone-50">
                  {device === 'tablet' ? 'Tablet & Touch Controls' : 'PC Controls & Buttons'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {device === 'tablet' ? (
                <>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Tap Street / D-Pad</span>
                    <span className="text-stone-300 text-right">Walk around the mohalla</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Tap NPC / Interact</span>
                    <span className="text-stone-300 text-right">Talk to people &amp; enter shops</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">SWING BAT Button</span>
                    <span className="text-stone-300 text-right">Hit the ball in Gali Cricket</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Keyboard (if attached)</span>
                    <span className="text-stone-300 text-right">WASD / Arrows + E / Space</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">W A S D / Arrow Keys</span>
                    <span className="text-stone-300 text-right">Walk along the street</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Click on Street</span>
                    <span className="text-stone-300 text-right">Auto-walk to spot or interact</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">E / Space / Enter</span>
                    <span className="text-stone-300 text-right">Talk to NPC or enter building</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Space (Cricket) / Esc</span>
                    <span className="text-stone-300 text-right">Swing bat / Close mini-game</span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
