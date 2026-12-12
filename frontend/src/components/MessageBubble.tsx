import { useState } from 'react';
import { BookmarkCheck, Loader2, Play, Volume2 } from 'lucide-react';
import type { SavedWord } from '../lib/api';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  translation?: string;
  savedWords?: SavedWord[];
}

interface MessageBubbleProps {
  message: ChatMessage;
  isPlayingAudio: boolean;
  isLoadingAudio: boolean;
  onReplayAudio: (message: ChatMessage) => void;
}

export function MessageBubble({
  message,
  isPlayingAudio,
  isLoadingAudio,
  onReplayAudio,
}: MessageBubbleProps) {
  const [showTranslation, setShowTranslation] = useState(false);

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] rounded-[20px] rounded-br-[4px] bg-[#7026ED] text-white px-4 py-2.5 text-[15px] leading-snug font-medium shadow-sm shadow-violet-600/20 break-words">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[86%] rounded-[20px] rounded-bl-[4px] bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 px-4 py-2.5 shadow-2xs break-words">
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap">{message.text}</p>

        {/* Inline action bar: Audio replay + Translate toggle */}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onReplayAudio(message)}
            disabled={isLoadingAudio}
            aria-label="Play tutor voice"
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              isPlayingAudio
                ? 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/80 dark:hover:bg-slate-700 hover:text-violet-700 dark:hover:text-violet-300'
            }`}
          >
            {isLoadingAudio ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : isPlayingAudio ? (
              <Volume2 className="w-3.5 h-3.5" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isPlayingAudio ? 'Playing' : 'Listen'}</span>
          </button>

          {message.translation && (
            <button
              type="button"
              onClick={() => setShowTranslation((prev) => !prev)}
              aria-expanded={showTranslation}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold text-violet-700 dark:text-violet-300 hover:bg-violet-100/80 dark:hover:bg-violet-900/50 transition-colors cursor-pointer"
            >
              <span className="font-bold tracking-tight">文A</span>
              <span>{showTranslation ? 'Hide' : 'Translate'}</span>
            </button>
          )}
        </div>

        {/* Collapsible English translation */}
        {showTranslation && message.translation && (
          <div className="mt-2 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 border-l-2 border-violet-600 dark:border-violet-400 text-[13.5px] leading-snug text-violet-950 dark:text-violet-200 italic">
            {message.translation}
          </div>
        )}

        {/* Saved vocabulary pills */}
        {message.savedWords && message.savedWords.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.savedWords.map((word) => (
              <span
                key={word.id}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/70 text-[11px] font-medium text-emerald-800 dark:text-emerald-300"
              >
                <BookmarkCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Saved: &ldquo;{word.spanish}&rdquo;
                  {word.english ? ` (${word.english})` : ''}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
