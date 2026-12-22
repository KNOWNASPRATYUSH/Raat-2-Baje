import React from 'react';
import { Award, Heart, Home, RotateCcw, Shield, Trophy, Wallet } from 'lucide-react';
import type { GameState } from '../types/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { formatINR, getLifeArchetype, loadHallOfLives } from '../engine/simulation';
import { AvatarCanvas } from './AvatarCanvas';

interface SummaryScreenProps {
  state: GameState;
  onRestart: () => void;
}

export const SummaryScreen: React.FC<SummaryScreenProps> = ({ state, onRestart }) => {
  const archetype = getLifeArchetype(state);
  const hallOfLives = loadHallOfLives();

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-slide">
        <div className="bg-gradient-to-br from-amber-500/15 via-stone-900 to-stone-900 border border-amber-500/30 rounded-3xl p-8 text-center">
          <div className="flex justify-center mb-4">
            <AvatarCanvas
              avatar={state.avatar}
              age={state.age}
              mentalPeace={state.stats.mentalPeace}
              size={140}
            />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-semibold mb-3">
            <Award className="w-3.5 h-3.5" /> Life Report Card • Age {state.age}
          </span>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-stone-50">
            {state.firstName} {state.lastName}: {archetype.title}
          </h1>
          <p className="text-amber-300/90 text-sm font-medium mt-1">{archetype.subtitle}</p>
          <p className="text-stone-300 text-sm max-w-2xl mx-auto mt-4 leading-relaxed">
            {archetype.verdict}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
              <Wallet className="w-4 h-4 text-emerald-400" /> Wealth & Career
            </div>
            <div className="font-mono-num text-2xl font-bold text-emerald-300">
              {formatINR(state.stats.money)}
            </div>
            <div className="text-xs text-stone-400 mt-2 space-y-1">
              <div>Stream: {state.flags.stream.toUpperCase()}</div>
              <div>Career: {state.flags.career.replace('_', ' ').toUpperCase()}</div>
              <div>Salary: {formatINR(state.flags.monthlySalary)}/mo</div>
              <div>Home Owner: {state.flags.boughtHome ? 'Yes (2BHK)' : 'Rented'}</div>
            </div>
          </div>

          <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
              <Home className="w-4 h-4 text-amber-400" /> Home & Relationships
            </div>
            <div className="text-xs text-stone-300 space-y-1.5">
              <div className="flex justify-between">
                <span>Papa’s Bond:</span>
                <span className="font-mono-num font-semibold">{state.rel.papa}/100</span>
              </div>
              <div className="flex justify-between">
                <span>Maa’s Bond:</span>
                <span className="font-mono-num font-semibold">{state.rel.maa}/100</span>
              </div>
              <div className="flex justify-between">
                <span>{state.rel.friendName}:</span>
                <span className="capitalize font-semibold">{state.rel.friendStatus}</span>
              </div>
              <div className="flex justify-between">
                <span>Spouse ({state.rel.partnerName ?? 'None'}):</span>
                <span className="capitalize font-semibold">{state.rel.marriageType}</span>
              </div>
            </div>
          </div>

          <div className="bg-stone-900/80 border border-stone-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-stone-400 uppercase tracking-wider mb-3">
              <Shield className="w-4 h-4 text-sky-400" /> Final Mindset
            </div>
            <div className="text-xs text-stone-300 space-y-1.5">
              <div className="flex justify-between">
                <span>Mental Peace (Sukoon):</span>
                <span className="font-mono-num font-semibold">{state.stats.mentalPeace}/100</span>
              </div>
              <div className="flex justify-between">
                <span>Log Kya Kahenge (Izzat):</span>
                <span className="font-mono-num font-semibold">{state.stats.izzat}/100</span>
              </div>
              <div className="flex justify-between">
                <span>Duniya-daari:</span>
                <span className="font-mono-num font-semibold">{state.stats.streetSmarts}/100</span>
              </div>
              <div className="flex justify-between">
                <span>Health:</span>
                <span className="font-mono-num font-semibold">{state.stats.health}/100</span>
              </div>
            </div>
          </div>
        </div>

        {/* Achievements */}
        <div className="bg-stone-900/70 border border-stone-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-stone-200">
              <Trophy className="w-4 h-4 text-amber-400" /> Milestones & Trophies
            </div>
            <span className="text-xs font-mono-num text-amber-300">
              {state.unlockedAchievements.length} / {ACHIEVEMENTS.length} Unlocked
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = state.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                    unlocked
                      ? 'bg-amber-500/10 border-amber-500/30 text-stone-200'
                      : 'bg-stone-950/50 border-stone-800/60 text-stone-500 opacity-55'
                  }`}
                >
                  <span className="text-lg leading-none">{ach.icon}</span>
                  <div>
                    <div className="font-semibold">{ach.title}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{ach.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Full Life Diary */}
        <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-200 mb-4">
            <Heart className="w-4 h-4 text-rose-400" /> Complete Life Chronology ({state.diary.length}{' '}
            entries)
          </div>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
            {[...state.diary].reverse().map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-stone-950/70 border border-stone-800/80 text-xs"
              >
                <div className="flex items-center justify-between text-stone-400 mb-1">
                  <span className="font-semibold text-amber-300">
                    Age {entry.age} — {entry.title}
                  </span>
                </div>
                <p className="text-stone-300 leading-relaxed">{entry.text}</p>
              </div>
            ))}
          </div>
        </div>

        {hallOfLives.length > 1 && (
          <div className="bg-stone-900/60 border border-stone-800 rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-stone-400 mb-3">
              Past Lives Played ({hallOfLives.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {hallOfLives.slice(0, 6).map((life) => (
                <div
                  key={life.id}
                  className="p-2.5 rounded-xl bg-stone-950/80 border border-stone-800 text-xs"
                >
                  <div className="font-semibold text-stone-200">{life.fullName}</div>
                  <div className="text-amber-300/90 text-[11px]">{life.archetypeTitle}</div>
                  <div className="font-mono-num text-[11px] text-emerald-300 mt-1">
                    {formatINR(life.finalMoney)} • 🏆 {life.achievementsCount}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={onRestart}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Live Another Life
          </button>
        </div>
      </div>
    </div>
  );
};
