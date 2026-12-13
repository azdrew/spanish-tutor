import { Loader2, RotateCw, Volume2 } from 'lucide-react';
import type { Flashcard } from '../lib/api';

interface LeitnerCardProps {
  card: Flashcard;
  flipped: boolean;
  onFlip: () => void;
  onPlayAudio: () => void;
  isPlayingAudio: boolean;
  isLoadingAudio: boolean;
}

const BOX_BADGE_STYLES: Record<number, string> = {
  1: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  2: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  3: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  4: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  5: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
};

export function LeitnerCard({
  card,
  flipped,
  onFlip,
  onPlayAudio,
  isPlayingAudio,
  isLoadingAudio,
}: LeitnerCardProps) {
  const boxNum = Math.min(5, Math.max(1, card.box || 1));
  const badgeStyle = BOX_BADGE_STYLES[boxNum] ?? BOX_BADGE_STYLES[1];

  const handleAudioClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onPlayAudio();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onFlip();
    }
  };

  const renderAudioButton = () => (
    <button
      type="button"
      onClick={handleAudioClick}
      disabled={isLoadingAudio}
      aria-label={`Listen to ${card.spanish}`}
      title="Play pronunciation"
      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
        isPlayingAudio
          ? 'bg-violet-600 text-white shadow-sm'
          : 'bg-slate-100 dark:bg-slate-700/80 text-slate-700 dark:text-slate-200 hover:bg-violet-100 dark:hover:bg-violet-900/60 hover:text-violet-700 dark:hover:text-violet-300'
      }`}
    >
      {isLoadingAudio ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : (
        <Volume2 className="w-4 h-4" />
      )}
    </button>
  );

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onFlip}
      onKeyDown={handleKeyDown}
      aria-pressed={flipped}
      aria-label={flipped ? 'Flashcard back — tap to flip to Spanish' : 'Flashcard front — tap to flip to English'}
      className="perspective-1000 w-full max-w-sm h-72 sm:h-80 cursor-pointer select-none focus:outline-none group"
    >
      <div
        className={`relative w-full h-full transform-style-3d transition-transform duration-500 ease-out ${
          flipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT (Spanish) */}
        <div className="absolute inset-0 backface-hidden rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-lg shadow-slate-900/5 dark:shadow-black/30 p-5 flex flex-col justify-between group-focus-visible:ring-2 group-focus-visible:ring-violet-500">
          <div className="flex items-center justify-between">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badgeStyle}`}>
              Box {boxNum}
            </span>
            {renderAudioButton()}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center px-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-2">
              Spanish
            </span>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white break-words">
              {card.spanish}
            </p>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
            <RotateCw className="w-3.5 h-3.5" />
            <span>Tap to flip</span>
          </div>
        </div>

        {/* BACK (English + Example) */}
        <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-gradient-to-br from-violet-50 via-white to-white dark:from-violet-950/60 dark:via-slate-800 dark:to-slate-800 border border-violet-200/80 dark:border-violet-800/60 shadow-lg shadow-violet-900/10 dark:shadow-black/30 p-5 flex flex-col justify-between group-focus-visible:ring-2 group-focus-visible:ring-violet-500">
          <div className="flex items-center justify-between">
            <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${badgeStyle}`}>
              Box {boxNum}
            </span>
            {renderAudioButton()}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center px-2 gap-3">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-violet-500 dark:text-violet-400">
              English
            </span>
            <p className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white break-words">
              {card.english || 'No translation saved'}
            </p>
            {card.example && (
              <p className="text-xs sm:text-sm italic text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/50 px-3 py-2 rounded-xl border border-slate-200/70 dark:border-slate-700/70 max-w-full">
                &ldquo;{card.example}&rdquo;
              </p>
            )}
          </div>

          <div className="text-center text-xs font-semibold text-violet-700/80 dark:text-violet-300/80 truncate">
            {card.spanish}
          </div>
        </div>
      </div>
    </div>
  );
}
