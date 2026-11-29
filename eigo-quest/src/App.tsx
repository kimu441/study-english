import { useMemo, useState } from 'react';
import { BarChart3, CalendarDays, GalleryVerticalEnd, NotebookText, RotateCcw } from 'lucide-react';
import Header from './components/Header';
import TrackHome from './components/TrackHome';
import ReviewList from './components/ReviewList';
import Session from './components/session/Session';
import Dashboard from './components/Dashboard';
import PlanView from './components/plan/PlanView';
import AddedWordsView from './components/AddedWordsView';
import Segmented from './components/ui/Segmented';
import { getStages } from './data/decks';
import type { Card, ComposeMode, Deck, WordMode } from './types';
import { useStore } from './lib/store';
import { todayStr } from './lib/srs';
import { dayStats, getStreak } from './lib/stats';
import { pickSessionCards, type SessionItem, type SessionMode } from './lib/session';
import { computePlan } from './lib/plan';
import { usePref } from './lib/usePref';

type Tab = 'today' | 'added' | 'review' | 'plan' | 'dashboard';

const TABS = [
  ['today', 'きょう', NotebookText],
  ['added', '単語カード', GalleryVerticalEnd],
  ['review', '復習', RotateCcw],
  ['plan', '計画', CalendarDays],
  ['dashboard', '記録', BarChart3],
] as const;

const COMPOSE_MODE_KEY = 'eigo-quest:compose-mode';
const parseComposeMode = (v: string | null): ComposeMode => (v === 'type' ? 'type' : 'oral');
const WORD_MODE_KEY = 'eigo-quest:word-mode';
const parseWordMode = (v: string | null): WordMode => (v === 'listen' ? 'listen' : 'read');

const DECK_KEY = 'eigo-quest:deck';
const parseDeck = (v: string | null): Deck => (v === 'composition' ? 'composition' : 'word');
const DECK_OPTIONS = [
  { id: 'word' as const, label: '単語' },
  { id: 'composition' as const, label: '瞬間英作文' },
];

export default function App() {
  const { cards, logs, plan, customWords, answerCard, removeFromReview, setPlan, saveCustomWords, reset, loadDemo } = useStore();
  const [tab, setTabState] = useState<Tab>('today');
  const setTab = (t: Tab) => {
    setTabState(t);
    window.scrollTo(0, 0);
  };
  const [deck, setDeck] = usePref(DECK_KEY, parseDeck);
  const [composeMode, changeComposeMode] = usePref(COMPOSE_MODE_KEY, parseComposeMode);
  const [wordMode, changeWordMode] = usePref(WORD_MODE_KEY, parseWordMode);
  const [session, setSession] = useState<{ key: number; items: SessionItem[] } | null>(null);

  const today = todayStr();
  const stages = useMemo(() => getStages(customWords), [customWords]);
  const stageOrder = useMemo(() => Object.fromEntries(stages.map((s, i) => [s.id, i])), [stages]);
  const deckStages = useMemo(() => stages.filter((s) => s.deck === deck), [stages, deck]);
  const deckCards = useMemo(() => cards.filter((c) => c.deck === deck), [cards, deck]);
  const reviewCount = cards.filter((c) => c.inReviewList).length;

  const streak = useMemo(() => getStreak(logs, today), [logs, today]);
  const xpToday = dayStats(logs)[today]?.xp ?? 0;
  const planSummary = useMemo(() => (plan ? computePlan(cards, logs, plan, today) : null), [cards, logs, plan, today]);

  const start = (pool: Card[], mode: SessionMode, stageId?: string) => {
    const items = pickSessionCards(pool, { mode, stageId, stageOrder });
    if (items.length === 0) return;
    setSession({ key: Date.now(), items });
  };
  const startItems = (items: SessionItem[]) => setSession({ key: Date.now(), items });
  const goDeck = (d: Deck) => {
    setDeck(d);
    setTab('today');
  };

  if (session) {
    return (
      <Session
        key={session.key}
        items={session.items}
        allCards={cards}
        onRecord={answerCard}
        onExit={() => setSession(null)}
        composeMode={composeMode}
        wordMode={wordMode}
        planSummary={planSummary}
      />
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Header streak={streak.current} studiedToday={streak.studiedToday} xpToday={xpToday} />
      <main className="mx-auto max-w-xl space-y-5 px-5 pb-28 pt-1">
        {tab === 'today' && (
          <>
            <Segmented options={DECK_OPTIONS} value={deck} onChange={setDeck} />
            <TrackHome
              key={deck}
              deck={deck}
              stages={deckStages}
              cards={deckCards}
              onStart={start}
              onStartItems={startItems}
              planSummary={planSummary}
              onOpenPlan={() => setTab('plan')}
              customWords={customWords}
              onSaveCustomWords={saveCustomWords}
              composeMode={composeMode}
              onComposeModeChange={changeComposeMode}
              wordMode={wordMode}
              onWordModeChange={changeWordMode}
            />
          </>
        )}
        {tab === 'added' && <AddedWordsView />}
        {tab === 'review' && <ReviewList cards={cards} onStart={(pool) => start(pool, 'review')} onRemove={removeFromReview} />}
        {tab === 'plan' && <PlanView cards={cards} logs={logs} plan={plan} summary={planSummary} today={today} onSave={setPlan} onGo={goDeck} />}
        {tab === 'dashboard' && <Dashboard cards={cards} logs={logs} onDemo={loadDemo} onReset={reset} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-100 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto grid max-w-xl grid-cols-5 px-2 pt-1.5 pb-2">
          {TABS.map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-current={tab === id ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-black transition ${
                tab === id ? 'text-brand-600' : 'text-slate-500 hover:text-ink'
              }`}
            >
              <Icon className="h-6 w-6" strokeWidth={tab === id ? 2.2 : 1.8} />
              {label}
              {tab === id && <i aria-hidden className="absolute -bottom-0.5 h-[3px] w-5 rounded-full bg-brand-600" />}
              {id === 'review' && reviewCount > 0 && (
                <span className="absolute right-[18%] top-0 min-w-[18px] rounded-full bg-ink px-1 text-center text-[10px] leading-[18px] text-white">
                  {reviewCount > 99 ? '99+' : reviewCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}
