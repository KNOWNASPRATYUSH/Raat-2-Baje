import React from 'react';

interface StatBarProps {
  label: string;
  value: number;
  colorClass: string;
  sublabel?: string;
}

export const StatBar: React.FC<StatBarProps> = ({ label, value, colorClass, sublabel }) => {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="text-stone-300 font-medium">
          {label}
          {sublabel && <span className="text-stone-500 ml-1">({sublabel})</span>}
        </span>
        <span className="font-mono-num text-stone-200 font-semibold">{value}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-stone-800 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${colorClass}`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
};
