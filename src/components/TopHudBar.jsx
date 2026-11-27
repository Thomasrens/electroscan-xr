import React from 'react';
import { Camera, Box, Sparkles, Glasses, History, Settings2 } from 'lucide-react';
import { getVisionConfig } from '../services/visionApi.js';

const MODES = [
  { id: 'scanner', label: 'Scan', icon: Camera },
  { id: 'viewer', label: '3D', icon: Box },
  { id: 'ar', label: 'AR', icon: Sparkles },
  { id: 'vr', label: 'VR', icon: Glasses },
];

/**
 * Top sci-fi HUD navigation bar with mode switching, Vision API status pill, and history trigger.
 */
export default function TopHudBar({
  activeMode,
  onSelectMode,
  historyCount,
  onOpenHistory,
  onOpenSettings,
  apiOverrides,
}) {
  const config = getVisionConfig(apiOverrides);

  return (
    <header className="fixed top-3 inset-x-3 z-40 flex items-center justify-between gap-2 pointer-events-none">
      {/* Brand Badge */}
      <div className="pointer-events-auto hud-glass rounded-2xl px-3 py-2 flex items-center gap-2.5">
        <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_12px_#22d3ee] animate-pulse" />
        <div className="leading-none">
          <div className="font-mono text-xs sm:text-sm font-bold tracking-wider text-slate-100">
            ELECTROSCAN <span className="text-cyan-400">XR</span>
          </div>
          <div className="hidden sm:block text-[10px] font-mono text-slate-400 mt-0.5">
            OPTICAL HARDWARE TELEMETRY
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <nav
        aria-label="Application Mode"
        className="pointer-events-auto hud-glass rounded-2xl p-1 flex items-center gap-1"
      >
        {MODES.map(({ id, label, icon: Icon }) => {
          const active = activeMode === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectMode(id)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl font-mono text-xs transition ${
                active
                  ? 'bg-cyan-500 text-slate-950 font-bold shadow-hud'
                  : 'text-slate-300 hover:text-cyan-200 hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* API Mode & History Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onOpenSettings}
          className="hud-glass px-2.5 py-2 rounded-2xl flex items-center gap-1.5 text-xs font-mono text-slate-200 hover:border-cyan-400/50 transition"
          title="Configure Vision API Provider"
        >
          <Settings2 className="w-3.5 h-3.5 text-cyan-300" />
          <span className="hidden md:inline uppercase">
            {config.effectiveMode === 'mock' ? 'Mock Mode' : config.effectiveMode}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenHistory}
          className="hud-glass px-2.5 sm:px-3 py-2 rounded-2xl flex items-center gap-1.5 text-xs font-mono text-slate-200 hover:border-cyan-400/50 transition relative"
          aria-label="Open Scan History"
        >
          <History className="w-3.5 h-3.5 text-cyan-300" />
          <span className="hidden sm:inline">History</span>
          {historyCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/25 border border-cyan-400/40 text-[10px] text-cyan-200">
              {historyCount}
            </span>
          )}
        </button>
      </div>
    </header>
  );
}
