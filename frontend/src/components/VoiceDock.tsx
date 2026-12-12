import { useEffect, useRef, useState } from 'react';
import { Mic, Pencil, Send, Square, X } from 'lucide-react';

interface VoiceDockProps {
  disabled: boolean;
  onSendAudio: (blob: Blob) => void;
  onSendText: (text: string) => void;
}

function getPreferredAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

export function VoiceDock({ disabled, onSendAudio, onSendText }: VoiceDockProps) {
  const [textMode, setTextMode] = useState(false);
  const [draft, setDraft] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (textMode) {
      inputRef.current?.focus();
    }
  }, [textMode]);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    setMicError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicError('Microphone not supported in this browser. Use text input instead.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeType = getPreferredAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blobType = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: blobType });
        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (blob.size > 200) {
          onSendAudio(blob);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError('Microphone permission denied. Allow mic access or tap ✎ to type.');
    }
  };

  const handleToggleMic = () => {
    if (disabled) return;
    if (isRecording) {
      stopRecording();
    } else {
      void startRecording();
    }
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || disabled) return;
    onSendText(trimmed);
    setDraft('');
    setTextMode(false);
  };

  return (
    <footer className="shrink-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {micError && (
        <p className="mb-2 text-center text-xs text-rose-600 dark:text-rose-400 font-medium">{micError}</p>
      )}

      {!textMode ? (
        <div className="relative flex items-center justify-center h-16">
          {/* Centered circular push-to-talk button */}
          <button
            type="button"
            onClick={handleToggleMic}
            disabled={disabled}
            aria-label={isRecording ? 'Stop recording' : 'Tap to speak'}
            className={`relative w-16 h-16 rounded-full flex items-center justify-center text-white shadow-lg transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
              isRecording
                ? 'bg-rose-600 shadow-rose-500/40 scale-105'
                : 'bg-[#7026ED] hover:bg-[#5B1BD0] active:scale-95 shadow-violet-600/35'
            }`}
          >
            {isRecording && (
              <span className="absolute inset-0 rounded-full ring-4 ring-rose-400/70 animate-ping" />
            )}
            {isRecording ? (
              <Square className="w-6 h-6 fill-current relative z-10" />
            ) : (
              <Mic className="w-7 h-7 relative z-10" />
            )}
          </button>

          {/* Subtle pencil icon on the right to switch to text mode */}
          <button
            type="button"
            onClick={() => {
              if (isRecording) stopRecording();
              setTextMode(true);
            }}
            disabled={disabled}
            aria-label="Switch to text input"
            title="Type a message"
            className="absolute right-1 w-11 h-11 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
          >
            <Pencil className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmitText} className="flex items-center gap-2 h-16">
          <button
            type="button"
            onClick={() => setTextMode(false)}
            aria-label="Back to voice mode"
            className="w-10 h-10 shrink-0 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Type a message in Spanish..."
            disabled={disabled}
            className="flex-1 h-11 px-4 rounded-full bg-slate-100 dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          <button
            type="submit"
            disabled={disabled || !draft.trim()}
            aria-label="Send message"
            className="w-10 h-10 shrink-0 rounded-full bg-[#7026ED] hover:bg-[#5B1BD0] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}
    </footer>
  );
}
