import React from 'react';
import { motion } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface AwkwardnessMeterProps {
  value: number;
}

export const AwkwardnessMeter: React.FC<AwkwardnessMeterProps> = ({ value }) => {
  const percentage = Math.min(Math.max(value, 0), 100);
  
  const getColor = () => {
    if (percentage < 30) return 'bg-emerald-500';
    if (percentage < 60) return 'bg-yellow-500';
    if (percentage < 85) return 'bg-orange-500';
    return 'bg-red-600';
  };

  const getLabel = () => {
    if (percentage < 20) return 'CHILL';
    if (percentage < 40) return 'MILDLY UNCOMFORTABLE';
    if (percentage < 60) return 'AWKWARD';
    if (percentage < 80) return 'CRINGE-INDUCING';
    if (percentage < 95) return 'SOCIAL CATASTROPHE';
    return 'TOTAL COLLAPSE';
  };

  return (
    <div className="w-full space-y-2 font-mono">
      <div className="flex justify-between items-end">
        <span className="text-[10px] tracking-widest text-zinc-500 uppercase">Awkwardness Level</span>
        <span className={cn("text-xs font-bold", percentage > 80 ? "animate-pulse" : "")}>
          {Math.round(percentage)}%
        </span>
      </div>
      
      <div className="h-4 bg-zinc-800 rounded-full overflow-hidden border border-zinc-700 p-0.5">
        <motion.div 
          className={cn("h-full rounded-full", getColor())}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ type: 'spring', stiffness: 50, damping: 15 }}
        />
      </div>
      
      <div className="flex justify-between">
        <span className="text-[9px] text-zinc-600">0% STABLE</span>
        <span className={cn("text-[10px] font-bold uppercase tracking-tighter", 
          percentage > 60 ? "text-red-400" : "text-zinc-400"
        )}>
          {getLabel()}
        </span>
        <span className="text-[9px] text-zinc-600">100% CRITICAL</span>
      </div>
    </div>
  );
};
