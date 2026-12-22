import React, { useMemo, useState } from 'react';
import { Calculator, X } from 'lucide-react';
import { sound } from '../utils/sound';

interface HustleMiniGameProps {
  age: number;
  onComplete: (correctCount: number) => void;
  onClose: () => void;
}

interface BillQuestion {
  itemsText: string;
  answer: number;
  options: number[];
}

function generateQuestions(): BillQuestion[] {
  const catalog = [
    { name: 'Chai', price: 10 },
    { name: 'Parle-G', price: 5 },
    { name: 'Atta 1kg', price: 42 },
    { name: 'Sugar', price: 45 },
    { name: 'Maggi', price: 14 },
    { name: 'Milk', price: 32 },
    { name: 'Samosa', price: 15 },
  ];

  const qs: BillQuestion[] = [];
  for (let i = 0; i < 3; i++) {
    const a = catalog[Math.floor(Math.random() * catalog.length)];
    const b = catalog[Math.floor(Math.random() * catalog.length)];
    const qtyA = 1 + Math.floor(Math.random() * 3);
    const ans = a.price * qtyA + b.price;
    const opts = Array.from(new Set([ans, ans + 10, Math.max(5, ans - 5), ans + 15])).sort(
      () => Math.random() - 0.5
    );
    qs.push({
      itemsText: `${qtyA}× ${a.name} (₹${a.price}) + 1× ${b.name} (₹${b.price})`,
      answer: ans,
      options: opts,
    });
  }
  return qs;
}

export const HustleMiniGame: React.FC<HustleMiniGameProps> = ({ age, onComplete, onClose }) => {
  const questions = useMemo(() => generateQuestions(), []);
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);

  const current = questions[idx];
  const basePay = age < 16 ? 120 : age < 23 ? 1200 : 3500;

  const handlePick = (val: number) => {
    const isRight = val === current.answer;
    sound.playBatHit(isRight);
    const nextScore = isRight ? score + 1 : score;
    if (idx + 1 >= questions.length) {
      onComplete(nextScore);
    } else {
      setScore(nextScore);
      setIdx(idx + 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-stone-900 border border-amber-500/40 rounded-3xl p-6 space-y-5 shadow-2xl animate-fade-slide">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
            <Calculator className="w-3.5 h-3.5" /> Kirana Hisaab • {idx + 1}/3
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-stone-400 hover:text-stone-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3 className="font-serif-display text-xl font-bold text-stone-50">
            Quick! Total the Customer’s Bill
          </h3>
          <p className="text-xs text-stone-400 mt-1">
            Earn up to ₹{(basePay * 3).toLocaleString('en-IN')} + Duniya-daari
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-stone-950 border border-stone-800 text-center">
          <div className="text-sm font-medium text-amber-200">{current.itemsText}</div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {current.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => handlePick(opt)}
              className="py-3.5 rounded-xl bg-stone-950 hover:bg-amber-500 hover:text-stone-950 border border-stone-700 font-mono-num font-bold text-sm transition cursor-pointer"
            >
              ₹{opt}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
