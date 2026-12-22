import React, { useState } from 'react';
import { Sparkles, User, MapPin, Home, Brain, Trophy } from 'lucide-react';
import type {
  AvatarConfig,
  CityTier,
  FamilyBackground,
  HairStyle,
  Temperament,
} from '../types/game';
import {
  CITY_OPTIONS,
  FAMILY_OPTIONS,
  formatINR,
  loadHallOfLives,
} from '../engine/simulation';
import { AvatarCanvas } from './AvatarCanvas';

interface BirthSetupProps {
  onStart: (params: {
    firstName: string;
    lastName: string;
    cityTier: CityTier;
    cityName: string;
    familyBg: FamilyBackground;
    temperament: Temperament;
    avatar: AvatarConfig;
  }) => void;
}

const SKIN_TONES = ['#f3cfb6', '#e0ac8b', '#c68b65', '#9c6343', '#73452c'];
const HAIR_COLORS = ['#1c1917', '#292524', '#451a03'];
const OUTFIT_COLORS = ['#2563eb', '#059669', '#d97706', '#dc2626', '#475569'];
const HAIR_STYLES: { id: HairStyle; label: string }[] = [
  { id: 'champi', label: 'Champi Part' },
  { id: 'spiky', label: 'Spiky' },
  { id: 'sidepart', label: 'Side Part' },
  { id: 'messy', label: 'Messy' },
  { id: 'fade', label: 'Clean Fade' },
];
const DEFAULT_CITIES: Record<CityTier, string> = {
  town: 'Muzaffarpur',
  tier2: 'Indore',
  metro: 'Delhi',
};

export const BirthSetup: React.FC<BirthSetupProps> = ({ onStart }) => {
  const [firstName, setFirstName] = useState('Aarav');
  const [lastName, setLastName] = useState('Sharma');
  const [cityTier, setCityTier] = useState<CityTier>('tier2');
  const [cityName, setCityName] = useState('Indore');
  const [familyBg, setFamilyBg] = useState<FamilyBackground>('govt');
  const [temperament, setTemperament] = useState<Temperament>('obedient');

  const [avatar, setAvatar] = useState<AvatarConfig>({
    skinTone: SKIN_TONES[2],
    hairColor: HAIR_COLORS[0],
    hairStyle: 'champi',
    glasses: false,
    facialHair: 'none',
    outfit: 'uniform',
    outfitColor: OUTFIT_COLORS[0],
  });

  const hallOfLives = loadHallOfLives();

  const handleCityTierChange = (tier: CityTier) => {
    setCityTier(tier);
    setCityName(DEFAULT_CITIES[tier]);
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-medium border border-amber-500/25 mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Indian Middle-Class Life Simulator
          </span>
          <h1 className="font-serif-display text-4xl sm:text-5xl font-bold tracking-tight text-stone-50">
            Log Kya Kahenge
          </h1>
          <p className="text-stone-400 mt-2 max-w-xl mx-auto text-sm sm:text-base">
            Name your boy, customize his look, and guide him from a ₹10 tiffin box to board exams,
            office politics, friendships, betrayal, marriage, and becoming his father.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Avatar Customizer */}
          <div className="lg:col-span-5 bg-stone-900/70 border border-stone-800 rounded-2xl p-6 flex flex-col items-center">
            <div className="flex items-center gap-2 self-start text-sm font-semibold text-stone-300 mb-4">
              <User className="w-4 h-4 text-amber-400" /> Customize Your Boy (Age 5)
            </div>

            <AvatarCanvas avatar={avatar} age={5} mentalPeace={80} size={180} />

            <div className="w-full space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs text-stone-400 block mb-1.5">Skin Tone</label>
                  <div className="flex gap-2">
                    {SKIN_TONES.map((tone) => (
                      <button
                        key={tone}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, skinTone: tone })}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          avatar.skinTone === tone
                            ? 'border-amber-400 scale-110'
                            : 'border-stone-700 hover:scale-105'
                        }`}
                        style={{ backgroundColor: tone }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-stone-400 block mb-1.5">Hair & Outfit Color</label>
                  <div className="flex gap-2 items-center">
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, hairColor: hc })}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          avatar.hairColor === hc ? 'border-amber-400 scale-110' : 'border-stone-700'
                        }`}
                        style={{ backgroundColor: hc }}
                        title="Hair color"
                      />
                    ))}
                    <span className="text-stone-700">|</span>
                    {OUTFIT_COLORS.slice(0, 3).map((oc) => (
                      <button
                        key={oc}
                        type="button"
                        onClick={() => setAvatar({ ...avatar, outfitColor: oc })}
                        className={`w-6 h-6 rounded-md border-2 cursor-pointer ${
                          avatar.outfitColor === oc
                            ? 'border-amber-400 scale-110'
                            : 'border-stone-700'
                        }`}
                        style={{ backgroundColor: oc }}
                        title="Casual outfit color"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs text-stone-400 block mb-1.5">Hairstyle</label>
                <div className="flex flex-wrap gap-2">
                  {HAIR_STYLES.map((hs) => (
                    <button
                      key={hs.id}
                      type="button"
                      onClick={() => setAvatar({ ...avatar, hairStyle: hs.id })}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
                        avatar.hairStyle === hs.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-stone-800/70 border-stone-700 text-stone-300 hover:border-stone-500'
                      }`}
                    >
                      {hs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-xs text-stone-300">Wears Glasses (Chashma)</span>
                <button
                  type="button"
                  onClick={() => setAvatar({ ...avatar, glasses: !avatar.glasses })}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    avatar.glasses
                      ? 'bg-amber-500 text-stone-950'
                      : 'bg-stone-800 text-stone-400 border border-stone-700'
                  }`}
                >
                  {avatar.glasses ? 'Yes' : 'No'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Identity, City, Family, Mindset */}
          <div className="lg:col-span-7 bg-stone-900/70 border border-stone-800 rounded-2xl p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-stone-400 block mb-1">First Name</label>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="e.g. Aryan, Rohan, Vivek"
                  className="w-full bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
              <div>
                <label className="text-xs text-stone-400 block mb-1">Last Name</label>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="e.g. Mishra, Verma, Patel"
                  className="w-full bg-stone-950 border border-stone-700 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-stone-400 mb-2">
                <MapPin className="w-3.5 h-3.5 text-amber-400" /> Hometown Tier
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(Object.keys(CITY_OPTIONS) as CityTier[]).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => handleCityTierChange(tier)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      cityTier === tier
                        ? 'bg-amber-500/15 border-amber-400/80'
                        : 'bg-stone-950/60 border-stone-800 hover:border-stone-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-stone-100">
                      {CITY_OPTIONS[tier].label}
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">
                      {CITY_OPTIONS[tier].examples}
                    </div>
                  </button>
                ))}
              </div>
              <input
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                placeholder="City name"
                className="mt-2.5 w-full bg-stone-950 border border-stone-800 rounded-xl px-3.5 py-2 text-xs text-stone-300 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-stone-400 mb-2">
                <Home className="w-3.5 h-3.5 text-amber-400" /> Household Background
              </div>
              <div className="grid grid-cols-1 gap-2">
                {(Object.keys(FAMILY_OPTIONS) as FamilyBackground[]).map((bg) => (
                  <button
                    key={bg}
                    type="button"
                    onClick={() => setFamilyBg(bg)}
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      familyBg === bg
                        ? 'bg-amber-500/15 border-amber-400/80'
                        : 'bg-stone-950/60 border-stone-800 hover:border-stone-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-stone-100">
                      {FAMILY_OPTIONS[bg].label}
                    </div>
                    <div className="text-[11px] text-stone-400 mt-0.5">
                      {FAMILY_OPTIONS[bg].desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-stone-400 mb-2">
                <Brain className="w-3.5 h-3.5 text-amber-400" /> Childhood Mindset
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { id: 'obedient' as Temperament, title: 'Sanskari', sub: '+Izzat, +Academics' },
                  { id: 'hustler' as Temperament, title: 'Jugaadu', sub: '+Duniya-daari, +₹' },
                  { id: 'rebel' as Temperament, title: 'Baaghi', sub: '+Sukoon, -Izzat' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemperament(t.id)}
                    className={`p-2.5 rounded-xl border text-center transition cursor-pointer ${
                      temperament === t.id
                        ? 'bg-amber-500/15 border-amber-400/80'
                        : 'bg-stone-950/60 border-stone-800 hover:border-stone-700'
                    }`}
                  >
                    <div className="text-xs font-semibold text-stone-100">{t.title}</div>
                    <div className="text-[11px] text-stone-400 mt-0.5">{t.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onStart({
                  firstName,
                  lastName,
                  cityTier,
                  cityName: cityName.trim() || DEFAULT_CITIES[cityTier],
                  familyBg,
                  temperament,
                  avatar,
                })
              }
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm transition shadow-lg shadow-amber-500/15 cursor-pointer"
            >
              Begin Life at Age 5 →
            </button>
          </div>
        </div>

        {/* Hall of Lives (if any past playthroughs exist) */}
        {hallOfLives.length > 0 && (
          <div className="mt-8 bg-stone-900/60 border border-stone-800 rounded-2xl p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-300 mb-3">
              <Trophy className="w-4 h-4" /> Hall of Lives ({hallOfLives.length})
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {hallOfLives.slice(0, 6).map((life) => (
                <div
                  key={life.id}
                  className="p-3 rounded-xl bg-stone-950/80 border border-stone-800 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-stone-100">{life.fullName}</span>
                    <span className="text-[10px] text-stone-500">{life.playedAt}</span>
                  </div>
                  <div className="text-amber-300/90 font-medium">{life.archetypeTitle}</div>
                  <div className="flex items-center justify-between text-[11px] text-stone-400 pt-1">
                    <span className="font-mono-num text-emerald-300">
                      {formatINR(life.finalMoney)}
                    </span>
                    <span>🏆 {life.achievementsCount}</span>
                    <span>Sukoon {life.mentalPeace}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
