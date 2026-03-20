import React from 'react';
import { motion } from 'framer-motion';
import {
  Upload,
  Workflow,
  BarChart3,
  TrendingUp,
  Brain,
  RotateCcw,
  CheckCircle2,
  Circle,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'upload', label: 'UPLOAD', icon: Upload },
  { id: 'processing', label: 'PROCESSING', icon: Workflow },
  { id: 'gap-analysis', label: 'GAP ANALYSIS', icon: BarChart3 },
  { id: 'pathway', label: 'PATHWAY', icon: TrendingUp },
  { id: 'reasoning', label: 'REASONING', icon: Brain },
];

export default function Sidebar({ currentView, completedViews, onNavigate, onRestart }) {
  return (
    <aside className="w-64 bg-sidebar flex flex-col h-full shrink-0">
      {/* ---- Brand ---- */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-2.5 mb-1">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-500 to-accent-purple flex items-center justify-center">
            <Sparkles size={16} className="text-white" />
          </div>
          <h1 className="text-white font-bold text-base tracking-tight">Onboarding Engine</h1>
        </div>
      </div>

      {/* ---- Project Info ---- */}
      <div className="px-6 pb-5">
        <p className="text-white font-semibold text-sm">Project Alpha</p>
        <p className="text-brand-400 text-xs font-medium mt-0.5 uppercase tracking-wider">
          {currentView === 'upload' ? 'Ready' : 'AI Processing Active'}
        </p>
      </div>

      {/* ---- Navigation ---- */}
      <nav className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = currentView === item.id;
          const isCompleted = completedViews.includes(item.id);
          const Icon = item.icon;

          return (
            <motion.button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              className={`
                w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium
                transition-colors duration-150
                ${isActive
                  ? 'bg-brand-600/20 text-brand-400 border border-brand-500/30'
                  : isCompleted
                    ? 'text-gray-300 hover:bg-sidebar-light hover:text-white cursor-pointer'
                    : 'text-gray-500 cursor-default'}
              `}
            >
              {isCompleted && !isActive ? (
                <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              ) : isActive ? (
                <Icon size={18} className="text-brand-400 shrink-0" />
              ) : (
                <Circle size={18} className="shrink-0 opacity-40" />
              )}
              <span>{item.label}</span>
            </motion.button>
          );
        })}
      </nav>

      {/* ---- Footer ---- */}
      <div className="p-4 border-t border-white/5">
        <button
          onClick={onRestart}
          className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl
                     text-gray-400 text-xs font-medium
                     hover:bg-sidebar-light hover:text-white transition-colors"
        >
          <RotateCcw size={14} />
          New Analysis
        </button>
      </div>
    </aside>
  );
}
