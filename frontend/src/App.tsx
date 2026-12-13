import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChatFeed } from './components/ChatFeed';
import { FlashcardView } from './components/FlashcardView';
import { HeroBanner } from './components/HeroBanner';
import type { ChatMessage } from './components/MessageBubble';
import { SettingsDrawer } from './components/SettingsDrawer';
import { TopNav, type ActiveTab } from './components/TopNav';
import { VoiceDock } from './components/VoiceDock';
import {
  fetchConfig,
  fetchFlashcards,
  fetchTtsAudio,
  reviewFlashcard,
  sendChatTurn,
  type FeedbackRigor,
  type Flashcard,
  type Persona,
  type PlaybackRate,
  type StarterDeck,
  type ThemeMode,
} from './lib/api';

const DEFAULT_PERSONAS: Persona[] = [
  {
    id: 'gabby',
    name: 'Gabby',
    gender: 'female',
    voice: 'es-MX-DaliaNeural',
    region: 'MX',
    desc: 'Warm & encouraging Latin American Spanish practice.',
    avatar_url: '/assets/gabby.jpg',
    banner_url: '/assets/gabby-banner.jpg',
  },
  {
    id: 'mateo',
    name: 'Mateo',
    gender: 'male',
    voice: 'es-MX-JorgeNeural',
    region: 'MX',
    desc: 'Practical, real-world conversational practice.',
    avatar_url: '/assets/mateo.jpg',
    banner_url: '/assets/mateo-banner.jpg',
  },
];

function createGreeting(personaName: string): ChatMessage {
  return {
    id: `greeting-${personaName.toLowerCase()}`,
    role: 'assistant',
    text: `¡Hola! Soy ${personaName}. ¿Cómo estás hoy? ¿De qué te gustaría hablar o practicar?`,
    translation: `Hello! I am ${personaName}. How are you today? What would you like to talk about or practice?`,
  };
}

function loadStoredTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem('spanish-tutor-theme');
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'system';
}

function loadStoredAutoplay(): boolean {
  try {
    const saved = localStorage.getItem('spanish-tutor-autoplay');
    if (saved === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  return true;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('conversation');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [theme, setTheme] = useState<ThemeMode>(loadStoredTheme);
  const [personas, setPersonas] = useState<Persona[]>(DEFAULT_PERSONAS);
  const [starterDecks, setStarterDecks] = useState<StarterDeck[]>([]);
  const [activePersonaId, setActivePersonaId] = useState<string>('gabby');
  const [feedbackRigor, setFeedbackRigor] = useState<FeedbackRigor>('Balanced');
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>(1.0);
  const [autoplayVoice, setAutoplayVoice] = useState<boolean>(loadStoredAutoplay);

  const [messages, setMessages] = useState<ChatMessage[]>(() => [createGreeting('Gabby')]);
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [dueCards, setDueCards] = useState<Flashcard[]>([]);
  const [flashcardsLoading, setFlashcardsLoading] = useState<boolean>(true);
  const [apiConnected, setApiConnected] = useState<boolean>(false);
  const [firestoreConnected, setFirestoreConnected] = useState<boolean>(false);

  const dueCount = dueCards.length;

  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const [loadingAudioId, setLoadingAudioId] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef<Map<string, string>>(new Map());

  const activePersona = useMemo(
    () => personas.find((p) => p.id === activePersonaId) ?? personas[0] ?? DEFAULT_PERSONAS[0],
    [personas, activePersonaId]
  );

  const userTurnCount = useMemo(
    () => messages.filter((m) => m.role === 'user').length,
    [messages]
  );

  // Sync dark/light/system theme with <html class="dark"> & localStorage
  useEffect(() => {
    try {
      localStorage.setItem('spanish-tutor-theme', theme);
    } catch {
      // Ignore storage errors
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const shouldBeDark = theme === 'dark' || (theme === 'system' && mediaQuery.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) {
        metaTheme.setAttribute('content', shouldBeDark ? '#0F172A' : '#7026ED');
      }
    };

    applyTheme();
    if (theme === 'system') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
  }, [theme]);

  const handleToggleAutoplay = (enabled: boolean) => {
    setAutoplayVoice(enabled);
    try {
      localStorage.setItem('spanish-tutor-autoplay', String(enabled));
    } catch {
      // Ignore storage errors
    }
  };

  const refreshFlashcards = useCallback(async () => {
    setFlashcardsLoading(true);
    try {
      const data = await fetchFlashcards();
      setDueCards(data.due_cards ?? []);
      setFirestoreConnected(Boolean(data.firestore_connected));
    } catch (err) {
      console.warn('Could not load /api/flashcards:', err);
    } finally {
      setFlashcardsLoading(false);
    }
  }, []);

  // Load config & live due flashcards on mount
  useEffect(() => {
    let cancelled = false;

    fetchConfig()
      .then((cfg) => {
        if (cancelled) return;
        setApiConnected(true);
        if (cfg.personas?.length) {
          setPersonas(cfg.personas);
        }
        if (cfg.starter_decks?.length) {
          setStarterDecks(cfg.starter_decks);
        }
      })
      .catch((err) => {
        console.warn('Could not load /api/config, using fallback defaults:', err);
      });

    void refreshFlashcards();

    return () => {
      cancelled = true;
    };
  }, [refreshFlashcards]);

  // Clean up object URLs on unmount
  useEffect(() => {
    const cache = audioCacheRef.current;
    return () => {
      audioElRef.current?.pause();
      cache.forEach((url) => URL.revokeObjectURL(url));
      cache.clear();
    };
  }, []);

  const playMessageAudio = useCallback(
    async (message: ChatMessage, rateOverride?: PlaybackRate) => {
      const rate = rateOverride ?? playbackRate;
      const cacheKey = `${message.id}:${activePersona.voice}:${rate}`;

      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }

      if (playingMessageId === message.id) {
        setPlayingMessageId(null);
        return;
      }

      try {
        let objectUrl = audioCacheRef.current.get(cacheKey);
        if (!objectUrl) {
          setLoadingAudioId(message.id);
          const blob = await fetchTtsAudio({
            text: message.text,
            voice: activePersona.voice,
            rate,
          });
          objectUrl = URL.createObjectURL(blob);
          audioCacheRef.current.set(cacheKey, objectUrl);
        }

        const audio = new Audio(objectUrl);
        audioElRef.current = audio;
        setLoadingAudioId(null);
        setPlayingMessageId(message.id);

        audio.onended = () => {
          setPlayingMessageId((current) => (current === message.id ? null : current));
        };
        audio.onerror = () => {
          setPlayingMessageId((current) => (current === message.id ? null : current));
        };

        await audio.play();
      } catch (err) {
        console.warn('Audio playback error:', err);
        setLoadingAudioId(null);
        setPlayingMessageId(null);
      }
    },
    [activePersona.voice, playbackRate, playingMessageId]
  );

  const handleSelectPersona = (personaId: string) => {
    if (personaId === activePersonaId) return;
    setActivePersonaId(personaId);
    const nextPersona = personas.find((p) => p.id === personaId);
    if (nextPersona && userTurnCount === 0) {
      setMessages([createGreeting(nextPersona.name)]);
    }
  };

  const handleSendTurn = async (input: { audioBlob?: Blob; text?: string }) => {
    setErrorBanner(null);
    setIsSending(true);

    const tempUserId = `user-${Date.now()}`;
    const optimisticUserMsg: ChatMessage = {
      id: tempUserId,
      role: 'user',
      text: input.text ? input.text : 'Transcribing audio...',
    };

    const historyPayload = messages.slice(-6).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    setMessages((prev) => [...prev, optimisticUserMsg]);

    try {
      const response = await sendChatTurn({
        personaId: activePersona.id,
        history: historyPayload,
        audioBlob: input.audioBlob,
        text: input.text,
        feedbackRigor,
      });

      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: response.reply,
        translation: response.translation,
        savedWords: response.saved_words,
      };

      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === tempUserId ? { ...m, text: response.transcript || m.text } : m
        ),
        assistantMsg,
      ]);

      if (response.saved_words && response.saved_words.length > 0) {
        setDueCards((prev) => {
          const existingIds = new Set(prev.map((c) => c.id));
          const additions: Flashcard[] = response.saved_words
            .filter((w) => !existingIds.has(w.id))
            .map((w) => ({
              id: w.id,
              spanish: w.spanish,
              english: w.english,
              box: 1,
            }));
          return [...additions, ...prev];
        });
      }

      if (autoplayVoice) {
        void playMessageAudio(assistantMsg);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to reach tutor server.';
      setErrorBanner(msg);
      setMessages((prev) => prev.filter((m) => m.id !== tempUserId));
    } finally {
      setIsSending(false);
    }
  };

  const handleReviewDueCard = useCallback(
    (wordId: string, result: 'again' | 'good') => {
      // Optimistically update the local due queue immediately
      setDueCards((prev) => {
        const idx = prev.findIndex((c) => c.id === wordId);
        if (idx === -1) return prev;
        const target = prev[idx];
        const remaining = [...prev.slice(0, idx), ...prev.slice(idx + 1)];
        if (result === 'again') {
          return [...remaining, { ...target, box: 1 }];
        }
        return remaining;
      });

      // Persist Leitner box & next_review_at to Firestore in the background
      reviewFlashcard(wordId, result).catch((err) => {
        console.error('Failed to persist flashcard review:', err);
        void refreshFlashcards();
      });
    },
    [refreshFlashcards]
  );

  return (
    <div className="h-[100dvh] w-full max-w-md mx-auto flex flex-col overflow-hidden bg-white dark:bg-slate-900 sm:shadow-xl sm:border-x sm:border-slate-200/70 dark:sm:border-slate-800 transition-colors">
      <TopNav
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        dueCount={dueCount}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {activeTab === 'conversation' ? (
        <>
          <HeroBanner
            personas={personas}
            activePersona={activePersona}
            onSelectPersona={handleSelectPersona}
            collapsed={userTurnCount >= 2}
            playbackRate={playbackRate}
            onChangeRate={setPlaybackRate}
          />

          {errorBanner && (
            <div className="mx-3 mt-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2 shrink-0">
              <span className="truncate">{errorBanner}</span>
              <button
                type="button"
                onClick={() => setErrorBanner(null)}
                className="font-semibold underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          <ChatFeed
            messages={messages}
            isSending={isSending}
            playingMessageId={playingMessageId}
            loadingAudioId={loadingAudioId}
            onReplayAudio={(msg) => void playMessageAudio(msg)}
          />

          <VoiceDock
            disabled={isSending}
            onSendAudio={(blob) => void handleSendTurn({ audioBlob: blob })}
            onSendText={(text) => void handleSendTurn({ text })}
          />
        </>
      ) : (
        <FlashcardView
          dueCards={dueCards}
          starterDecks={starterDecks}
          isLoading={flashcardsLoading}
          onReviewDueCard={handleReviewDueCard}
          onRefreshDue={() => void refreshFlashcards()}
          voice={activePersona.voice}
          playbackRate={playbackRate}
        />
      )}

      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        theme={theme}
        onChangeTheme={setTheme}
        personas={personas}
        activePersona={activePersona}
        onSelectPersona={handleSelectPersona}
        feedbackRigor={feedbackRigor}
        onChangeRigor={setFeedbackRigor}
        playbackRate={playbackRate}
        onChangeRate={setPlaybackRate}
        autoplayVoice={autoplayVoice}
        onToggleAutoplay={handleToggleAutoplay}
        apiConnected={apiConnected}
        firestoreConnected={firestoreConnected}
      />
    </div>
  );
}
