import React from 'react';
import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs) {
  return twMerge(clsx(inputs));
}

const FlagIndicator = ({ type, count }) => {
  if (count === 0) return (
    <div className="flex items-center gap-1.5 text-slate-400">
      <ShieldCheck className="w-4 h-4" />
      <span className="text-xs">Clean</span>
    </div>
  );

  const colors = {
    FATF: 'text-amber-600 bg-amber-50 border-amber-200',
    OFAC: 'text-highRisk bg-red-50 border-red-200',
  };

  return (
    <div className={cn(
      "flex items-center gap-1.5 px-2 py-0.5 rounded-full border-0.5 text-xs font-medium",
      colors[type]
    )}>
      <ShieldAlert className="w-3.5 h-3.5" />
      <span>{type} ({count})</span>
    </div>
  );
};

export default FlagIndicator;
