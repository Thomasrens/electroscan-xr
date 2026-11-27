import React from 'react';
import { History, Trash2, X, Cpu, Clock } from 'lucide-react';

/**
 * Slide-over drawer listing previously scanned electronic devices stored in localStorage.
 */
export default function HistoryDrawer({
  isOpen,
  onClose,
  history,
  activeItemId,
  onSelectItem,
  onDeleteItem,
  onClearAll,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm">
      <div
        className="hud-glass h-full w-full max-w-md flex flex-col border-l border-cyan-400/25"
        role="dialog"
        aria-label="Scan History"
      >
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-cyan-400/20">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-300" />
            <h2 className="font-mono text-sm uppercase tracking-wider text-slate-100">
              Scan History ({history.length})
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs font-mono px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-400/30 transition"
              >
                Clear All
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700"
              aria-label="Close Scan History"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {history.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12 text-slate-400">
              <Cpu className="w-10 h-10 text-cyan-400/40 mb-3" />
              <p className="text-sm font-medium text-slate-200">No scanned hardware yet</p>
              <p className="mt-1 text-xs text-slate-400">
                Point the scanner at an electronic device or upload an image to build your telemetry log.
              </p>
            </div>
          ) : (
            history.map((entry) => {
              const isSelected = entry.id === activeItemId;
              const formattedTime = entry.timestamp
                ? new Date(entry.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : '';
              return (
                <div
                  key={entry.id}
                  className={`group flex items-center gap-3 rounded-xl p-2.5 border transition cursor-pointer ${
                    isSelected
                      ? 'bg-cyan-500/15 border-cyan-400/60 shadow-hud'
                      : 'bg-slate-900/70 border-slate-800 hover:border-cyan-400/35'
                  }`}
                  onClick={() => {
                    onSelectItem(entry);
                    onClose();
                  }}
                >
                  {entry.thumbnailUrl ? (
                    <img
                      src={entry.thumbnailUrl}
                      alt={entry.name}
                      className="w-14 h-14 rounded-lg object-cover border border-cyan-400/25 shrink-0 bg-slate-950"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-slate-950 border border-cyan-400/20 flex items-center justify-center shrink-0">
                      <Cpu className="w-6 h-6 text-cyan-400" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-400/25">
                        {entry.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400">
                        <Clock className="w-3 h-3" />
                        {formattedTime}
                      </span>
                    </div>
                    <div className="mt-1 truncate text-sm font-medium text-slate-100">
                      {entry.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-400">
                      {entry.brand_guess} · {entry.matched_model_id}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteItem(entry.id);
                    }}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-300 hover:bg-rose-500/15 transition"
                    aria-label={`Delete ${entry.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
