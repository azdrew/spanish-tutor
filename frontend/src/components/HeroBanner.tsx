import type { Persona, PlaybackRate } from '../lib/api';

interface HeroBannerProps {
  personas: Persona[];
  activePersona: Persona;
  onSelectPersona: (personaId: string) => void;
  collapsed: boolean;
  playbackRate: PlaybackRate;
  onChangeRate: (rate: PlaybackRate) => void;
}

const RATES: PlaybackRate[] = [0.8, 1.0, 1.2];

export function HeroBanner({
  personas,
  activePersona,
  onSelectPersona,
  collapsed,
  playbackRate,
  onChangeRate,
}: HeroBannerProps) {
  return (
    <div className="shrink-0 px-3 pt-2 pb-1 transition-all duration-300 ease-out">
      {!collapsed ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden shadow-sm bg-slate-200 transition-all duration-300">
          <img
            src={activePersona.banner_url}
            alt={`${activePersona.name} Spanish tutor`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />

          {/* Persona switcher overlay (top-left) */}
          {personas.length > 1 && (
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1 p-1 rounded-full bg-slate-950/45 backdrop-blur-md">
              {personas.map((persona) => {
                const isSelected = persona.id === activePersona.id;
                return (
                  <button
                    key={persona.id}
                    type="button"
                    onClick={() => onSelectPersona(persona.id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-white text-violet-700 shadow-xs'
                        : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {persona.name}
                  </button>
                );
              })}
            </div>
          )}

          {/* Speed pill overlay (top-right) */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-0.5 p-1 rounded-full bg-slate-950/45 backdrop-blur-md">
            {RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeRate(rate)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                  playbackRate === rate
                    ? 'bg-violet-600 text-white'
                    : 'text-white/80 hover:text-white'
                }`}
              >
                {rate.toFixed(1)}x
              </button>
            ))}
          </div>

          {/* Bottom tutor caption */}
          <div className="absolute bottom-2.5 left-3 right-3 flex items-end justify-between text-white">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold leading-tight">{activePersona.name}</h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-500/25 border border-emerald-400/40 text-emerald-100 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  Online · {activePersona.region}
                </span>
              </div>
              {activePersona.desc && (
                <p className="text-xs text-white/85 mt-0.5 line-clamp-1">{activePersona.desc}</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="h-12 px-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between gap-2 transition-all duration-300">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src={activePersona.avatar_url}
              alt={activePersona.name}
              className="w-8 h-8 rounded-full object-cover ring-2 ring-violet-100 dark:ring-violet-900/60 shrink-0"
            />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activePersona.name}
              </span>
              <span className="text-xs font-medium text-slate-400">•</span>
              <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 bg-violet-100 dark:bg-violet-900/60 px-1.5 py-0.5 rounded-md">
                {activePersona.region}
              </span>
            </div>
          </div>

          {/* Playback speed selector */}
          <div
            className="flex items-center gap-0.5 p-0.5 bg-slate-200/70 dark:bg-slate-900/80 rounded-xl shrink-0"
            role="group"
            aria-label="Speech speed"
          >
            {RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => onChangeRate(rate)}
                className={`px-2 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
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
      )}
    </div>
  );
}
