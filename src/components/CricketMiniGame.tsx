import React, { useEffect, useRef, useState } from 'react';
import { sound } from '../utils/sound';

interface CricketMiniGameProps {
  onResult: (hit: 'six' | 'window') => void;
  onClose: () => void;
}

export const CricketMiniGame: React.FC<CricketMiniGameProps> = ({ onResult, onClose }) => {
  const [ballPos, setBallPos] = useState(5); // 0 to 100
  const [swung, setSwung] = useState(false);
  const [resultText, setResultText] = useState<string | null>(null);
  const posRef = useRef(5);
  const dirRef = useRef(1);
  const swungRef = useRef(false);

  useEffect(() => {
    let id = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!swungRef.current) {
        posRef.current += dirRef.current * dt * 115;
        if (posRef.current >= 96) {
          posRef.current = 96;
          dirRef.current = -1;
        } else if (posRef.current <= 4) {
          posRef.current = 4;
          dirRef.current = 1;
        }
        setBallPos(posRef.current);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);

  const handleSwing = React.useCallback(() => {
    if (swungRef.current) return;
    swungRef.current = true;
    setSwung(true);
    const p = posRef.current;
    if (p >= 40 && p <= 60) {
      sound.playBatHit(true);
      setResultText('CHHAKKA! Clean sixer over the wall!');
      setTimeout(() => onResult('six'), 900);
    } else {
      sound.playBatHit(false);
      setResultText('TINK! Straight into Uncle Verma’s window!');
      setTimeout(() => onResult('window'), 900);
    }
  }, [onResult]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleSwing();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleSwing, onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-stone-900 border border-amber-500/40 rounded-3xl p-6 text-center space-y-5 shadow-2xl animate-fade-slide">
        <div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            Gali Cricket • Timing Challenge
          </span>
          <h3 className="font-serif-display text-2xl font-bold text-stone-50 mt-3">
            Hit the Sweet Spot!
          </h3>
          <p className="text-xs text-stone-400 mt-1">
            Press <kbd className="px-1.5 py-0.5 rounded bg-stone-800 text-stone-200">Space</kbd> or
            tap <strong>SWING BAT</strong> when the red ball enters the green zone.
          </p>
        </div>

        {/* Timing Bar */}
        <div className="relative h-10 bg-stone-950 rounded-full border border-stone-700 overflow-hidden">
          {/* Green Sweet Spot */}
          <div
            className="absolute top-0 bottom-0 bg-emerald-500/35 border-x border-emerald-400"
            style={{ left: '40%', width: '20%' }}
          />
          {/* Ball */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-rose-500 border-2 border-white shadow-lg"
            style={{ left: `${ballPos}%` }}
          />
        </div>

        {resultText ? (
          <div className="text-sm font-bold text-amber-300 py-2">{resultText}</div>
        ) : (
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={swung}
              onClick={handleSwing}
              className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-sm cursor-pointer"
            >
              SWING BAT!
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
