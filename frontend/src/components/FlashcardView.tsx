import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import {
  fetchTtsAudio,
  type Flashcard,
  type PlaybackRate,
  type StarterDeck,
} from '../lib/api';
import { LeitnerCard } from './LeitnerCard';

interface FlashcardViewProps {
  dueCards: Flashcard[];
  starterDecks: StarterDeck[];
  isLoading: boolean;
  onReviewDueCard: (wordId: string, result: 'again' | 'good') => void;
  onRefreshDue: () => void;
  voice: string;
  playbackRate: PlaybackRate;
}

const DUE_DECK_ID = 'due-today';

export function FlashcardView({
  dueCards,
  starterDecks,
  isLoading,
  onReviewDueCard,
  onRefreshDue,
  voice,
  playbackRate,
}: FlashcardViewProps) {
  const [selectedDeckId, setSelectedDeckId] = useState<string>(DUE_DECK_ID);
  const [flipped, setFlipped] = useState(false);

  // Local session queue for starter decks (Due Today is driven by live dueCards)
  const [starterQueue, setStarterQueue] = useState<Flashcard[]>([]);
  const [sessionInitialTotal, setSessionInitialTotal] = useState<number>(0);
  const [sessionReviewed, setSessionReviewed] = useState<number>(0);

  // Inline card audio state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const isDueDeck = selectedDeckId === DUE_DECK_ID;

  const selectedStarterDeck = useMemo(
    () => starterDecks.find((d) => d.id === selectedDeckId) ?? null,
    [starterDecks, selectedDeckId]
  );

  // Reset session when switching decks
  const handleSelectDeck = (deckId: string) => {
    setSelectedDeckId(deckId);
    setFlipped(false);
    setSessionReviewed(0);
    if (deckId === DUE_DECK_ID) {
      setSessionInitialTotal(dueCards.length);
    } else {
      const deck = starterDecks.find((d) => d.id === deckId);
      const cards: Flashcard[] = (deck?.cards ?? []).map((c) => ({
        id: c.id,
        spanish: c.spanish,
        english: c.english,
        box: c.box || 1,
      }));
      setStarterQueue(cards);
      setSessionInitialTotal(cards.length);
    }
  };

  // Keep Due Today initial session total aligned when cards first load
  useEffect(() => {
    if (isDueDeck && sessionReviewed === 0) {
      setSessionInitialTotal(dueCards.length);
    }
  }, [isDueDeck, dueCards.length, sessionReviewed]);

  // Clean up audio object URLs on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      audioElRef.current?.pause();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const activeQueue = isDueDeck ? dueCards : starterQueue;
  const currentCard = activeQueue[0] ?? null;

  const totalForProgress = Math.max(
    sessionInitialTotal,
    sessionReviewed + activeQueue.length
  );
  const progressPct =
    totalForProgress > 0
      ? Math.min(100, Math.round((sessionReviewed / totalForProgress) * 100))
      : 100;

  const playCardAudio = useCallback(async () => {
    if (!currentCard) return;
    const cacheKey = `${currentCard.spanish}:${voice}:${playbackRate}`;

    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }

    if (isPlayingAudio) {
      setIsPlayingAudio(false);
      return;
    }

    try {
      let url = audioCacheRef.current.get(cacheKey);
      if (!url) {
        setIsLoadingAudio(true);
        const blob = await fetchTtsAudio({
          text: currentCard.spanish,
          voice,
          rate: playbackRate,
        });
        url = URL.createObjectURL(blob);
        audioCacheRef.current.set(cacheKey, url);
      }

      const audio = new Audio(url);
      audioElRef.current = audio;
      setIsLoadingAudio(false);
      setIsPlayingAudio(true);

      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => setIsPlayingAudio(false);
      await audio.play();
    } catch (err) {
      console.warn('Flashcard TTS error:', err);
      setIsLoadingAudio(false);
      setIsPlayingAudio(false);
    }
  }, [currentCard, voice, playbackRate, isPlayingAudio]);

  const handleGrade = (result: 'again' | 'good') => {
    if (!currentCard) return;

    if (audioElRef.current) {
      audioElRef.current.pause();
      setIsPlayingAudio(false);
    }

    setFlipped(false);

    if (isDueDeck) {
      if (result === 'good') {
        setSessionReviewed((n) => n + 1);
      }
      onReviewDueCard(currentCard.id, result);
    } else {
      setStarterQueue((prev) => {
        const [first, ...rest] = prev;
        if (!first) return prev;
        if (result === 'again') {
          return [...rest, { ...first, box: 1 }];
        }
        return rest;
      });
      if (result === 'good') {
        setSessionReviewed((n) => n + 1);
      }
    }
  };

  const nextBoxPreview = currentCard ? Math.min(5, (currentCard.box || 1) + 1) : 2;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Horizontally scrollable deck selector pills */}
      <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-slate-100 dark:border-slate-800 space-y-2">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            onClick={() => handleSelectDeck(DUE_DECK_ID)}
            className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
              isDueDeck
                ? 'bg-[#7026ED] text-white shadow-sm shadow-violet-600/25'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span>Due Today</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[11px] font-bold ${
                isDueDeck
                  ? 'bg-white/20 text-white'
                  : 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
              }`}
            >
              {dueCards.length}
            </span>
          </button>

          {starterDecks.map((deck) => {
            const active = selectedDeckId === deck.id;
            return (
              <button
                key={deck.id}
                type="button"
                onClick={() => handleSelectDeck(deck.id)}
                className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#7026ED] text-white shadow-sm shadow-violet-600/25'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {deck.name} ({deck.cards.length})
              </button>
            );
          })}
        </div>

        {/* Thin review progress bar */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#7026ED] rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
            {sessionReviewed}/{totalForProgress}
          </span>
        </div>
      </div>

      {/* Main card stage */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-4 overflow-y-auto">
        {isLoading && isDueDeck && dueCards.length === 0 ? (
          <div className="text-center space-y-2 text-slate-500 dark:text-slate-400">
            <RefreshCw className="w-7 h-7 animate-spin mx-auto text-violet-600" />
            <p className="text-sm font-medium">Loading your flashcards...</p>
          </div>
        ) : currentCard ? (
          <LeitnerCard
            key={currentCard.id}
            card={currentCard}
            flipped={flipped}
            onFlip={() => setFlipped((prev) => !prev)}
            onPlayAudio={() => void playCardAudio()}
            isPlayingAudio={isPlayingAudio}
            isLoadingAudio={isLoadingAudio}
          />
        ) : (
          <div className="text-center max-w-xs space-y-3">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {isDueDeck ? 'All caught up!' : `${selectedStarterDeck?.name ?? 'Deck'} complete!`}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {isDueDeck
                ? 'No more words are due right now. Practice a starter deck or chat with your tutor to save new vocabulary.'
                : 'Great job reviewing this starter deck.'}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2">
              {isDueDeck ? (
                <button
                  type="button"
                  onClick={onRefreshDue}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Due</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectDeck(selectedDeckId)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7026ED] hover:bg-[#5B1BD0] text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Practice Again</span>
                </button>
              )}

              {isDueDeck && starterDecks.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleSelectDeck(starterDecks[0].id)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#7026ED] hover:bg-[#5B1BD0] text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Try {starterDecks[0].name}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom review controls */}
      {currentCard && (
        <footer className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          {!flipped ? (
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="w-full h-12 rounded-2xl bg-[#7026ED] hover:bg-[#5B1BD0] active:scale-[0.99] text-white font-semibold text-sm shadow-md shadow-violet-600/25 transition-all cursor-pointer"
            >
              Show Answer
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleGrade('again')}
                className="h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 dark:hover:bg-rose-950/80 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 font-semibold text-sm transition-all active:scale-[0.98] cursor-pointer"
              >
                Again <span className="text-xs opacity-75">(Box 1)</span>
              </button>
              <button
                type="button"
                onClick={() => handleGrade('good')}
                className="h-12 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm shadow-md shadow-emerald-600/20 transition-all active:scale-[0.98] cursor-pointer"
              >
                Good <span className="text-xs opacity-90">(Box {nextBoxPreview})</span>
              </button>
            </div>
          )}
        </footer>
      )}
    </div>
  );
}
