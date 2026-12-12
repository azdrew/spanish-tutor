import { Layers, MessageCircle, Settings } from 'lucide-react';

export type ActiveTab = 'conversation' | 'flashcards';

interface TopNavProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  dueCount: number;
  onOpenSettings: () => void;
}

export function TopNav({
  activeTab,
  onChangeTab,
  dueCount,
  onOpenSettings,
}: TopNavProps) {
  return (
    <header className="shrink-0 px-3 pt-2.5 pb-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
      <div
        role="tablist"
        aria-label="Main navigation"
        className="flex-1 grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'conversation'}
          onClick={() => onChangeTab('conversation')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer ${
            activeTab === 'conversation'
              ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          <span>Conversation</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'flashcards'}
          onClick={() => onChangeTab('flashcards')}
          className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-sm font-semibold transition-all duration-150 cursor-pointer ${
            activeTab === 'flashcards'
              ? 'bg-white dark:bg-slate-700 text-violet-700 dark:text-violet-300 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Flashcards</span>
          {dueCount > 0 && (
            <span
              className={`ml-0.5 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-xs font-bold transition-colors ${
                activeTab === 'flashcards'
                  ? 'bg-violet-600 text-white'
                  : 'bg-violet-100 dark:bg-violet-900/60 text-violet-700 dark:text-violet-300'
              }`}
            >
              {dueCount}
            </span>
          )}
        </button>
      </div>

      <button
        type="button"
        onClick={onOpenSettings}
        aria-label="Open settings"
        title="Settings"
        className="w-10 h-10 shrink-0 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <Settings className="w-[18px] h-[18px]" />
      </button>
    </header>
  );
}
