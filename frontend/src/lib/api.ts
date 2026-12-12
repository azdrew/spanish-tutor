export type PlaybackRate = 0.8 | 1.0 | 1.2;
export type FeedbackRigor = 'Balanced' | 'Soft' | 'Strict';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Persona {
  id: string;
  name: string;
  gender?: string;
  voice: string;
  region: string;
  desc?: string;
  avatar_url: string;
  banner_url: string;
}

export interface StarterCard {
  id: string;
  spanish: string;
  english: string;
  box: number;
}

export interface StarterDeck {
  id: string;
  name: string;
  cards: StarterCard[];
}

export interface AppConfigResponse {
  personas: Persona[];
  starter_decks: StarterDeck[];
}

export interface SavedWord {
  id: string;
  spanish: string;
  english: string;
}

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ChatResponse {
  transcript: string;
  reply: string;
  translation: string;
  saved_words: SavedWord[];
}

export interface Flashcard {
  id: string;
  spanish: string;
  english: string;
  box: number;
  last_reviewed?: string | null;
  next_review_at?: string | null;
  image_url?: string;
  example?: string;
}

export interface FlashcardsResponse {
  due_cards: Flashcard[];
  due_count: number;
  total_count: number;
  firestore_connected: boolean;
}

const RAW_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
export const API_BASE_URL = RAW_BASE.replace(/\/+$/, '');

export async function fetchConfig(): Promise<AppConfigResponse> {
  const res = await fetch(`${API_BASE_URL}/api/config`);
  if (!res.ok) {
    throw new Error(`Failed to load config (${res.status})`);
  }
  return res.json();
}

export async function fetchFlashcards(): Promise<FlashcardsResponse> {
  const res = await fetch(`${API_BASE_URL}/api/flashcards`);
  if (!res.ok) {
    throw new Error(`Failed to load flashcards (${res.status})`);
  }
  return res.json();
}

export async function sendChatTurn(params: {
  personaId: string;
  history: ChatHistoryTurn[];
  audioBlob?: Blob;
  text?: string;
  feedbackRigor?: FeedbackRigor;
}): Promise<ChatResponse> {
  const form = new FormData();
  form.append('persona_id', params.personaId);
  form.append('history', JSON.stringify(params.history));
  if (params.feedbackRigor) {
    form.append('feedback_rigor', params.feedbackRigor);
  }

  if (params.audioBlob) {
    const ext = params.audioBlob.type.includes('mp4') ? 'm4a' : 'webm';
    form.append('audio', params.audioBlob, `recording.${ext}`);
  } else if (params.text) {
    form.append('text', params.text);
  }

  const res = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(detail || `Chat request failed (${res.status})`);
  }
  return res.json();
}

export async function fetchTtsAudio(params: {
  text: string;
  voice: string;
  rate: PlaybackRate;
}): Promise<Blob> {
  const res = await fetch(`${API_BASE_URL}/api/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  if (!res.ok) {
    throw new Error(`TTS request failed (${res.status})`);
  }
  return res.blob();
}

export async function reviewFlashcard(
  wordId: string,
  result: 'again' | 'good'
): Promise<Flashcard> {
  const res = await fetch(
    `${API_BASE_URL}/api/flashcards/${encodeURIComponent(wordId)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to update flashcard (${res.status})`);
  }
  return res.json();
}
