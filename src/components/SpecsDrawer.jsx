import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Zap,
  Plug,
  Box,
  Layers,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';

/**
 * Sleek glassmorphic drawer displaying identified hardware specifications,
 * power/port telemetry, and quick 3D/AR/VR jump actions.
 */
export default function SpecsDrawer({
  item,
  modelStatus,
  forceProcedural,
  onToggleProcedural,
  onSwitchMode,
  activeMode,
}) {
  const [collapsed, setCollapsed] = useState(false);

  if (!item) return null;

  const specEntries = Object.entries(item.key_specs || {});
  const ports = item.power_ports?.ports || [];
  const estimatedPower = item.power_ports?.estimated_power || 'N/A';

  return (
    <aside
      aria-label="Technical specifications"
      className={`hud-glass fixed z-30 transition-all duration-300 ease-out
        bottom-20 left-3 right-3 rounded-2xl
        lg:top-20 lg:bottom-24 lg:left-auto lg:right-4 lg:w-[370px]
        ${collapsed ? 'max-h-[68px] overflow-hidden' : 'max-h-[54vh] lg:max-h-none flex flex-col'}
      `}
    >
      {/* Header / Drag Handle */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-cyan-400/15 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300 border border-cyan-400/30">
              <Cpu className="w-3 h-3" />
              {item.category}
            </span>
            <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300/90">
              {item.source === 'mock' || item.source === 'mock-fallback' ? 'SIMULATED' : `${item.source.toUpperCase()} AI`}
            </span>
          </div>
          <h2 className="mt-1 truncate text-base font-semibold text-slate-50 tracking-tight">
            {item.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="p-2 rounded-xl bg-slate-800/70 hover:bg-slate-700/80 text-cyan-300 border border-cyan-400/20 transition"
          aria-label={collapsed ? 'Expand specifications' : 'Collapse specifications'}
        >
          {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Scrollable Body */}
      {!collapsed && (
        <div className="overflow-y-auto px-4 py-3 space-y-3.5 text-xs">
          {/* API Warning Banner if fallback occurred */}
          {item.apiWarning && (
            <div className="flex items-start gap-2 rounded-xl bg-amber-500/10 border border-amber-400/30 p-2.5 text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <p className="leading-relaxed">
                Live API failed ({item.apiWarning}). Showing fallback hardware match.
              </p>
            </div>
          )}

          {/* Brand & Model Match Row */}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-slate-900/65 border border-slate-700/60 p-2.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Brand Guess
              </div>
              <div className="mt-0.5 font-medium text-slate-100 truncate">
                {item.brand_guess || 'Unknown'}
              </div>
            </div>
            <div className="rounded-xl bg-slate-900/65 border border-slate-700/60 p-2.5">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                3D Mesh Asset
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-1">
                <span className="font-mono text-cyan-300 truncate">
                  {forceProcedural || modelStatus === 'fallback'
                    ? 'procedural'
                    : `${item.matched_model_id}.glb`}
                </span>
                <button
                  type="button"
                  onClick={onToggleProcedural}
                  title="Toggle .glb vs Procedural Fallback Mesh"
                  className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-200 border border-cyan-400/30 hover:bg-cyan-500/25"
                >
                  {forceProcedural ? 'GLB' : 'Proc'}
                </button>
              </div>
            </div>
          </div>

          {/* Description */}
          <p className="text-slate-300 leading-relaxed bg-slate-900/40 rounded-xl p-2.5 border border-slate-800/80">
            {item.description}
          </p>

          {/* Key Specs */}
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
              <Layers className="w-3.5 h-3.5" />
              Technical Specifications
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {specEntries.map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-start justify-between gap-3 rounded-lg bg-slate-900/65 border border-slate-800 px-2.5 py-2"
                >
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">
                    {key.replaceAll('_', ' ')}
                  </span>
                  <span className="text-right font-medium text-slate-100">
                    {String(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Estimated Power & Ports */}
          <div className="rounded-xl bg-slate-900/70 border border-cyan-500/20 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-emerald-300">
              <Zap className="w-3.5 h-3.5" />
              Power &amp; I/O Telemetry
            </div>
            <div className="text-slate-200 font-medium">{estimatedPower}</div>
            {ports.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {ports.map((port) => (
                  <span
                    key={port}
                    className="inline-flex items-center gap-1 rounded-md bg-slate-800/90 border border-slate-700 px-2 py-0.5 text-[11px] text-slate-200"
                  >
                    <Plug className="w-3 h-3 text-cyan-400" />
                    {port}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Quick XR Jump Actions */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              { id: 'viewer', label: '3D Inspect', icon: Box },
              { id: 'ar', label: 'AR Place', icon: Sparkles },
              { id: 'vr', label: 'VR Room', icon: Layers },
            ].map(({ id, label, icon: Icon }) => {
              const isActive = activeMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSwitchMode(id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-2 font-mono text-[11px] border transition ${
                    isActive
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100 shadow-hud'
                      : 'bg-slate-900/75 border-slate-700/80 text-slate-300 hover:border-cyan-400/40'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </aside>
  );
}
