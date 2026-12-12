import { useEffect } from 'react';
import {
  Flame,
  Monitor,
  Moon,
  Server,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import type {
  FeedbackRigor,
  Persona,
  PlaybackRate,
  ThemeMode,
} from '../lib/api';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
  personas: Persona[];
  activePersona: Persona;
  onSelectPersona: (personaId: string) => void;
  feedbackRigor: FeedbackRigor;
  onChangeRigor: (rigor: FeedbackRigor) => void;
  playbackRate: PlaybackRate;
  onChangeRate: (rate: PlaybackRate) => void;
  autoplayVoice: boolean;
  onToggleAutoplay: (enabled: boolean) => void;
  apiConnected: boolean;
  firestoreConnected: boolean;
}

const RIGOR_OPTIONS: { value: FeedbackRigor; desc: string }[] = [
  { value: 'Balanced', desc: 'Corrects major errors inline' },
  { value: 'Soft', desc: 'Encouragement first, minimal corrections' },
  { value: 'Strict', desc: 'Corrects all grammar & phrasing' },
];

const RATES: PlaybackRate[] = [0.8, 1.0, 1.2];

const THEME_OPTIONS: { value: ThemeMode; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: Monitor },
];

export function SettingsDrawer({
  open,
  onClose,
  theme,
  onChangeTheme,
  personas,
  activePersona,
  onSelectPersona,
  feedbackRigor,
  onChangeRigor,
  playbackRate,
  onChangeRate,
  autoplayVoice,
  onToggleAutoplay,
  apiConnected,
  firestoreConnected,
}: SettingsDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
    >
      <aside
        className="w-[88%] max-w-sm h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden border-l border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="shrink-0 px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Settings</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {/* Appearance (Light / Dark / System) */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Appearance
            </h3>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {THEME_OPTIONS.map(({ value, label, Icon }) => {
                const selected = theme === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onChangeTheme(value)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      selected
                        ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Tutor Persona */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Tutor Persona
            </h3>
            <div className="space-y-2">
              {personas.map((persona) => {
                const selected = persona.id === activePersona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => onSelectPersona(persona.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 dark:border-violet-500/70'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <img
                      src={persona.avatar_url}
                      alt={persona.name}
                      className="w-10 h-10 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-semibold">{persona.name}</span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                          {persona.region}
                        </span>
                      </div>
                      {persona.desc && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {persona.desc}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Feedback Rigor */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              Tutor Feedback Rigor
            </h3>
            <div className="space-y-1.5">
              {RIGOR_OPTIONS.map((opt) => {
                const selected = feedbackRigor === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeRigor(opt.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 dark:border-violet-500/70'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="text-sm font-semibold">{opt.value}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{opt.desc}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Speech Speed & Auto-play */}
          <section className="space-y-3">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                Speech Speed
              </h3>
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                {RATES.map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => onChangeRate(rate)}
                    className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      playbackRate === rate
                        ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {rate.toFixed(1)}x
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
              <div className="flex items-center gap-2.5">
                <Volume2 className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                <div>
                  <div className="text-sm font-semibold">Auto-play tutor voice</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Speak automatically when {activePersona.name} replies
                  </div>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoplayVoice}
                onChange={(e) => onToggleAutoplay(e.target.checked)}
                className="w-4 h-4 accent-violet-600 rounded cursor-pointer"
              />
            </label>
          </section>

          {/* Streak */}
          <section className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  Active Streak
                </div>
                <div className="text-base font-bold text-amber-950 dark:text-amber-100">
                  1 Day
                </div>
              </div>
            </div>
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300">
              Keep it up!
            </span>
          </section>

          {/* System Health Check */}
          <details className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs">
            <summary className="font-semibold text-slate-700 dark:text-slate-300 cursor-pointer flex items-center gap-2 list-none">
              <Server className="w-3.5 h-3.5 text-slate-500" />
              <span>System Health Check</span>
            </summary>
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-slate-600 dark:text-slate-400">
              <div className="flex justify-between">
                <span>FastAPI Backend</span>
                <span className={apiConnected ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'}>
                  {apiConnected ? '● Connected' : '● Offline'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Cloud Firestore</span>
                <span className={firestoreConnected ? 'text-emerald-600 dark:text-emerald-400 font-semibold' : 'text-rose-500 font-semibold'}>
                  {firestoreConnected ? '● Connected' : '● Disconnected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Active Voice</span>
                <span className="font-mono text-[11px]">{activePersona.voice}</span>
              </div>
            </div>
          </details>
        </div>
      </aside>
    </div>
  );
}
