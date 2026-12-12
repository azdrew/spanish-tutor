import { useEffect, useRef } from 'react';
import { MessageBubble, type ChatMessage } from './MessageBubble';

interface ChatFeedProps {
  messages: ChatMessage[];
  isSending: boolean;
  playingMessageId: string | null;
  loadingAudioId: string | null;
  onReplayAudio: (message: ChatMessage) => void;
}

export function ChatFeed({
  messages,
  isSending,
  playingMessageId,
  loadingAudioId,
  onReplayAudio,
}: ChatFeedProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  return (
    <main className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
      {messages.map((msg) => (
        <MessageBubble
          key={msg.id}
          message={msg}
          isPlayingAudio={playingMessageId === msg.id}
          isLoadingAudio={loadingAudioId === msg.id}
          onReplayAudio={onReplayAudio}
        />
      ))}

      {isSending && (
        <div className="flex justify-start" aria-live="polite" aria-label="Tutor is responding">
          <div className="rounded-[20px] rounded-bl-[4px] bg-slate-100 dark:bg-slate-800 px-4 py-3 inline-flex items-center gap-1.5">
            <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
            <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
            <span className="typing-dot w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500 inline-block" />
          </div>
        </div>
      )}

      <div ref={bottomRef} className="h-1" />
    </main>
  );
}
