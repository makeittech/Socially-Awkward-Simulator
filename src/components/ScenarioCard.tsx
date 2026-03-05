import React from 'react';
import { motion } from 'motion/react';
import { Scenario } from '../types';
import { HelpCircle, ChevronRight, ArrowUp, ShoppingBag, Hand, UserX, Utensils, Mail, Scissors, Dumbbell, Baby, Volume2, Handshake } from 'lucide-react';

interface ScenarioCardProps {
  scenario: Scenario;
  onSelect: (scenario: Scenario) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  ArrowUp,
  ShoppingBag,
  Hand,
  UserX,
  Utensils,
  Mail,
  Scissors,
  Dumbbell,
  Baby,
  Volume2,
  Handshake,
};

export const ScenarioCard: React.FC<ScenarioCardProps> = ({ scenario, onSelect }) => {
  const IconComponent = ICON_MAP[scenario.icon] || HelpCircle;

  const difficultyColor = {
    Easy: 'text-emerald-400 border-emerald-400/20 bg-emerald-400/5',
    Medium: 'text-yellow-400 border-yellow-400/20 bg-yellow-400/5',
    Hard: 'text-orange-400 border-orange-400/20 bg-orange-400/5',
    Cringe: 'text-red-400 border-red-400/20 bg-red-400/5',
  }[scenario.difficulty];

  return (
    <motion.button
      whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.03)' }}
      whileTap={{ scale: 0.98 }}
      onClick={() => onSelect(scenario)}
      className="w-full text-left p-6 rounded-2xl border border-zinc-800 bg-zinc-900/50 flex flex-col gap-4 transition-colors group"
    >
      <div className="flex justify-between items-start">
        <div className="p-3 rounded-xl bg-zinc-800 text-zinc-400 group-hover:text-blue-400 transition-colors">
          <IconComponent size={24} />
        </div>
        <span className={`text-[10px] font-mono px-2 py-1 rounded border uppercase tracking-widest ${difficultyColor}`}>
          {scenario.difficulty}
        </span>
      </div>
      
      <div>
        <h3 className="text-lg font-semibold text-zinc-100 mb-1">{scenario.title}</h3>
        <p className="text-sm text-zinc-400 leading-relaxed">{scenario.description}</p>
      </div>

      <div className="mt-auto pt-4 border-t border-zinc-800/50 flex items-center justify-between">
        <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Initiate Simulation</span>
        <ChevronRight size={16} className="text-zinc-600 group-hover:text-blue-400 transition-colors" />
      </div>
    </motion.button>
  );
};
