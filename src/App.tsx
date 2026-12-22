import { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Eye,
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
import { HustleMiniGame } from './components/HustleMiniGame';
import {
  Mohalla3DCanvas,
  type CameraMode,
  type NearbyTarget,
} from './components/Mohalla3DCanvas';
import { StatBar } from './components/StatBar';
import { SummaryScreen } from './components/SummaryScreen';
import { ACHIEVEMENTS } from './data/achievements';
import {
  MOHALLA_SHOP_ITEMS,
  NPC_CONVERSATIONS,
  STREET_ENCOUNTERS,
  type NpcDialogOption,
  type StreetEncounter,
} from './data/mohallaLife';
import type { StreetNpc } from './data/world';
import {
  advanceAfterOutcome,
  applyChoice,
  applyDirectEffect,
  buyShopItem,
  createInitialGameState,
  formatINR,
  getEventById,
  getStageLabel,
  performStreetActivity,
  resolveHospitalAdmission,
  SAVE_KEY,
} from './engine/simulation';
import type { AvatarConfig, GameState, NpcId, PlayerPosition } from './types/game';
import { useDeviceType } from './utils/device';
import { sound } from './utils/sound';

type HudPanel = 'character' | 'people' | 'diary' | null;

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
  const [cameraMode, setCameraMode] = useState<CameraMode>('pov');
  const [nearby, setNearby] = useState<NearbyTarget>(null);
  const [hudPanel, setHudPanel] = useState<HudPanel>(null);
  const [activeQuestOpen, setActiveQuestOpen] = useState(false);
  const [chatterModal, setChatterModal] = useState<{
    npcId: NpcId;
    npcName: string;
    role: string;
    line: string;
    replied: boolean;
  } | null>(null);
  const [homeMenuOpen, setHomeMenuOpen] = useState(false);
  const [kiranaOpen, setKiranaOpen] = useState(false);
  const [hustleGameOpen, setHustleGameOpen] = useState(false);
  const [encounterModal, setEncounterModal] = useState<StreetEncounter | null>(null);
  const [hospitalModal, setHospitalModal] = useState<{ bill: number; reason: string } | null>(null);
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'v') {
        setCameraMode((prev) => (prev === 'pov' ? 'third' : 'pov'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleRestart = () => {
    localStorage.removeItem(SAVE_KEY);
    setGame(null);
    setHudPanel(null);
    setActiveQuestOpen(false);
    setChatterModal(null);
    setHomeMenuOpen(false);
    setKiranaOpen(false);
    setHustleGameOpen(false);
    setEncounterModal(null);
    setHospitalModal(null);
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
      const conv = NPC_CONVERSATIONS[npc.id];
      setChatterModal({
        npcId: npc.id,
        npcName: npc.name(game),
        role: npc.role(game),
        line: conv.greeting(game),
        replied: false,
      });
    },
    [game]
  );

  const maybeTriggerEncounter = useCallback(() => {
    if (Math.random() < 0.28) {
      const enc = STREET_ENCOUNTERS[Math.floor(Math.random() * STREET_ENCOUNTERS.length)];
      setEncounterModal(enc);
    }
  }, []);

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
        maybeTriggerEncounter();
      } else if (bId === 'kirana_cafe') {
        setKiranaOpen(true);
      } else if (bId === 'gate') {
        const res = performStreetActivity(game, 'gate_work');
        setGame(res.next);
        setToast(res.toast);
        maybeTriggerEncounter();
      } else if (bId === 'hospital') {
        const bill = game.age < 16 ? 350 : 900;
        setHospitalModal({
          bill,
          reason: 'Routine checkup & tonic at City Civil Hospital.',
        });
      } else if (bId === 'sharma_house') {
        const res = performStreetActivity(game, 'sharma_peek');
        setGame(res.next);
        setToast(res.toast);
      }
    },
    [game, openNpcInteraction, maybeTriggerEncounter]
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
      kiranaOpen ||
      hustleGameOpen ||
      encounterModal ||
      hospitalModal ||
      cricketOpen ||
      controlsOpen ||
      hudPanel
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
      ? 'Maa (Apna Ghar)'
      : currentEvent.questNpc === 'papa'
        ? 'Papa (Scooter)'
        : currentEvent.questNpc === 'rival'
          ? `${game.rel.rivalName} (Sharma-ji)`
          : currentEvent.questNpc === 'friend'
            ? `${game.rel.friendName} (Pitch)`
            : currentEvent.questNpc === 'chaiwala'
              ? 'Raju Bhaiya (Tapri)'
              : currentEvent.questNpc === 'partner'
                ? `${game.rel.partnerName ?? 'Ananya'} (Tapri)`
                : 'Stranger (Gate)';

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-stone-950 text-stone-100 select-none">
      {/* FULLSCREEN 3D WORLD */}
      <Mohalla3DCanvas
        game={game}
        questNpcId={currentEvent.questNpc}
        cameraMode={cameraMode}
        paused={paused}
        mobileDir={mobileDir}
        onPositionCommit={handlePositionCommit}
        onNearbyChange={setNearby}
        onInteract={handleInteract}
        onAccident={(bill) => {
          setHospitalModal({
            bill,
            reason: 'You stepped into moving traffic and got hit! An ambulance rushed you to City Civil Hospital.',
          });
        }}
      />

      {/* TOP-LEFT HUD: FREE-FIRE-STYLE CHARACTER CARD (CLICK TO EXPAND) */}
      <div className="absolute top-3 left-3 z-20 flex flex-col gap-2 max-w-[270px] sm:max-w-[300px]">
        <button
          type="button"
          onClick={() => setHudPanel(hudPanel === 'character' ? null : 'character')}
          className="flex items-center gap-2.5 p-2 pr-3.5 rounded-2xl bg-stone-950/80 hover:bg-stone-900/90 backdrop-blur-md border border-stone-700/80 shadow-xl text-left transition cursor-pointer"
        >
          <AvatarCanvas
            avatar={game.avatar}
            age={game.age}
            mentalPeace={game.stats.mentalPeace}
            size={48}
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-xs sm:text-sm text-stone-100 truncate">
                {game.firstName} {game.lastName}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold shrink-0">
                Age {game.age}
              </span>
            </div>

            {/* Compact HP / Sukoon / Energy Bars */}
            <div className="mt-1 space-y-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-emerald-400 w-7">HP</span>
                <div className="flex-1 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500"
                    style={{ width: `${game.stats.health}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[9px] text-sky-400 w-7">EN</span>
                <div className="flex-1 h-1.5 bg-stone-800 rounded-full overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${game.energy}%` }} />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between mt-1 text-[10px]">
              <span
                className={`font-mono-num font-bold ${
                  game.stats.money < 0 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {formatINR(game.stats.money)}
              </span>
              <span className="text-amber-300/90 font-medium">Tap for Stats ▾</span>
            </div>
          </div>
        </button>
      </div>

      {/* TOP-CENTER: QUEST PILL */}
      <div className="hidden md:flex absolute top-3 left-1/2 -translate-x-1/2 z-20 items-center gap-2 px-4 py-2 rounded-full bg-stone-950/80 backdrop-blur-md border border-amber-500/40 shadow-xl text-xs">
        <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        {game.questCompletedForAge ? (
          <span className="text-emerald-300 font-medium">
            Done! Visit <strong>Apna Ghar</strong> to grow older
          </span>
        ) : (
          <span className="text-stone-200">
            <strong className="text-amber-300">(!)</strong> Go to <strong>{questNpcLabel}</strong>
          </span>
        )}
      </div>

      {/* TOP-RIGHT HUD: TIME, PANELS, SOUND, CONTROLS (NON-PHONE), NEW LIFE */}
      <div className="absolute top-3 right-3 z-20 flex flex-wrap items-center justify-end gap-1.5">
        <span className="hidden sm:inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-stone-950/80 backdrop-blur-md border border-stone-700/80 text-amber-200 capitalize">
          <TimeIcon className="w-3.5 h-3.5 text-amber-400" /> {game.timeOfDay}
        </span>

        <button
          type="button"
          onClick={() => setCameraMode((prev) => (prev === 'pov' ? 'third' : 'pov'))}
          title="Switch Camera (V): 1st-Person POV / 3rd-Person"
          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-stone-950/80 hover:bg-stone-900 backdrop-blur-md border border-stone-700/80 text-amber-300 font-semibold transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{cameraMode === 'pov' ? 'POV' : '3rd'}</span>
        </button>

        <button
          type="button"
          onClick={() => setHudPanel(hudPanel === 'people' ? null : 'people')}
          className={`inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl backdrop-blur-md border transition cursor-pointer ${
            hudPanel === 'people'
              ? 'bg-amber-500 text-stone-950 border-amber-400 font-bold'
              : 'bg-stone-950/80 hover:bg-stone-900 border-stone-700/80 text-stone-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">People</span>
        </button>

        <button
          type="button"
          onClick={() => setHudPanel(hudPanel === 'diary' ? null : 'diary')}
          className={`inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl backdrop-blur-md border transition cursor-pointer ${
            hudPanel === 'diary'
              ? 'bg-amber-500 text-stone-950 border-amber-400 font-bold'
              : 'bg-stone-950/80 hover:bg-stone-900 border-stone-700/80 text-stone-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Diary</span>
        </button>

        <span className="hidden lg:inline-flex items-center gap-1 text-xs font-mono-num px-2.5 py-1.5 rounded-xl bg-stone-950/80 backdrop-blur-md border border-stone-700/80 text-amber-300">
          <Trophy className="w-3.5 h-3.5" /> {game.unlockedAchievements.length}/{ACHIEVEMENTS.length}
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
          className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-stone-950/80 hover:bg-stone-900 backdrop-blur-md border border-stone-700/80 text-stone-300 transition cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        {device !== 'phone' && (
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            title="Controls & Button Guide"
            aria-label="Controls & Button Guide"
            className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-stone-950/80 hover:bg-stone-900 backdrop-blur-md border border-stone-700/80 text-amber-300 transition cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={handleRestart}
          title="Start New Life"
          className="inline-flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-stone-950/80 hover:bg-stone-900 backdrop-blur-md border border-stone-700/80 text-stone-300 transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">New</span>
        </button>
      </div>

      {/* MOBILE QUEST BANNER (BELOW TOP-LEFT) */}
      <div className="md:hidden absolute top-[88px] left-3 right-3 z-10 pointer-events-none flex justify-center">
        <div className="px-3 py-1 rounded-full bg-stone-950/75 backdrop-blur-md border border-amber-500/35 text-[11px] text-stone-200 flex items-center gap-1.5">
          <Compass className="w-3 h-3 text-amber-400 shrink-0" />
          {game.questCompletedForAge ? (
            <span className="text-emerald-300">Go to Apna Ghar to grow older</span>
          ) : (
            <span>
              <strong className="text-amber-300">(!)</strong> {questNpcLabel}
            </span>
          )}
        </div>
      </div>

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full bg-stone-950/90 border border-amber-400/50 text-amber-200 text-xs font-medium shadow-xl animate-fade-slide pointer-events-none">
          {toast}
        </div>
      )}

      {/* BOTTOM CONTROLS OVERLAY */}
      {device === 'pc' ? (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-full bg-stone-950/75 backdrop-blur-md border border-stone-800 text-[11px] text-stone-300 pointer-events-none">
          WASD / Arrows to Walk • Drag to Look 360° • V to Switch POV • E / Space to Interact
        </div>
      ) : (
        <>
          {/* Bottom-Left Touch D-Pad */}
          <div className="absolute bottom-4 left-4 z-20 grid grid-cols-3 gap-1.5 w-36 touch-none">
            <div />
            <button
              type="button"
              onPointerDown={() => setMobileDir({ dx: 0, dy: -1 })}
              onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
              className="p-3 rounded-xl bg-stone-950/75 active:bg-amber-500/40 backdrop-blur-md border border-stone-700 flex justify-center touch-none"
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
              className="p-3 rounded-xl bg-stone-950/75 active:bg-amber-500/40 backdrop-blur-md border border-stone-700 flex justify-center touch-none"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => setMobileDir({ dx: 0, dy: 1 })}
              onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
              className="p-3 rounded-xl bg-stone-950/75 active:bg-amber-500/40 backdrop-blur-md border border-stone-700 flex justify-center touch-none"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onPointerDown={() => setMobileDir({ dx: 1, dy: 0 })}
              onPointerUp={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerLeave={() => setMobileDir({ dx: 0, dy: 0 })}
              onPointerCancel={() => setMobileDir({ dx: 0, dy: 0 })}
              className="p-3 rounded-xl bg-stone-950/75 active:bg-amber-500/40 backdrop-blur-md border border-stone-700 flex justify-center touch-none"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Bottom-Right Interact Button */}
          <button
            type="button"
            disabled={!nearby}
            onClick={() => nearby && handleInteract(nearby)}
            className="absolute bottom-5 right-4 z-20 py-3.5 px-5 rounded-2xl bg-amber-500 active:bg-amber-400 disabled:bg-stone-950/75 disabled:text-stone-500 backdrop-blur-md border border-amber-400/50 disabled:border-stone-800 text-stone-950 font-bold text-xs shadow-xl touch-none"
          >
            {nearby
              ? nearby.type === 'npc'
                ? `Talk: ${nearby.npc.name(game)}`
                : nearby.building.actionHint(game)
              : 'Walk near someone'}
          </button>
        </>
      )}

      {/* === IN-SCREEN HUD DRAWER (CHARACTER / PEOPLE / DIARY) === */}
      {hudPanel && (
        <div className="fixed inset-0 z-40 bg-stone-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[85dvh] bg-stone-900/95 border border-stone-700 rounded-3xl p-5 shadow-2xl flex flex-col animate-fade-slide">
            {/* Drawer Tabs */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-stone-800">
              <div className="flex gap-1.5">
                {(['character', 'people', 'diary'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setHudPanel(tab)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition cursor-pointer ${
                      hudPanel === tab
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-stone-800 text-stone-300 hover:bg-stone-700'
                    }`}
                  >
                    {tab === 'character' ? 'Character & Stats' : tab === 'people' ? 'Mohalla' : 'Diary'}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setHudPanel(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-100 hover:bg-stone-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto pt-4 pr-1 space-y-4">
              {hudPanel === 'character' && (
                <>
                  <div className="flex items-center gap-4">
                    <AvatarCanvas
                      avatar={game.avatar}
                      age={game.age}
                      mentalPeace={game.stats.mentalPeace}
                      size={96}
                    />
                    <div className="space-y-1.5">
                      <div className="font-bold text-base text-stone-50">
                        {game.firstName} {game.lastName}
                      </div>
                      <div className="text-xs text-stone-400">
                        Age {game.age} • {getStageLabel(game.stage)} • {game.cityName}
                      </div>
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cycleOutfit}
                          className="text-[11px] px-2.5 py-1 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer"
                        >
                          Outfit: {game.avatar.outfit}
                        </button>
                        {game.age >= 17 && (
                          <button
                            type="button"
                            onClick={cycleFacialHair}
                            className="text-[11px] px-2.5 py-1 rounded-md bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 cursor-pointer"
                          >
                            Beard: {game.avatar.facialHair}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                      <span className="text-stone-400 flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-emerald-400" /> Savings
                      </span>
                      <span className="font-mono-num font-bold text-emerald-300">
                        {formatINR(game.stats.money)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                      <span className="text-stone-400 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-sky-400" /> Salary
                      </span>
                      <span className="font-mono-num font-bold text-stone-200">
                        {formatINR(game.flags.monthlySalary)}/mo
                      </span>
                    </div>
                  </div>

                  <div className="space-y-3">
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
                </>
              )}

              {hudPanel === 'people' && (
                <div className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-stone-200">
                      <Home className="w-4 h-4 text-amber-400" /> Papa
                    </span>
                    <span className="font-mono-num text-stone-300">{game.rel.papa}/100</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-stone-200">
                      <Heart className="w-4 h-4 text-rose-400" /> Maa
                    </span>
                    <span className="font-mono-num text-stone-300">{game.rel.maa}/100</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-stone-200">
                      <Users className="w-4 h-4 text-sky-400" /> {game.rel.friendName}
                    </span>
                    <span className="capitalize font-semibold text-emerald-300">
                      {game.rel.friendStatus} ({game.rel.friendBond})
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between">
                    <span className="flex items-center gap-2 text-stone-200">
                      <ShieldAlert className="w-4 h-4 text-orange-400" /> {game.rel.rivalName}
                    </span>
                    <span className="font-mono-num text-orange-300">Rival {game.rel.rivalry}%</span>
                  </div>
                  {game.rel.partnerName && (
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-between">
                      <span className="flex items-center gap-2 text-rose-200">
                        <Flame className="w-4 h-4 text-rose-400" /> {game.rel.partnerName}
                      </span>
                      <span className="capitalize text-rose-300 font-semibold">
                        {game.rel.marriageType} ({game.rel.partnerBond})
                      </span>
                    </div>
                  )}
                </div>
              )}

              {hudPanel === 'diary' && (
                <div className="space-y-2.5">
                  {game.diary.map((entry) => (
                    <div
                      key={entry.id}
                      className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 text-xs"
                    >
                      <div className="font-semibold text-amber-300 mb-1">
                        Age {entry.age} — {entry.title}
                      </div>
                      <p className="text-stone-400 leading-relaxed">{entry.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL 1: RPG STREET CONVERSATION === */}
      {chatterModal && (
        <div className="fixed inset-0 z-40 bg-stone-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-4">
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

            {!chatterModal.replied ? (
              <div className="space-y-2 mb-3">
                {NPC_CONVERSATIONS[chatterModal.npcId].options.map((opt: NpcDialogOption) => {
                  const cantAfford = Boolean(opt.costMoney && game.stats.money < opt.costMoney);
                  const lowEnergy = Boolean(opt.energyCost && game.energy < opt.energyCost);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={cantAfford || lowEnergy}
                      onClick={() => {
                        const eff = opt.effect(game);
                        const next = applyDirectEffect(
                          game,
                          eff,
                          -(opt.energyCost ?? 0) + (opt.id === 'chai_special' ? 20 : 0)
                        );
                        setGame(next);
                        setChatterModal({
                          ...chatterModal,
                          line: opt.reply(next),
                          replied: true,
                        });
                      }}
                      className="w-full p-3 rounded-xl bg-stone-950 hover:bg-stone-800 disabled:opacity-45 disabled:cursor-not-allowed border border-stone-800 text-left text-xs font-medium text-stone-200 transition cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            ) : null}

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
            maybeTriggerEncounter();
          }}
        />
      )}

      {/* === MODAL 4B: GUPTA KIRANA & MOHALLA SHOP === */}
      {kiranaOpen && (
        <div className="fixed inset-0 z-40 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg max-h-[85dvh] bg-stone-900 border border-amber-500/35 rounded-3xl p-6 flex flex-col shadow-2xl animate-fade-slide">
            <div className="flex items-center justify-between pb-3 border-b border-stone-800">
              <div>
                <h3 className="font-serif-display text-xl font-bold text-amber-300">
                  Gupta Kirana &amp; Mohalla Market
                </h3>
                <p className="text-xs text-stone-400">
                  Work the counter for ₹ or buy upgrades for your life.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setKiranaOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto pt-4 space-y-4 pr-1">
              <button
                type="button"
                onClick={() => {
                  if (game.energy < 20) {
                    setToast('Too tired! Rest at Apna Ghar first.');
                    return;
                  }
                  setKiranaOpen(false);
                  setHustleGameOpen(true);
                }}
                className="w-full p-3.5 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-left cursor-pointer"
              >
                <div className="text-sm">Play Kirana Hisaab Mini-Game (Earn ₹) →</div>
                <div className="text-xs opacity-80 font-normal">
                  Total 3 quick customer bills to earn cash &amp; Duniya-daari!
                </div>
              </button>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-stone-400">
                  Mohalla Shop &amp; Milestones
                </div>
                {MOHALLA_SHOP_ITEMS.filter((it) => game.age >= it.minAge).map((item) => {
                  const owned = (game.ownedItems ?? []).includes(item.id);
                  const canAfford = game.stats.money >= item.price;
                  return (
                    <div
                      key={item.id}
                      className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="text-xl">{item.icon}</span>
                        <div>
                          <div className="text-xs font-semibold text-stone-100">{item.name}</div>
                          <div className="text-[11px] text-stone-400">{item.desc}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned || !canAfford}
                        onClick={() => {
                          const res = buyShopItem(game, item);
                          setGame(res.next);
                          setToast(res.toast);
                          if (res.ok) sound.playChime();
                        }}
                        className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                          owned
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : canAfford
                              ? 'bg-amber-500 hover:bg-amber-400 text-stone-950 cursor-pointer'
                              : 'bg-stone-800 text-stone-500 cursor-not-allowed'
                        }`}
                      >
                        {owned ? 'Owned' : formatINR(item.price)}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === MODAL 4C: KIRANA HISAAB MINI-GAME === */}
      {hustleGameOpen && (
        <HustleMiniGame
          age={game.age}
          onClose={() => setHustleGameOpen(false)}
          onComplete={(correctCount) => {
            const basePay = game.age < 16 ? 120 : game.age < 23 ? 1200 : 3500;
            const earned = Math.max(50, correctCount * basePay);
            const next = applyDirectEffect(
              game,
              { stats: { money: earned, streetSmarts: 3 + correctCount } },
              -20
            );
            setGame(next);
            setHustleGameOpen(false);
            setToast(`Got ${correctCount}/3 right! Earned ${formatINR(earned)} & +${3 + correctCount} Duniya-daari.`);
          }}
        />
      )}

      {/* === MODAL 4D: RANDOM STREET ENCOUNTER === */}
      {encounterModal && (
        <div className="fixed inset-0 z-40 bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-stone-900 border border-amber-500/35 rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-slide">
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Mohalla Encounter
            </span>
            <h3 className="font-serif-display text-xl font-bold text-stone-50">
              {encounterModal.title}
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {encounterModal.prompt}
            </p>
            <div className="space-y-2.5">
              {encounterModal.choices.map((ch, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    const next = applyDirectEffect(game, ch.effect);
                    setGame(next);
                    setToast(ch.outcome);
                    setEncounterModal(null);
                  }}
                  className="w-full p-3.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-800 text-left text-xs font-medium text-stone-200 cursor-pointer"
                >
                  {ch.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === MODAL 4E: HOSPITAL & ACCIDENT BILL === */}
      {hospitalModal && (
        <div className="fixed inset-0 z-50 bg-stone-950/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-stone-900 border border-rose-500/45 rounded-3xl p-6 space-y-4 shadow-2xl animate-fade-slide">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                + City Civil Hospital
              </span>
              <span className="font-mono-num text-sm font-bold text-rose-300">
                Bill: {formatINR(hospitalModal.bill)}
              </span>
            </div>

            <h3 className="font-serif-display text-2xl font-bold text-stone-50">
              Emergency Ward
            </h3>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              {hospitalModal.reason} Your current balance is{' '}
              <strong className={game.stats.money < 0 ? 'text-rose-400' : 'text-emerald-300'}>
                {formatINR(game.stats.money)}
              </strong>
              .
            </p>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const res = resolveHospitalAdmission(game, hospitalModal.bill, 'self');
                  setGame(res.next);
                  setHospitalModal(null);
                  setToast(res.message);
                }}
                className="w-full p-3.5 rounded-xl bg-stone-950 hover:bg-stone-800 border border-stone-700 text-left cursor-pointer"
              >
                <div className="text-sm font-semibold text-stone-100">
                  Pay Bill Yourself ({formatINR(hospitalModal.bill)})
                </div>
                <div className="text-xs text-stone-400">
                  {game.stats.money >= hospitalModal.bill
                    ? 'Deducts from your savings & restores Health.'
                    : 'Not enough cash — you will go into negative (-₹) debt and must earn it back!'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = resolveHospitalAdmission(game, hospitalModal.bill, 'papa');
                  setGame(res.next);
                  setHospitalModal(null);
                  setToast(res.message);
                }}
                className="w-full p-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-left cursor-pointer"
              >
                <div className="text-sm">Call Papa for Help</div>
                <div className="text-xs opacity-80 font-normal">
                  Papa only agrees if your bond &amp; izzat are solid—otherwise he refuses and you pay in debt!
                </div>
              </button>
            </div>
          </div>
        </div>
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
                    <span className="font-semibold text-amber-300">Drag Screen</span>
                    <span className="text-stone-300 text-right">Look around in 3D</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Tap NPC / Interact</span>
                    <span className="text-stone-300 text-right">Talk to people &amp; enter shops</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Top-Left Profile Card</span>
                    <span className="text-stone-300 text-right">Open full Stats &amp; Outfit</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">W A S D / Arrow Keys</span>
                    <span className="text-stone-300 text-right">Walk along the 3D street</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Click / Drag Street</span>
                    <span className="text-stone-300 text-right">Walk to spot / Orbit 3D view</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">E / Space / Enter</span>
                    <span className="text-stone-300 text-right">Talk to NPC or enter building</span>
                  </div>
                  <div className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 flex justify-between gap-3">
                    <span className="font-semibold text-amber-300">Top-Left Profile Card</span>
                    <span className="text-stone-300 text-right">Open full Stats &amp; Outfit</span>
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
