import React, { useState } from 'react';
import { X, KeyRound, ShieldCheck } from 'lucide-react';

/**
 * Runtime Vision API settings modal for testing Gemini, OpenAI, or Offline Mock mode
 * without modifying .env files.
 */
export default function ApiSettingsModal({ isOpen, onClose, value, onSave }) {
  const [provider, setProvider] = useState(value?.provider || 'mock');
  const [geminiApiKey, setGeminiApiKey] = useState(value?.geminiApiKey || '');
  const [openaiApiKey, setOpenaiApiKey] = useState(value?.openaiApiKey || '');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      provider,
      geminiApiKey: geminiApiKey.trim(),
      openaiApiKey: openaiApiKey.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="hud-glass w-full max-w-md rounded-2xl p-5 space-y-4 border border-cyan-400/30"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <KeyRound className="w-4 h-4 text-cyan-300" />
            <h2 className="font-mono text-sm uppercase tracking-wider text-slate-100">
              Vision Recognition Engine
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800/80 text-slate-300 hover:bg-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'mock', label: 'Mock (Offline)' },
            { id: 'gemini', label: 'Gemini Vision' },
            { id: 'openai', label: 'OpenAI Vision' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setProvider(opt.id)}
              className={`py-2 px-2 rounded-xl text-xs font-mono border transition ${
                provider === opt.id
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-slate-900/70 border-slate-700 text-slate-300'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {provider === 'gemini' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-mono text-slate-300">
              Gemini API Key (session-only override)
            </label>
            <input
              type="password"
              value={geminiApiKey}
              onChange={(e) => setGeminiApiKey(e.target.value)}
              placeholder="AIza... (or leave blank to use .env)"
              className="w-full rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            />
          </div>
        )}

        {provider === 'openai' && (
          <div className="space-y-1.5">
            <label className="block text-xs font-mono text-slate-300">
              OpenAI API Key (session-only override)
            </label>
            <input
              type="password"
              value={openaiApiKey}
              onChange={(e) => setOpenaiApiKey(e.target.value)}
              placeholder="sk-... (or leave blank to use .env)"
              className="w-full rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
            />
          </div>
        )}

        <div className="flex items-start gap-2 rounded-xl bg-slate-900/70 border border-slate-800 p-2.5 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <span>
            Keys entered here stay in browser memory only. For persistent setup, configure{' '}
            <code className="text-cyan-300">.env</code> from <code className="text-cyan-300">.env.example</code>.
          </span>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-mono text-slate-300 hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-mono font-semibold bg-cyan-500 text-slate-950 hover:brightness-110"
          >
            Apply Engine
          </button>
        </div>
      </form>
    </div>
  );
}
