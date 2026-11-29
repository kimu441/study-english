import { useMemo, useState } from 'react';
import { BookOpen, CalendarClock, ChevronDown, ChevronRight, Headphones, Keyboard, Mic, Play, Target } from 'lucide-react';
import type { BookId, Card, ComposeMode, CustomWord, Deck, Stage, WordLevel, WordMode } from '../types';
import StageList from './StageList';
import LearnSheet from './LearnSheet';
import CustomWordsPanel from './CustomWordsPanel';
import type { ModeOption } from './ModePicker';
import { CardHole } from './Logo';
import { BOOK_META, COMPOSE_BOOKS, DECK_META, LEVELS, LEVEL_LABEL, WORD_BOOKS } from '../data/decks';
import { todayStr } from '../lib/srs';
import { getStageStates, isDue, isWeak } from '../lib/stats';
import { pickSessionCards, shuffle, SESSION_SIZE, type SessionItem, type SessionMode } from '../lib/session';
import { usePref } from '../lib/usePref';
import { newLeftOf, scopeKey, stageGoal, type PlanSummary } from '../lib/plan';

interface Props {
  deck: Deck;
  stages: Stage[];
  cards: Card[];
  onStart: (pool: Card[], mode: SessionMode, stageId?: string) => void;
  /** きょうのクエスト: 組み立て済みの問題で始める */
  onStartItems: (items: SessionItem[]) => void;
  composeMode?: ComposeMode;
  onComposeModeChange?: (m: ComposeMode) => void;
  /** 単語のみ: 解き方 */
  wordMode?: WordMode;
  onWordModeChange?: (m: WordMode) => void;
  /** 単語のみ: マイ単語帳 */
  customWords?: CustomWord[];
  onSaveCustomWords?: (words: CustomWord[]) => void;
  /** 学習計画（未設定なら null） */
  planSummary: PlanSummary | null;
  onOpenPlan: () => void;
}

/** レベルの保存キー（TOEIC Bridge は従来のキーのまま、TOEIC L&R は別に覚える） */
const LEVEL_KEY = (deck: Deck, book: BookId) => `eigo-quest:level:${deck}${book === 'toeiclr' ? ':toeiclr' : ''}`;
/** 単語帳の保存キー（単語は従来のキー、瞬間英作文は教材ごと） */
const BOOK_KEY = (deck: Deck) => (deck === 'word' ? 'eigo-quest:book' : 'eigo-quest:book:composition');
const booksOf = (deck: Deck) => (deck === 'word' ? WORD_BOOKS : COMPOSE_BOOKS);

const parseLevel = (v: string | null): WordLevel => LEVELS.find((l) => l === v) ?? 'junior';

const WORD_MODES: ModeOption<WordMode>[] = [
  { id: 'read', label: '通常', sub: '英⇔日の4択', Icon: BookOpen },
  { id: 'listen', label: 'リスニング', sub: '音声を聞いて意味を選ぶ', Icon: Headphones },
];

const COMPOSE_MODES: ModeOption<ComposeMode>[] = [
  { id: 'oral', label: '口頭で言う', sub: '答えを見て自己判定', Icon: Mic },
  { id: 'type', label: '入力する', sub: '英文をタイピング', Icon: Keyboard },
];

/** きょうのクエストで出す、復習日の問題の上限 */
const QUEST_DUE_MAX = 10;
/** 1問あたりのおおよその時間（秒） */
const SEC_PER_Q = 25;

/** 単語 / 瞬間英作文 それぞれのホーム（学ぶもの + きょうのクエスト + ステージ一覧） */
export default function TrackHome({
  deck,
  stages,
  cards,
  onStart,
  onStartItems,
  composeMode,
  onComposeModeChange,
  wordMode,
  onWordModeChange,
  customWords = [],
  onSaveCustomWords,
  planSummary,
  onOpenPlan,
}: Props) {
  const books = booksOf(deck);
  const parseBook = (v: string | null): BookId => books.find((b) => b === v) ?? 'toeic';
  const [book, changeBook] = usePref(BOOK_KEY(deck), parseBook);
  const [savedLevel, changeLevel] = usePref(LEVEL_KEY(deck, book), parseLevel);
  const [sheet, setSheet] = useState(false);
  const today = todayStr();

  const bookStages = useMemo(() => stages.filter((s) => s.book === book), [stages, book]);
  // レベルが1つしかない単語帳（高校必修800・マイ単語帳）ではレベル切り替えを出さない
  const levels = LEVELS.filter((l) => bookStages.some((s) => s.level === l));
  const level = levels.includes(savedLevel) ? savedLevel : (levels[0] ?? savedLevel);

  const levelStages = useMemo(() => bookStages.filter((s) => s.level === level), [bookStages, level]);
  const levelCards = useMemo(() => cards.filter((c) => c.book === book && c.level === level), [cards, book, level]);
  const states = useMemo(() => getStageStates(levelStages, levelCards), [levelStages, levelCards]);

  // 表示中の単語帳・レベルが学習計画のどの範囲にあたるか
  const progress = planSummary?.scopes.find((s) => s.key === scopeKey(deck, book, level)) ?? null;
  const goal = useMemo(() => (progress ? stageGoal(levelStages, levelCards, progress) : null), [progress, levelStages, levelCards]);

  const due = useMemo(
    () =>
      levelCards
        .filter((c) => isDue(c, today))
        .sort((a, b) => (a.nextReviewDate < b.nextReviewDate ? -1 : 1))
        .slice(0, QUEST_DUE_MAX),
    [levelCards, today],
  );
  const weakCount = levelCards.filter(isWeak).length;
  // 次に進めるステージ: 開いていて、まだ全部は解いていない最初のステージ
  const next = states.find((s) => s.status !== 'locked' && s.studied < s.cards.length) ?? null;
  const nextCount = next ? Math.min(SESSION_SIZE.stage, next.cards.filter((c) => !due.includes(c)).length) : 0;
  const questCount = due.length + nextCount;
  const minutes = Math.max(1, Math.round((questCount * SEC_PER_Q) / 60));

  const startQuest = () => {
    const dueItems: SessionItem[] = shuffle(due).map((card) => ({ card, reason: 'due' }));
    const taken = new Set(due.map((c) => c.id));
    const stageItems = next
      ? pickSessionCards(levelCards, { mode: 'stage', stageId: next.stage.id }).filter((it) => !taken.has(it.card.id))
      : [];
    const items = [...dueItems, ...stageItems];
    if (items.length > 0) onStartItems(items);
  };

  const startWeak = () => {
    // 未開放ステージの新出問題は弱点モードから除外
    const open = new Set(states.filter((s) => s.status !== 'locked').map((s) => s.stage.id));
    onStart(levelCards.filter((c) => open.has(c.stageId)), 'weak');
  };

  const modeLabel =
    deck === 'word'
      ? WORD_MODES.find((m) => m.id === wordMode)?.label
      : COMPOSE_MODES.find((m) => m.id === composeMode)?.label;
  const learnLabel = [BOOK_META[book].label, levels.length > 1 ? LEVEL_LABEL[level] : null, modeLabel]
    .filter(Boolean)
    .join('・');
  const cleared = states.filter((s) => s.status === 'completed').length;

  return (
    <>
      <button
        onClick={() => setSheet(true)}
        className="flex h-12 w-full items-center gap-2 rounded-xl border-2 border-slate-200 bg-white px-3.5 text-left text-sm transition hover:border-slate-300"
      >
        <span className="shrink-0 text-slate-500">学ぶもの</span>
        <b className="min-w-0 flex-1 truncate font-black text-ink">{learnLabel}</b>
        <ChevronDown className="h-[18px] w-[18px] shrink-0 text-slate-500" />
      </button>

      {book === 'custom' && onSaveCustomWords && <CustomWordsPanel words={customWords} onSave={onSaveCustomWords} />}

      {levelCards.length > 0 && (
        <>
          <section className="relative overflow-hidden rounded-[20px] bg-brand-600 px-5 pb-5 pt-5 text-white">
            <CardHole className="border-white/50 bg-brand-700" />
            <p className="ml-6 text-[13px] font-bold text-white/85">きょうのクエスト</p>
            {questCount > 0 ? (
              <>
                <p className="mt-2 flex items-baseline gap-1 font-black leading-none">
                  <span className="text-[34px] tabular-nums">{questCount}</span>
                  <span className="text-base">問</span>
                  <span className="ml-2.5 text-[15px] font-bold text-white/85">約{minutes}分</span>
                </p>
                <p className="mt-2 text-sm text-white/90">
                  {due.length > 0 && `復習 ${due.length}問`}
                  {due.length > 0 && next && nextCount > 0 && ' ＋ '}
                  {next && nextCount > 0 && `新しい「${next.stage.title}」${nextCount}問`}
                </p>
                <button
                  onClick={startQuest}
                  className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-black text-brand-600 transition hover:bg-brand-50 active:scale-[.98]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  はじめる
                </button>
              </>
            ) : (
              <>
                <p className="mt-2 text-xl font-black">この範囲は、きょうの分がありません</p>
                <p className="mt-1 text-sm text-white/90">ステージはすべて解きました。苦手の練習で定着させましょう。</p>
                <button
                  onClick={startWeak}
                  className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-white text-[17px] font-black text-brand-600 transition hover:bg-brand-50 active:scale-[.98]"
                >
                  <Target className="h-5 w-5" />
                  苦手を練習する
                </button>
              </>
            )}
          </section>

          <div className="-mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-slate-500">
            {planSummary && planSummary.daysLeft > 0 ? (
              <button onClick={onOpenPlan} className="flex items-center gap-1 py-1 hover:text-ink">
                <CalendarClock className="h-4 w-4" />
                試験まで <b className="tabular-nums text-ink">{planSummary.daysLeft}</b> 日
                {progress && (newLeftOf(progress) === 0 ? '・きょうの新出は達成' : `・新出あと ${newLeftOf(progress)}${DECK_META[deck].unit}`)}
              </button>
            ) : (
              <button onClick={onOpenPlan} className="flex items-center gap-1 py-1 font-bold text-brand-700 hover:underline">
                <CalendarClock className="h-4 w-4" />
                試験日を決めると、1日の量がわかります
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
            {questCount > 0 && weakCount > 0 && (
              <button onClick={startWeak} className="flex items-center gap-1 py-1 font-bold hover:text-ink">
                <Target className="h-4 w-4" />
                苦手 {weakCount}問を練習
              </button>
            )}
          </div>

          <section>
            <h2 className="mb-1 flex items-baseline justify-between text-[15px] font-black text-ink">
              ステージ
              <span className="text-[13px] font-bold tabular-nums text-slate-500">
                {cleared} / {states.length} クリア
              </span>
            </h2>
            <StageList
              key={`${deck}-${book}-${level}`}
              states={states}
              nextId={next?.stage.id}
              goalStageId={progress && progress.todayNew < progress.dailyNew ? goal?.stage.id : undefined}
              onStart={(id) => onStart(levelCards, 'stage', id)}
            />
          </section>
        </>
      )}

      {levelCards.length === 0 && (
        <p className="rounded-2xl bg-slate-50 p-5 text-center text-sm font-bold text-slate-500">
          この範囲にはまだ{DECK_META[deck].short}がありません。
        </p>
      )}

      {sheet && (
        <LearnSheet
          deck={deck}
          books={books}
          book={book}
          onBook={changeBook}
          levels={levels}
          level={level}
          onLevel={changeLevel}
          wordModes={WORD_MODES}
          wordMode={wordMode}
          onWordMode={onWordModeChange}
          composeModes={COMPOSE_MODES}
          composeMode={composeMode}
          onComposeMode={onComposeModeChange}
          onClose={() => setSheet(false)}
        />
      )}
    </>
  );
}
